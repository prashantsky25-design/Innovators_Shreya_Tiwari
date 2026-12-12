import { randomUUID } from 'node:crypto';
import { Types } from 'mongoose';
import { type IEvent } from '../models/Event.js';
import { HackathonSubmission, RoundSubmission } from '../models/HackathonSubmission.js';
import { Registration } from '../models/Registration.js';
import { EvaluationRun, ProposedScore } from '../models/EvaluationArtifacts.js';
import { checkAiProvider, OLLAMA_PROVIDER } from '../services/aiProvider.js';
import { AI_RUBRIC_VERSION } from '../services/aiRubric.js';
import { activeScoringPermissions, aiScores, approvalFingerprint, queueAiJudging } from '../services/aiJudging.js';
import {
  analysisModules, artifactTypes, eligibleForRound, evaluationIsOpen, publicRound, roundPosition, roundTypes,
  type CompetitionRound,
} from '../services/competitionPlan.js';
import { rankRound } from '../services/competitionStandings.js';
import { digest } from '../services/projectArtifacts.js';
import { withEvaluationLock, WorkflowError } from '../services/evaluationPolicy.js';
import { canManage, endpoint, findEvent, requireId, reviewed, text } from './submissionController.js';

function count(value: unknown, minimum: number, maximum: number, label: string) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < minimum || value > maximum) {
    throw new WorkflowError(400, `${label} must be a whole number from ${minimum} to ${maximum}.`);
  }
  return value;
}

function selection<T extends string>(value: unknown, options: readonly T[], label: string): T {
  if (!options.includes(value as T)) throw new WorkflowError(400, `Select a valid ${label}.`);
  return value as T;
}

function choices<T extends string>(value: unknown, options: readonly T[], label: string): T[] {
  if (!Array.isArray(value)) throw new WorkflowError(400, `Choose the ${label}.`);
  return [...new Set(value.map((item) => selection(item, options, label)))];
}

function date(value: unknown) {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT/.test(value) || !/(Z|[+-]\d\d:\d\d)$/.test(value)) {
    throw new WorkflowError(400, 'Use an ISO date with a time zone for round deadlines.');
  }
  const result = new Date(value);
  if (!Number.isFinite(result.getTime())) throw new WorkflowError(400, 'Enter a valid round date.');
  return result;
}

