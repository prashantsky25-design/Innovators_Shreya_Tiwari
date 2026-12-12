import { randomUUID } from 'node:crypto';
import type { HydratedDocument } from 'mongoose';
import { analysisPermission, ScoringConsent, scoringPermission, SCORING_POLICY } from '../models/Consent.js';
import { EvaluationRun, PitchArtifact, ProposedScore } from '../models/EvaluationArtifacts.js';
import { Event, type IEvent } from '../models/Event.js';
import { RoundSubmission, type IHackathonSubmission } from '../models/HackathonSubmission.js';
import type { CompetitionRound } from './competitionPlan.js';
import { WorkflowError } from './evaluationPolicy.js';
import { findTrack, requiresTrackVerification } from './hackathonTracks.js';
import { digest, extractDeck } from './projectArtifacts.js';
import { AiProviderError, getAiProvider, OLLAMA_PROVIDER, type AiProvider } from './aiProvider.js';

import { AI_RUBRIC_VERSION, assessRubricEvidence } from './aiRubric.js';

export type AiScore = {
  versionId: string; score: number; model: string; feedback: string;
  trackFit: 'fits' | 'mismatch' | 'uncertain';
  criteria: { key: string; score: number; reason: string }[];
};

export async function activeScoringPermissions(submissions: Pick<IHackathonSubmission, 'userId'>[]) {
  const records = await ScoringConsent.find({
    userId: { $in: submissions.map((item) => item.userId) }, policy: SCORING_POLICY, 'current.granted': true,
  }).select('userId current');
  return new Map(records.map((record) => [String(record.userId), record.current.revision]));
}

export async function queueAiJudging(event: IEvent, round: CompetitionRound, start: () => Promise<unknown>) {
  const submissions = await RoundSubmission.find({ eventId: event._id, competitionRoundId: round.id })
    .select('versionId userId humanOverride assignedJudges');
  if (!submissions.length) throw new WorkflowError(409, 'There are no submissions to judge.');
  const candidates = submissions.filter((item) => item.versionId && !item.humanOverride?.status && item.assignedJudges.length === 0);
  const consent = await activeScoringPermissions(candidates);
  if (!candidates.length) throw new WorkflowError(409, 'No unreviewed submissions are available for batch scoring. Check assigned judges.');
  if (!consent.size) throw new WorkflowError(409, 'None of the eligible submissions has consent for Ollama scoring. Participants can grant it under Privacy.');
  const versions = await ProposedScore.find({ versionId: { $in: candidates.map((item) => item.versionId) } })
    .select('versionId status consentRevision provider rubricVersion');
  const byVersion = new Map(versions.map((item) => [String(item.versionId), item]));
  await start();
  const operations = candidates.flatMap((item) => {
    const revision = consent.get(String(item.userId));
    if (!revision) return [];
    const existing = byVersion.get(String(item.versionId));
    if (existing?.provider === OLLAMA_PROVIDER && existing.consentRevision === revision && existing.rubricVersion === AI_RUBRIC_VERSION && existing.status !== 'failed') return [];
    return [{ updateOne: {
      filter: { versionId: item.versionId },
      update: { $set: {
        eventId: event._id, roundId: round.id, submissionId: item._id, consentRevision: revision, provider: OLLAMA_PROVIDER, rubricVersion: AI_RUBRIC_VERSION, status: 'queued',
      } as const, $unset: { error: 1, lease: 1, leaseUntil: 1, score: 1, feedback: 1, trackFit: 1, criteria: 1, model: 1 } as const },
      upsert: true,
    } }];
  });
  if (operations.length) await ProposedScore.bulkWrite(operations);
}

type SubmissionKey = Pick<IHackathonSubmission, 'versionId' | 'competitionRoundId' | 'userId'>;

export async function aiScores(event: IEvent, submissions: SubmissionKey[], provisionalRound?: CompetitionRound) {
  const rounds = provisionalRound ? [provisionalRound.id] :
    event.competition?.rounds.filter((item) => item.status === 'published' && item.aiApprovedBy).map((item) => item.id) ?? [];
  if (!rounds.length || !submissions.length) return new Map<string, AiScore>();
  const proposals = await ProposedScore.find({
    eventId: event._id, roundId: { $in: rounds }, status: 'ready', trackFit: { $in: ['fits', 'mismatch'] },
    ...(provisionalRound && { provider: OLLAMA_PROVIDER, rubricVersion: AI_RUBRIC_VERSION }),
    versionId: { $in: submissions.map((item) => item.versionId).filter(Boolean) },
  });
  const consent = provisionalRound ? await activeScoringPermissions(submissions) : undefined;
  const users = new Map(submissions.map((item) => [String(item.versionId), String(item.userId)]));
  return new Map(proposals.filter((item) => !consent || consent.get(users.get(String(item.versionId))) === item.consentRevision)
    .map((item) => [String(item.versionId), {
      versionId: String(item.versionId), score: item.score, model: item.model, feedback: item.feedback,
      trackFit: item.trackFit as AiScore['trackFit'],
      criteria: item.criteria.map(({ key, score, reason }) => ({ key, score, reason })),
    }]));
}