function readRound(input: Record<string, unknown>): CompetitionRound {
  const id = text(input.id, 64, 'round identifier', true);
  if (!/^[a-z0-9][a-z0-9_-]*$/i.test(id)) throw new WorkflowError(400, 'Invalid round identifier.');
  const requiredArtifacts = choices(input.requiredArtifacts, artifactTypes, 'required artifacts');
  const optionalArtifacts = choices(input.optionalArtifacts, artifactTypes, 'optional artifacts');
  const modules = choices(input.modules, analysisModules, 'analysis modules');
  const allowed = new Set([...requiredArtifacts, ...optionalArtifacts]);
  if (requiredArtifacts.some((item) => optionalArtifacts.includes(item))) {
    throw new WorkflowError(400, 'Each artifact can be required or optional.');
  }
  if ((modules.includes('pitch') && !allowed.has('pitch')) ||
      (modules.includes('repository') && (!allowed.has('repository') || !allowed.has('commit'))) ||
      (allowed.has('commit') && !allowed.has('repository')) ||
      (requiredArtifacts.includes('commit') && !requiredArtifacts.includes('repository'))) {
    throw new WorkflowError(400, 'Pitch analysis needs a pitch deck. Repository analysis needs a repository and commit field.');
  }
  if (!Array.isArray(input.criteria) || input.criteria.length < 2 || input.criteria.length > 12) {
    throw new WorkflowError(400, 'Add 2 to 12 rubric criteria to each round.');
  }
  const criteria = input.criteria.map((row, index) => ({
    key: `criterion_${index + 1}`, title: text(row?.title, 120, 'criterion name', true),
    weight: count(row?.weight, 1, 100, 'Criterion weight'),
    description: text(row?.description, 350, 'criterion description'),
    anchor: text(row?.anchor, 350, 'scoring anchor'),
  }));
  if (criteria.reduce((sum, row) => sum + row.weight, 0) !== 100) throw new WorkflowError(400, 'Every rubric must total 100%.');
  const schedule = {
    opensAt: date(input.opensAt), submissionDeadline: date(input.submissionDeadline),
    evaluationOpensAt: date(input.evaluationOpensAt), evaluationDeadline: date(input.evaluationDeadline), resultsAt: date(input.resultsAt),
  };
  const timestamps = Object.values(schedule).filter(Boolean);
  if (timestamps.some((entry, index) => index > 0 && entry < timestamps[index - 1])) {
    throw new WorkflowError(400, 'Submission, evaluation and publication dates must be chronological.');
  }
  const policy = input.qualification as Record<string, unknown> | undefined;
  const method = selection(policy?.method, ['all', 'top', 'percentage', 'threshold'] as const, 'qualification policy');
  return {
    id, title: text(input.title, 100, 'round name', true), instructions: text(input.instructions, 3000, 'instructions'),
    type: selection(input.type, roundTypes, 'round type'), mode: selection(input.mode, ['online', 'in-person', 'hybrid'] as const, 'format'),
    ...schedule, requiredArtifacts, optionalArtifacts, modules, criteria,
    requiredJudges: count(input.requiredJudges, 1, 6, 'Required human reviews'),
    weight: count(input.weight, 0, 100, 'Round weight'),
    qualification: { method, value: method === 'all' ? 0 : count(policy?.value, method === 'threshold' ? 0 : 1, method === 'top' ? 5000 : 100, 'Qualification value') },
    allowResubmission: input.allowResubmission === true, status: 'draft', transitions: [], qualifiedUsers: [],
  };
}

const configLocked = (event: IEvent) => event.competition?.rounds.some((round) => round.status !== 'draft');

export const saveCompetition = endpoint(async (req, res) => {
  const eventId = new Types.ObjectId(requireId(req.params.eventId));
  const input = req.body ?? {};
  if (!Array.isArray(input.rounds) || input.rounds.length < 1 || input.rounds.length > 30) {
    throw new WorkflowError(400, 'Configure between 1 and 30 rounds.');
  }
  const rounds = input.rounds.map((round) => {
    if (!round || typeof round !== 'object') throw new WorkflowError(400, 'Invalid round settings.');
    return readRound(round);
  });
  if (new Set(rounds.map((round) => round.id)).size !== rounds.length) throw new WorkflowError(400, 'Round identifiers must be unique.');
  const scoring = selection(input.scoring, ['cumulative', 'final-only'] as const, 'scoring policy');
  if (scoring === 'cumulative' && rounds.reduce((sum, round) => sum + round.weight, 0) !== 100) {
    throw new WorkflowError(400, 'Cumulative round weights must total 100%.');
  }
  await withEvaluationLock(eventId, async () => {
    const event = await findEvent(eventId);
    if (!canManage(req, event)) throw new WorkflowError(403, 'Not authorized.');
    if (event.eventType !== 'hackathon' && event.domain !== 'Hackathons') throw new WorkflowError(400, 'Round Builder is available for hackathons.');
    if (event.hackathonDetails?.resultsPublished || configLocked(event)) throw new WorkflowError(409, 'The competition configuration is locked.');
    if (await HackathonSubmission.exists({ eventId })) throw new WorkflowError(409, 'This event already has submissions using the existing judging format.');
    event.competition = { version: randomUUID(), scoring, rounds };
    await event.save();
  });
  res.json({ success: true });
});

export const getCompetition = endpoint(async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  const event = await findEvent(req.params.eventId);
  const plan = event.competition;
  if (!plan?.version || (event.status === 'draft' && (!req.user || !canManage(req, event)))) {
    res.json({ success: true, competition: null });
    return;
  }
  const registration = req.user && await Registration.exists({ eventId: event._id, userId: req.user._id, status: { $ne: 'cancelled' } });
  const submissions = registration ? await RoundSubmission.find({ eventId: event._id, userId: req.user._id })
    .select('competitionRoundId versionId userId score projectTitle humanOverride liveReviewOnly') : [];
  const publishedAi = await aiScores(event, submissions);
  const rounds = plan.rounds.map((round, index) => {
    const submission = submissions.find((item) => item.competitionRoundId === round.id);
    const eligible = Boolean(registration && eligibleForRound(plan, index, req.user._id));
    const published = round.status === 'published';
    const qualified = published && Boolean(registration) && round.qualifiedUsers.some((id) => id.equals(req.user._id));
    return {
      ...publicRound(round), eligible, canSubmit: eligible && round.status === 'open' &&
        (!round.opensAt || round.opensAt <= new Date()) && (!round.submissionDeadline || round.submissionDeadline >= new Date()) &&
        (!submission || (submission.liveReviewOnly && !reviewed(submission)) || round.allowResubmission) &&
        !(round.type === 'LIVE_DEMO' && submission && reviewed(submission)),
      submissionId: submission?.liveReviewOnly && !published ? undefined : submission?._id, projectTitle: submission?.projectTitle,
      outcome: published && eligible ? (qualified ? 'qualified' : 'not-qualified') : undefined,
      score: published && submission ? reviewed(submission) ? submission.score : publishedAi.get(String(submission.versionId))?.score : undefined,
    };
  });
  res.json({ success: true, competition: { scoring: plan.scoring, version: plan.version, rounds }, registered: Boolean(registration) });
});