export function approvalFingerprint(submissions: IHackathonSubmission[], proposals: Map<string, AiScore>) {
  return digest(JSON.stringify([...submissions].sort((a, b) => String(a._id).localeCompare(String(b._id))).map((item) => ({
    version: String(item.versionId),
    decision: item.humanOverride?.status,
    score: item.score,
    proposal: proposals.get(String(item.versionId)),
  }))));
}

async function scoreSubmission(event: IEvent, round: CompetitionRound, submission: HydratedDocument<IHackathonSubmission>,
    revision: string, settings: AiProvider) {
  const version = submission.versions.find((item) => item._id.equals(submission.versionId));
  const permitted = async () => {
    if (!version || await scoringPermission(submission.userId) !== revision) throw new Error('AI scoring permission is unavailable.');
  };
  await permitted();
  let pitch: { page: number; text: string }[] = [];
  if (version.deckId) {
    const deck = await PitchArtifact.findById(version.deckId);
    if (deck?.sha256 === version.deckSha256) {
      try {
        const pages = (await extractDeck(deck._id, deck.storageKey, deck.sha256)).filter(({ text }) => text.trim());
        const count = Math.min(pages.length, 5);
        pitch = Array.from({ length: count }, (_, index) => {
          const { page, text } = pages[Math.round(index * (pages.length - 1) / Math.max(1, count - 1))];
          return { page, text: text.trim().slice(0, 600) };
        });
      } catch {
        if (round.requiredArtifacts.includes('pitch')) throw new Error('The required pitch deck could not be read.');
      }
    }
  }
  if (!pitch.length && round.requiredArtifacts.includes('pitch')) throw new Error('The required pitch deck has no readable text.');
  const analysis = version.consentRevision && await analysisPermission(submission.userId, version.consentRevision)
    ? await EvaluationRun.findOne({ versionId: version._id, status: 'completed' }).select('evidence') : null;
  const tracks = event.hackathonDetails?.tracks;
  if (tracks?.length && !findTrack(tracks, version.track)) throw new Error('The selected track requires manual review.');
  const checkTrack = requiresTrackVerification(tracks, version.track);
  const sources = [
    ...pitch.map(({ page, text }) => ({ label: `Pitch page ${page}`, text })),
    { label: 'Project description', text: version.description.slice(0, 1400) },
    ...(analysis?.evidence.slice(0, 6).map(({ finding, status, source }) => ({
      label: `Evidence analysis (${status}, ${source.kind})`, text: finding.slice(0, 180),
    })) ?? []),
    ...version.claims.slice(0, 5).map((text) => ({ label: 'Participant claim', text: text.slice(0, 160) })),
    { label: 'Listed technologies', text: version.techStack.slice(0, 8).join(', ').slice(0, 180) },
  ];
  const proposal = await assessRubricEvidence(settings, round, { track: version.track, checkTrack }, sources, permitted);
  await permitted();
  return { ...proposal, model: settings.model };
}

export function startAiJudgingWorker() {
  let working = false;
  const timer = setInterval(async () => {
    const settings = getAiProvider();
    if (!settings || working) return;
    working = true;
    try {
      const now = new Date();
      const lease = randomUUID();
      const job = await ProposedScore.findOneAndUpdate({
        provider: OLLAMA_PROVIDER, rubricVersion: AI_RUBRIC_VERSION,
        $or: [{ status: 'queued' }, { status: 'running', leaseUntil: { $lte: now } }],
      }, { $set: { status: 'running', lease, leaseUntil: new Date(now.valueOf() + 300_000) } }, { new: true, sort: { createdAt: 1 } });
      if (!job) return;
      const key = { _id: job._id, lease };
      try {
        const event = await Event.findById(job.eventId).select('+competition');
        const round = event?.competition?.rounds.find((item) => item.id === job.roundId);
        const submission = await RoundSubmission.findById(job.submissionId).select('+versions');
        if (round?.status !== 'closed' || !round.aiRequestedAt || !submission?.versionId?.equals(job.versionId) ||
            submission.humanOverride?.status || submission.assignedJudges.length || round.requiredJudges !== 1) {
          throw new Error('This submission is no longer eligible for AI scoring.');
        }
        const proposal = await scoreSubmission(event, round, submission, job.consentRevision, settings);
        await ProposedScore.updateOne(key, { $set: { ...proposal, status: 'ready' }, $unset: { lease: 1, leaseUntil: 1 } });
      } catch (error) {
        const safeMessages = ['The required pitch deck could not be read.', 'The required pitch deck has no readable text.',
          'The selected track requires manual review.', 'AI scoring permission is unavailable.', 'This submission is no longer eligible for AI scoring.'];
        const message = error instanceof AiProviderError
          ? error.message : safeMessages.includes(error?.message) ? error.message : 'AI scoring failed. Retry or open the manual review.';
        await ProposedScore.updateOne(key, { $set: { status: 'failed', error: message }, $unset: { lease: 1, leaseUntil: 1 } });
      }
    } catch (error) {
      console.error('AI scoring worker could not process its queue:', error?.name ?? 'Error');
    } finally { working = false; }
  }, 1200);
  timer.unref();
  return () => clearInterval(timer);
}