export const getCompetitionManagement = endpoint(async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  const event = await findEvent(req.params.eventId);
  if (!canManage(req, event)) throw new WorkflowError(403, 'Not authorized.');
  const plan = event.competition;
  if (!plan?.version) {
    res.json({ success: true, title: event.title, competition: null });
    return;
  }
  const selected = typeof req.query.roundId === 'string' ? roundPosition(plan, req.query.roundId) : -1;
  const position = selected >= 0 ? selected : Math.max(0, plan.rounds.findIndex((round) => round.status !== 'published'));
  const round = plan.rounds[position];
  const submissions = await RoundSubmission.find({ eventId: event._id, competitionRoundId: round.id }).sort({ createdAt: 1, _id: 1 });
  const runs = await EvaluationRun.find({ versionId: { $in: submissions.map((item) => item.versionId) } }).select('versionId status');
  const statuses = new Map(runs.map((run) => [String(run.versionId), run.status]));
  const previousRound = plan.rounds[position - 1];
  const advancing = previousRound?.status === 'published' ? await RoundSubmission.find({
    eventId: event._id, competitionRoundId: previousRound.id, userId: { $in: previousRound.qualifiedUsers },
  }).select('userId teamName projectTitle track').sort({ teamName: 1, _id: 1 }) : undefined;
  const currentByUser = advancing && new Map(submissions.map((item) => [String(item.userId), item]));
  const qualifiedTeams = advancing?.map((item) => {
    const current = currentByUser.get(String(item.userId));
    const complete = current && reviewed(current);
    return {
      id: item._id, teamName: current?.teamName ?? item.teamName, name: current?.projectTitle ?? item.projectTitle,
      track: current?.track ?? item.track, submissionId: current?._id,
      score: complete ? current.score : undefined, decision: complete ? current.humanOverride.status : undefined,
    };
  });
  const reviewCount = submissions.filter(reviewed).length;
  const candidates = submissions.filter((item) => !reviewed(item) && item.assignedJudges.length === 0 && round.requiredJudges === 1);
  const proposals = await aiScores(event, candidates, round.status === 'closed' && round.aiRequestedAt ? round : undefined);
  const scoringConsent = round.status === 'closed' && round.type !== 'LIVE_DEMO' ? await activeScoringPermissions(candidates) : undefined;
  const jobs = round.aiRequestedAt ? await ProposedScore.find({ eventId: event._id, roundId: round.id, provider: OLLAMA_PROVIDER }).select('versionId status trackFit error rubricVersion') : [];
  const jobsByVersion = new Map(jobs.map((item) => [String(item.versionId), item]));
  const ready = submissions.length > 0 && reviewCount + proposals.size === submissions.length;
  const ranking = round.status === 'closed' || round.status === 'published' ? await rankRound(event, position, submissions, proposals) : [];
  res.json({
    success: true, title: event.title, configLocked: Boolean(configLocked(event)),
    competition: { scoring: plan.scoring, version: plan.version, rounds: plan.rounds.map(publicRound) },
    activeRoundId: round.id, reviewCount, qualifiedTeams,
    liveJudgingAvailable: round.type === 'LIVE_DEMO' && evaluationIsOpen(round),
    ai: {
      ...(round.type === 'LIVE_DEMO' ? { configured: false } : await checkAiProvider()), enabledForRound: round.type !== 'LIVE_DEMO' && round.requiredJudges === 1,
      requested: Boolean(round.aiRequestedAt), ready: proposals.size, pending: candidates.filter((item) =>
        jobsByVersion.get(String(item.versionId))?.rubricVersion === AI_RUBRIC_VERSION &&
        ['queued', 'running'].includes(jobsByVersion.get(String(item.versionId))?.status)).length,
      approvalToken: ready && proposals.size && round.status === 'closed' ? approvalFingerprint(submissions, proposals) : undefined,
    },
    submissions: submissions.map((item) => {
      const complete = reviewed(item);
      const proposal = proposals.get(String(item.versionId));
      const savedJob = jobsByVersion.get(String(item.versionId));
      const stale = round.status === 'closed' && savedJob && savedJob.rubricVersion !== AI_RUBRIC_VERSION;
      const job = stale ? undefined : savedJob;
      const needsConsent = scoringConsent && !scoringConsent.has(String(item.userId)) &&
        item.assignedJudges.length === 0 && round.requiredJudges === 1;
      return {
        id: item._id, name: item.projectTitle, teamName: item.teamName, track: item.track, reviewed: complete, liveReviewOnly: item.liveReviewOnly,
        score: complete ? item.score : proposal?.score,
        decision: complete ? item.humanOverride?.status : round.status === 'published' && proposal ? proposal.trackFit === 'fits' ? 'approved' : 'rejected' : undefined,
        proposal, aiStatus: job?.status, aiError: complete || proposal ? undefined :
          needsConsent ? 'Ollama scoring consent is required. The participant can enable it under Privacy.' :
            stale ? 'Retry AI scoring to use the evidence-based rubric.' : job?.error ?? (job?.trackFit === 'uncertain' ? 'Track fit needs a manual review.' :
              round.aiRequestedAt && !job && !item.assignedJudges.length && round.requiredJudges === 1 ? 'Ready to queue with Ollama.' : undefined),
        assigned: item.assignedJudges.length,
        analysis: statuses.get(String(item.versionId)) ?? (item.analysisPending ? 'queued' : 'manual'),
      };
    }),
    qualificationOverrides: round.qualificationOverrides,
    ranking: ranking.map(({ userId, ...row }) => ({
      ...row, qualifies: round.status === 'published' ? round.qualifiedUsers.some((id) => id.equals(userId)) : row.qualifies,
    })),
  });
});

export const openLiveDemoReview = endpoint(async (req, res) => {
  const eventId = new Types.ObjectId(requireId(req.params.eventId));
  const previousSubmissionId = requireId(req.body?.previousSubmissionId);
  const submission = await withEvaluationLock(eventId, async () => {
    const event = await findEvent(eventId);
    if (!canManage(req, event)) throw new WorkflowError(403, 'Not authorized.');
    const position = event.competition ? roundPosition(event.competition, String(req.params.roundId)) : -1;
    const round = event.competition?.rounds[position];
    const previous = event.competition?.rounds[position - 1];
    if (round?.type !== 'LIVE_DEMO' || !evaluationIsOpen(round) || !['published', 'completed'].includes(event.status)) {
      throw new WorkflowError(409, 'Live judging is available during the Live Demo evaluation window.');
    }
    const entry = previous?.status === 'published' && await RoundSubmission.findOne({
      _id: previousSubmissionId, eventId, competitionRoundId: previous.id, userId: { $in: previous.qualifiedUsers },
    }).select('userId projectTitle teamName track description');
    if (!entry) throw new WorkflowError(404, 'This team did not qualify for the live demo.');
    if (entry.userId.equals(req.user._id)) throw new WorkflowError(403, 'You cannot judge your own team.');
    const filter = { eventId, competitionRoundId: round.id, userId: entry.userId };
    const existing = await RoundSubmission.findOne(filter);
    if (existing) return existing;
    const versionId = new Types.ObjectId();
    const project = {
      projectTitle: entry.projectTitle, teamName: entry.teamName, track: entry.track, description: entry.description,
      techStack: [], claims: [], githubUrl: '', prototypeUrl: '', pptUrl: '',
    };
    return RoundSubmission.create({
      ...filter, ...project, liveReviewOnly: true, versionId,
      versions: [{ ...project, _id: versionId, digest: digest(JSON.stringify(project)), submittedAt: new Date() }],
    });
  });
  res.json({ success: true, submissionId: submission._id });
});

export const actOnCompetitionRound = endpoint(async (req, res) => {
  const eventId = new Types.ObjectId(requireId(req.params.eventId));
  const action = selection(req.params.action, ['open', 'close', 'judge', 'publish', 'reopen'] as const, 'round action');
  await withEvaluationLock(eventId, async () => {
    const event = await findEvent(eventId);
    if (!canManage(req, event)) throw new WorkflowError(403, 'Not authorized.');
    const plan = event.competition;
    const position = plan ? roundPosition(plan, String(req.params.roundId)) : -1;
    if (position < 0) throw new WorkflowError(404, 'Competition round not found.');
    const round = plan.rounds[position];
    const now = new Date();
    if (action === 'judge') {
      if (round.type === 'LIVE_DEMO') throw new WorkflowError(409, 'Live Demo is scored manually by the judges.');
      if (round.requiredJudges !== 1) throw new WorkflowError(409, 'This round requires multiple independent judges.');
      if (!['open', 'closed'].includes(round.status) || !['published', 'completed'].includes(event.status) ||
          (round.opensAt && round.opensAt > now) || (round.evaluationOpensAt && round.evaluationOpensAt > now) ||
          (round.evaluationDeadline && round.evaluationDeadline < now)) throw new WorkflowError(409, 'AI judging is available during the round’s evaluation window.');
      const provider = await checkAiProvider();
      if (!provider.configured) throw new WorkflowError(409, provider.error);
      await queueAiJudging(event, round, async () => {
        if (round.status === 'open') {
          round.status = 'closed';
          round.transitions.push({ status: 'closed', actor: req.user._id, at: now });
        }
        if (!round.aiRequestedAt) round.transitions.push({ status: 'ai-requested', actor: req.user._id, at: now });
        round.aiRequestedAt = now;
        await event.save();
      });
      return;
    }
    // Allow reopening a closed round back to open, provided no scoring has started.
    if (action === 'reopen') {
      if (round.status !== 'closed') throw new WorkflowError(409, 'Only a closed round can be reopened.');
      if (round.aiRequestedAt) throw new WorkflowError(409, 'AI scoring has already started. Use manual review or retry AI scoring instead.');
      const hasScores = await RoundSubmission.exists({
        eventId, competitionRoundId: round.id,
        $or: [{ 'humanOverride.status': { $exists: true } }, { 'reviews.0': { $exists: true } }],
      });
      if (hasScores) throw new WorkflowError(409, 'Scoring has already begun for this round. Close submissions again to continue judging.');
      round.status = 'open';
      round.transitions.push({ status: 'open', actor: req.user._id, at: now });
      await event.save();
      res.json({ success: true });
      return;
    }
    const status = { open: 'open', close: 'closed', publish: 'published' }[action] as CompetitionRound['status'];
    if (round.status === status) return;
    if (event.status !== 'published' && event.status !== 'completed') throw new WorkflowError(409, 'The hackathon must be published.');
    if (action === 'open') {
      if (round.status !== 'draft' || (position > 0 && plan.rounds[position - 1].status !== 'published')) {
        throw new WorkflowError(409, 'Publish the previous round before opening this one.');
      }
      if (round.submissionDeadline && round.submissionDeadline < now) throw new WorkflowError(409, 'The submission deadline has passed.');
    } else if (action === 'close') {
      if (round.status !== 'open') throw new WorkflowError(409, 'Only an open round can be closed.');
      if (round.opensAt && round.opensAt > now) throw new WorkflowError(409, 'The round has not opened for participants yet.');
    } else {
      if (round.status !== 'closed') throw new WorkflowError(409, 'Close submissions before publishing results.');
      if (round.resultsAt && round.resultsAt > now) throw new WorkflowError(409, 'The scheduled publication time has not arrived.');
      const submissions = await RoundSubmission.find({ eventId, competitionRoundId: round.id });
      if (!submissions.length) throw new WorkflowError(409, 'This round has no submitted projects.');
      const candidates = submissions.filter((sub) => !reviewed(sub));
      const proposals = round.aiRequestedAt && round.requiredJudges === 1 ?
        await aiScores(event, candidates.filter((sub) => !sub.assignedJudges.length), round) : new Map();
      if (proposals.size !== candidates.length) throw new WorkflowError(409, 'Finish the pending AI scores or review those submissions manually.');
      if (proposals.size && req.body?.aiApprovalToken !== approvalFingerprint(submissions, proposals)) {
        throw new WorkflowError(409, 'Review and approve the current AI scores before publishing.');
      }
      const ranking = await rankRound(event, position, submissions, proposals);
      // Freeze the official round score on each submission so later cumulative
      // results never depend on retained provider proposal rows.
      if (proposals.size) {
        const byId = new Map(submissions.map((sub) => [sub._id.toString(), sub]));
        const official = ranking.flatMap((row) => {
          const sub = byId.get(row.id.toString());
          return sub && !reviewed(sub) ? [{ updateOne: { filter: { _id: sub._id }, update: { $set: { score: row.roundScore } } } }] : [];
        });
        if (official.length) await RoundSubmission.bulkWrite(official);
      }
      const decisions = new Map(ranking.map((row) => [row.id.toString(), row.qualifies]));
      const changes = req.body?.overrides ?? [];
      if (!Array.isArray(changes) || changes.length > ranking.length || changes.length > 500) {
        throw new WorkflowError(400, 'Provide at most 500 qualification changes for reviewed projects.');
      }
      const changed = new Set<string>();
      round.qualificationOverrides = changes.map((entry) => {
        const id = requireId(entry?.submissionId);
        if (!decisions.has(id) || changed.has(id) || typeof entry?.qualifies !== 'boolean') {
          throw new WorkflowError(400, 'Qualification changes must name each approved project at most once.');
        }
        const reason = text(entry.reason, 800, 'qualification change reason', true);
        changed.add(id);
        decisions.set(id, entry.qualifies);
        return { submissionId: new Types.ObjectId(id), qualifies: entry.qualifies, reason, actor: req.user._id, at: now };
      });
      round.qualifiedUsers = ranking.filter((row) => decisions.get(row.id.toString())).map((row) => row.userId);
      if (round.qualifiedUsers.length > 5000) throw new WorkflowError(409, 'This deployment supports a shortlist of up to 5,000 projects.');
      round.publishedAt = now;
      if (proposals.size) round.aiApprovedBy = req.user._id;
      if (position === plan.rounds.length - 1) {
        event.set('hackathonDetails.resultsPublished', true);
        event.set('hackathonDetails.resultsPublishedAt', now);
      }
    }
    round.status = status;
    round.transitions.push({ status, actor: req.user._id, at: now });
    await event.save();
  });
  res.json({ success: true });
});
