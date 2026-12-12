import { NextFunction, Response } from 'express';
import { isValidObjectId, Types } from 'mongoose';
import { readFile, unlink } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { AuthRequest } from '../middleware/auth.js';
import { Event, IEvent } from '../models/Event.js';
import { Notification } from '../models/Notification.js';
import { Registration } from '../models/Registration.js';
import { User } from '../models/User.js';
import { HackathonSubmission, IHackathonSubmission, IndependentReview, ProjectInput, ProjectVersion, RoundSubmission } from '../models/HackathonSubmission.js';
import { EvaluationRun, PitchArtifact } from '../models/EvaluationArtifacts.js';
import { analysisPermission } from '../models/Consent.js';
import { assessmentRounds, Criterion, rubricFor, withEvaluationLock, WorkflowError } from '../services/evaluationPolicy.js';
import { eligibleForRound, evaluationIsOpen, publicRound, roundPosition, type CompetitionRound } from '../services/competitionPlan.js';
import { rankRound } from '../services/competitionStandings.js';
import { findTrack, requiresTrackVerification } from '../services/hackathonTracks.js';
import { aiScores, type AiScore } from '../services/aiJudging.js';
import { digest, openDeck, removeDeck, signatures, writeDeck } from '../services/projectArtifacts.js';

type Handler = (req: AuthRequest, res: Response) => Promise<void>;
export const endpoint = (handler: Handler) => (req: AuthRequest, res: Response, next: NextFunction) => {
  handler(req, res).catch((error: unknown) => {
    if (error instanceof WorkflowError) res.status(error.status).json({ success: false, message: error.message });
    else next(error);
  });
};

export const requireId = (value: unknown) => {
  if (typeof value !== 'string' || !isValidObjectId(value)) throw new WorkflowError(400, 'Invalid identifier.');
  return value;
};
export const text = (value: unknown, limit: number, name: string, required = false) => {
  const result = typeof value === 'string' ? value.trim() : '';
  if (result.length > limit || (required && !result)) throw new WorkflowError(400, `Enter a valid ${name}.`);
  return result;
};
const webUrl = (value: unknown, name: string, github = false) => {
  const result = text(value, 1000, name, true);
  try {
    const url = new URL(result);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error();
    if (github && (url.origin !== 'https://github.com' || !/^\/[a-z\d-]+\/[a-z\d._-]+\/?$/i.test(url.pathname))) throw new Error();
    return github ? `https://github.com${url.pathname.replace(/\/$/, '').replace(/\.git$/, '')}` : url.href;
  } catch {
    throw new WorkflowError(400, `Enter a valid ${name}.`);
  }
};

export async function findEvent(id: unknown) {
  const event = await Event.findById(requireId(String(id))).select('+competition');
  if (!event) throw new WorkflowError(404, 'Hackathon not found.');
  return event;
}
async function findSubmission(id: unknown) {
  const key = requireId(String(id));
  const fields = '+versions +reviews +corrections';
  const submission = await HackathonSubmission.findById(key).select(fields) ??
    await RoundSubmission.findById(key).select(fields);
  if (!submission) throw new WorkflowError(404, 'Submission not found.');
  return submission;
}
export const canManage = (req: AuthRequest, event: IEvent) =>
  req.user.role === 'admin' || (req.user.role === 'organizer' && event.organizerId.equals(req.user._id));
const assigned = (req: AuthRequest, submission: IHackathonSubmission) =>
  submission.assignedJudges.some((id) => id.equals(req.user._id));
const canReview = (req: AuthRequest, event: IEvent, submission: IHackathonSubmission) =>
  !submission.userId.equals(req.user._id) && (canManage(req, event) || assigned(req, submission));
const locked = (event: IEvent) => Boolean(event?.hackathonDetails?.resultsPublished);
const competitionRoundFor = (event: IEvent, roundId?: string) =>
  roundId ? event.competition?.rounds.find((round) => round.id === roundId) : undefined;
const submissionPublished = (event: IEvent, sub: IHackathonSubmission) =>
  sub.competitionRoundId ? competitionRoundFor(event, sub.competitionRoundId)?.status === 'published' : locked(event);

function scoringRounds(event: IEvent, sub: IHackathonSubmission): ReturnType<typeof assessmentRounds> {
  if (!sub.competitionRoundId) return assessmentRounds(event);
  const round = competitionRoundFor(event, sub.competitionRoundId);
  if (!round) throw new WorkflowError(409, 'The round configuration is unavailable.');
  return [{ id: undefined, title: round.title, weight: 100,
    rubric: { version: event.competition.version + ':' + round.id, criteria: round.criteria } }];
}

function requireRoundEvaluation(event: IEvent, sub: IHackathonSubmission) {
  if (!sub.competitionRoundId) return;
  const round = competitionRoundFor(event, sub.competitionRoundId);
  if (!evaluationIsOpen(round)) {
    throw new WorkflowError(409, round?.type === 'LIVE_DEMO'
      ? 'Scoring is available during the Live Demo evaluation window.'
      : 'Scoring is available during the round’s evaluation window after submissions close.');
  }
}


export const reviewed = (sub: IHackathonSubmission) => Boolean(sub.humanOverride?.status &&
  (!sub.versionId || sub.humanOverride.versionId?.equals(sub.versionId)));
const currentReviews = (sub: IHackathonSubmission) =>
  sub.reviews.filter((review) => review.versionId.equals(sub.versionId));
const reviewsAreComplete = (rounds: ReturnType<typeof assessmentRounds>, reviews: IndependentReview[], reviewer: Types.ObjectId) =>
  rounds.every((round) => reviews.some((review) => review.roundId === round.id && review.reviewer.equals(reviewer)));
const latestVersion = (sub: IHackathonSubmission) => sub.versions.find((version) => version._id.equals(sub.versionId));

function projectFields(project: ProjectInput) {
  return {
    teamName: project.teamName, track: project.track, projectTitle: project.projectTitle,
    description: project.description, techStack: project.techStack, githubUrl: project.githubUrl,
    prototypeUrl: project.prototypeUrl, pptUrl: project.pptUrl, pptFileName: project.pptFileName,
    commit: project.commit, claims: project.claims, demoVideoUrl: project.demoVideoUrl,
    architectureUrl: project.architectureUrl, documentationUrl: project.documentationUrl,
  };
}

const participantView = (sub: IHackathonSubmission, resultsPublished: boolean, approvedAi?: AiScore) => ({
  ...projectFields(sub),
  _id: sub._id, eventId: sub.eventId, userId: sub.userId, versionId: sub.versionId, roundId: sub.competitionRoundId,
  resultsPublished: resultsPublished && (reviewed(sub) || Boolean(approvedAi)),
  verdict: resultsPublished && reviewed(sub) ? sub.verdict : approvedAi ? approvedAi.trackFit === 'fits' ? 'ACCEPTED' : 'DISQUALIFIED' : 'PENDING',
  score: resultsPublished && reviewed(sub) ? sub.score : approvedAi?.score ?? 0,
  judgeSummary: resultsPublished && reviewed(sub) ? sub.judgeSummary : approvedAi?.feedback ?? '',
  ruleChecks: [],
  updatedAt: sub.updatedAt,
});

async function readProject(req: AuthRequest, round?: CompetitionRound): Promise<ProjectInput> {
  const body = req.body ?? {};
  const required = (artifact: CompetitionRound['requiredArtifacts'][number]) => round
    ? round.requiredArtifacts.includes(artifact) : ['pitch', 'repository', 'prototype'].includes(artifact);
  const allowed = (artifact: CompetitionRound['requiredArtifacts'][number]) =>
    !round || required(artifact) || round.optionalArtifacts.includes(artifact);
  const link = (key: string, artifact: CompetitionRound['requiredArtifacts'][number], label: string, github = false) => {
    if (!allowed(artifact)) return '';
    const value = text(body[key], 1000, label, required(artifact));
    return value ? webUrl(value, label, github) : '';
  };
  const commit = allowed('commit') ? text(body.commit, 40, 'commit SHA', required('commit')).toLowerCase() : '';
  if (commit && !/^[a-f0-9]{40}$/.test(commit)) throw new WorkflowError(400, 'Enter the full Git commit SHA.');
  const list = (value: unknown, size: number, limit: number, name: string) => {
    const values = typeof value === 'string' ? value.split(name === 'claim' ? /\r?\n/ : ',') : Array.isArray(value) ? value : [];
    if (values.length > size) throw new WorkflowError(400, `Too many entries for ${name}.`);
    return values.map((entry) => text(entry, limit, name)).filter(Boolean);
  };
  const pptUrl = allowed('pitch') ? text(body.pptUrl, 1000, 'pitch link or file', required('pitch')) : '';
  const artifactId = /^\/api\/submissions\/decks\/([\da-f]{24})$/i.exec(pptUrl)?.[1];
  const artifact = artifactId && await PitchArtifact.findOne({ _id: artifactId, userId: req.user._id });
  if (artifactId && !artifact) throw new WorkflowError(403, 'This pitch deck belongs to another account or is unavailable.');
  const legacy = /^\/uploads\/submissions\/deck-[\d-]+\.(?:pptx?|pdf)$/i.test(pptUrl) &&
    await HackathonSubmission.exists({ eventId: requireId(body.eventId), userId: req.user._id, pptUrl });
  const claims = allowed('claims') ? list(body.claims, 12, 260, 'claim') : [];
  if (required('claims') && !claims.length) throw new WorkflowError(400, 'Enter at least one feature claim.');
  return {
    projectTitle: text(body.projectTitle, 160, 'project title', true),
    description: text(body.description, 12000, 'project description', true),
    teamName: text(body.teamName, 120, 'team name') || req.user.name || 'Solo Builder',
    track: text(body.track, 120, 'track'),
    techStack: list(body.techStack, 25, 75, 'technology'),
    githubUrl: link('githubUrl', 'repository', 'GitHub repository URL', true),
    prototypeUrl: link('prototypeUrl', 'prototype', 'prototype URL'),
    demoVideoUrl: link('demoVideoUrl', 'demoVideo', 'demo video URL'),
    architectureUrl: link('architectureUrl', 'architecture', 'architecture link'),
    documentationUrl: link('documentationUrl', 'documentation', 'documentation link'),
    pptUrl: !pptUrl || artifact || legacy ? pptUrl : webUrl(pptUrl, 'pitch link'),
    pptFileName: artifact ? artifact.name : undefined,
    commit: commit || undefined,
    claims,
    deckId: artifact ? artifact._id : undefined,
    deckSha256: artifact ? artifact.sha256 : undefined,
  };
}

export const uploadPptFile = endpoint(async (req, res) => {
  if (!req.file) throw new WorkflowError(400, 'No pitch deck uploaded.');
  const id = new Types.ObjectId();
  let written = false;
  try {
    const data = await readFile(req.file.path);
    const signature = signatures[path.extname(req.file.filename)];
    if (!signature || !data.subarray(0, signature.length).equals(signature)) {
      throw new WorkflowError(400, 'The file content does not match its pitch deck format.');
    }
    await writeDeck(id, req.file.filename, data);
    written = true;
    const deck = await PitchArtifact.create({
      _id: id, userId: req.user._id, storageKey: req.file.filename, name: path.basename(req.file.originalname).slice(0, 180),
      sha256: digest(data), size: data.length,
    });
    res.status(201).json({ success: true, pptUrl: `/api/submissions/decks/${deck._id}`, pptFileName: deck.name });
  } catch (error) {
    if (written) await removeDeck(id).catch(() => {});
    throw error;
  } finally {
    await unlink(req.file.path).catch(() => {});
  }
});

export const downloadPitchDeck = endpoint(async (req, res) => {
  const deck = await PitchArtifact.findById(requireId(req.params.id));
  if (!deck) throw new WorkflowError(404, 'Pitch deck not found.');
  if (!deck.userId.equals(req.user._id)) {
    const filter = { 'versions.deckId': deck._id };
    const matches = await Promise.all([HackathonSubmission.find(filter), RoundSubmission.find(filter)]);
    let allowed = req.user.role === 'admin' && matches.some((list) => list.length);
    for (const submission of matches.flat()) {
      if (allowed || (assigned(req, submission) && submission.deckId?.equals(deck._id))) {
        allowed = true;
        break;
      }
      const event = req.user.role === 'organizer' && await Event.findById(submission.eventId).select('organizerId');
      if (event && canManage(req, event)) {
        allowed = true;
        break;
      }
    }
    if (!allowed) throw new WorkflowError(404, 'Pitch deck not found.');
  }
  res.set('Cache-Control', 'private, no-store');
  res.attachment(deck.name);
  res.type('application/octet-stream');
  res.set('Content-Length', String(deck.size));
  await pipeline(openDeck(deck._id), res);
});

export const submitHackathonProject = endpoint(async (req, res) => {
  const eventId = requireId(req.body?.eventId);
  const requestId = text(req.body.requestId, 80, 'request identifier') || undefined;
  const result = await withEvaluationLock(new Types.ObjectId(eventId), async () => {
    const event = await findEvent(eventId);
    if (event.eventType !== 'hackathon' && event.domain !== 'Hackathons') throw new WorkflowError(404, 'Hackathon not found.');
    const userId = req.user._id;
    if (!await Registration.exists({ eventId, userId, status: { $ne: 'cancelled' } })) {
      throw new WorkflowError(403, 'Register for the hackathon to submit a project.');
    }
    const roundId = req.body.roundId;
    const round = competitionRoundFor(event, roundId);
    if (event.competition && !round) throw new WorkflowError(400, 'Choose a round in this competition.');
    if (roundId && !round) throw new WorkflowError(404, 'Competition round not found.');
    const model = round ? RoundSubmission : HackathonSubmission;
    const filter = round ? { eventId, userId, competitionRoundId: round.id } : { eventId, userId };
    const project = await readProject(req, round);
    const tracks = event.hackathonDetails?.tracks;
    const track = tracks?.length ? findTrack(tracks, project.track) : project.track || 'Open Innovation';
    if (!track) throw new WorkflowError(400, 'Choose a track offered by this hackathon.');
    project.track = track;
    const fingerprint = digest(JSON.stringify(project));
    const submission = await model.findOne(filter).select('+versions') ?? new model(filter);
    const previous = submission.liveReviewOnly ? undefined : latestVersion(submission);
    const retry = requestId && submission.versions.find((version) => version.requestId === requestId);
    if (retry) {
      if (retry.digest !== fingerprint) throw new WorkflowError(409, 'The request identifier belongs to a different version.');
      return { submission, versionId: retry._id, created: false, published: submissionPublished(event, submission) };
    }
    const consentRevision = await analysisPermission(userId) ?? undefined;
    if (previous?.digest === fingerprint && previous.consentRevision === consentRevision) {
      return { submission, versionId: previous._id, created: false, published: submissionPublished(event, submission) };
    }
    if (locked(event) || event.status === 'cancelled' || event.status === 'draft') throw new WorkflowError(409, 'Project submission is closed.');
    if (round) {
      if (!eligibleForRound(event.competition, roundPosition(event.competition, round.id), userId)) {
        throw new WorkflowError(403, 'Only participants on the approved shortlist can enter this round.');
      }
      if (round.status !== 'open' || (round.opensAt && round.opensAt > new Date())) throw new WorkflowError(409, 'This round is closed for submissions.');
      if (round.type === 'LIVE_DEMO' && (reviewed(submission) || (await model.exists({ _id: submission._id, 'reviews.0': { $exists: true } })))) {
        throw new WorkflowError(409, 'Live judging has already started for this team.');
      }
      if (previous && !round.allowResubmission) throw new WorkflowError(409, 'This round does not allow replacement submissions.');
    }
    const deadline = round ? round.submissionDeadline : event.hackathonDetails?.submissionDeadline ?? event.endDate;
    if (deadline && deadline < new Date()) throw new WorkflowError(409, 'The submission deadline has passed.');
    if (Object.hasOwn(req.body, 'baseVersionId') && (req.body.baseVersionId ?? null) !== (submission.liveReviewOnly ? null : submission.versionId?.toString() ?? null)) {
      throw new WorkflowError(409, 'A newer version exists. Refresh before you submit.');
    }
    if (submission.versions.length >= 50) throw new WorkflowError(409, 'This project has reached 50 submitted versions.');
    if (requestId && req.body.declaration !== true) throw new WorkflowError(400, 'Confirm the original contribution declaration.');
    if (!submission.isNew && !previous && !submission.liveReviewOnly) {
      const archive = {
        ...projectFields(submission), _id: new Types.ObjectId(), legacy: true,
        digest: digest(JSON.stringify(projectFields(submission))), submittedAt: submission.updatedAt ?? submission.createdAt,
      };
      submission.versions.push(archive);
    }
    const version: ProjectVersion = {
      ...project, declaration: req.body.declaration === true, _id: new Types.ObjectId(), requestId, digest: fingerprint, consentRevision, submittedAt: new Date(),
    };
    Object.assign(submission, project);
    submission.liveReviewOnly = undefined;
    submission.versionId = version._id;
    version.modules = round?.modules;
    submission.versions.push(version);
    submission.analysisPending = Boolean(consentRevision && (!round || round.modules.length));
    submission.verdict = 'PENDING';
    submission.score = 0;
    submission.judgeSummary = '';
    submission.agentBriefSummary = '';
    submission.readmeExcerpt = '';
    submission.ruleChecks = [];
    submission.usedLlm = false;
    submission.humanOverride = undefined;
    await submission.save();
    return { submission, versionId: version._id, created: true, published: false };
  });
  res.status(result.created ? 201 : 200).json({
    success: true, versionId: result.versionId, message: 'Project submitted for review.',
    submission: participantView(result.submission, result.published),
  });
});

export const getMySubmissionForEvent = endpoint(async (req, res) => {
  const eventId = requireId(req.params.eventId);
  const roundId = typeof req.query.roundId === 'string' ? req.query.roundId : undefined;
  const model = roundId ? RoundSubmission : HackathonSubmission;
  const [submission, event, registration] = await Promise.all([
    model.findOne({ eventId, userId: req.user._id, ...(roundId && { competitionRoundId: roundId }) }),
    Event.findById(eventId).select('hackathonDetails.resultsPublished +competition'),
    Registration.exists({ eventId, userId: req.user._id, status: { $ne: 'cancelled' } }),
  ]);
  const round = event && competitionRoundFor(event, roundId);
  if (roundId && !round) throw new WorkflowError(404, 'Competition round not found.');
  const resultsPublished = Boolean(round ? round.status === 'published' : event && locked(event));
  const approvedAi = resultsPublished && round?.aiApprovedBy && submission && !reviewed(submission)
    ? (await aiScores(event, [submission])).get(String(submission.versionId)) : undefined;
  res.json({ success: true, isRegistered: Boolean(registration), resultsPublished,
    canSubmit: round ? eligibleForRound(event.competition, roundPosition(event.competition, round.id), req.user._id) &&
      round.status === 'open' && (!round.opensAt || round.opensAt <= new Date()) &&
      (!round.submissionDeadline || round.submissionDeadline >= new Date()) && (!submission || (submission.liveReviewOnly && !reviewed(submission)) || round.allowResubmission) &&
      !(round.type === 'LIVE_DEMO' && submission && reviewed(submission)) : undefined,
    submission: submission && (!submission.liveReviewOnly || resultsPublished) ? participantView(submission, resultsPublished, approvedAi) : null });
});

export const getMyAllSubmissions = endpoint(async (req, res) => {
  const submissions = await HackathonSubmission.find({ userId: req.user._id })
    .populate('eventId', 'title slug startDate endDate venueName hackathonDetails.resultsPublished').sort({ updatedAt: -1 });
  res.json({ success: true, submissions: submissions.map((sub) => participantView(sub, locked(sub.eventId as unknown as IEvent))) });
});

export const getSubmissionVersions = endpoint(async (req, res) => {
  const sub = await findSubmission(req.params.id);
  const event = await findEvent(sub.eventId);
  if (!sub.userId.equals(req.user._id) && !canManage(req, event)) throw new WorkflowError(403, 'Not authorized.');
  res.json({ success: true, versions: sub.versions.map((version) => ({
    ...projectFields(version), id: version._id, legacy: version.legacy, declaration: version.declaration, submittedAt: version.submittedAt, deckSha256: version.deckSha256,
  })) });
});

export const getEventSubmissions = endpoint(async (req, res) => {
  const event = await findEvent(req.params.eventId);
  if (!canManage(req, event)) throw new WorkflowError(403, 'Not authorized.');
  const submissions = await HackathonSubmission.find({ eventId: event._id })
    .populate('userId', 'name').sort({ updatedAt: -1 });
  const reviewedCount = submissions.filter(reviewed).length;
  const versionIds = submissions.flatMap((submission) => submission.versionId ? [submission.versionId] : []);
  const statuses = await EvaluationRun.find({ versionId: { $in: versionIds } }).select('versionId status');
  const counts = Object.fromEntries(['queued', 'running', 'completed', 'failed', 'withdrawn'].map((status) => [
    status, statuses.filter((run) => run.status === status).length,
  ]));
  counts.queued += submissions.filter((submission) =>
    submission.analysisPending && !statuses.some((run) => run.versionId.equals(submission.versionId))).length;
  const plansLocked = locked(event) || Boolean(await HackathonSubmission.exists({
    eventId: event._id, $or: [{ 'reviews.0': { $exists: true } }, { 'humanOverride.status': { $exists: true } }],
  }));
  res.json({
    success: true, count: submissions.length, reviewedCount, allReviewed: submissions.length > 0 && reviewedCount === submissions.length,
    resultsPublished: locked(event), rubric: rubricFor(event), analysisCounts: counts,
    customCompetition: Boolean(event.competition?.version), roundCount: event.evaluationRoundCount ?? 1, plansLocked,
    rounds: assessmentRounds(event),
    submissions: submissions.map((sub) => ({
      ...participantView(sub, locked(event)), eventId: event._id, teamName: sub.teamName, reviewed: reviewed(sub),
      assignedCount: sub.assignedJudges.length, appealPending: Boolean(sub.appeal?.reason && !sub.appeal.resolvedAt),
    })),
  });
});

export const getJudgeAssignments = endpoint(async (req, res) => {
  const pendingOnly = req.query.pending === 'true';
  const results = await Promise.all([HackathonSubmission, RoundSubmission].map((model) =>
    model.find({ assignedJudges: req.user._id, userId: { $ne: req.user._id } })
      .select(`projectTitle eventId versionId competitionRoundId updatedAt${pendingOnly ? ' humanOverride +reviews' : ''}`)
      .populate('eventId', 'title').sort({ updatedAt: -1 })));
  const ordered = results.flat().sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  if (!pendingOnly) {
    res.json({ success: true, submissions: ordered });
    return;
  }
  const pending = ordered.filter((item) => !reviewed(item) &&
    !currentReviews(item).some((review) => review.reviewer.equals(req.user._id)));
  res.json({
    success: true,
    submissions: pending.map(({ _id, projectTitle, eventId, versionId, competitionRoundId, updatedAt }) =>
      ({ _id, projectTitle, eventId, versionId, competitionRoundId, updatedAt })),
  });
});

const canRecordLiveDecision = (req: AuthRequest, sub: IHackathonSubmission, round?: CompetitionRound) =>
  round?.type === 'LIVE_DEMO' && round.requiredJudges === 1 && currentReviews(sub).length === 0 &&
  (sub.assignedJudges.length === 0 || (sub.assignedJudges.length === 1 && assigned(req, sub)));

export const getReviewWorkspace = endpoint(async (req, res) => {
  const sub = await findSubmission(req.params.id);
  const event = await findEvent(sub.eventId);
  if (!canReview(req, event, sub)) throw new WorkflowError(403, 'Not authorized.');
  const version = latestVersion(sub);
  const manages = canManage(req, event);
  const rounds = scoringRounds(event, sub);
  const competitionRound = competitionRoundFor(event, sub.competitionRoundId);
  const reviews = currentReviews(sub);
  const ownReviews = reviews.filter((review) => review.reviewer.equals(req.user._id));
  const ownReview = reviewsAreComplete(rounds, ownReviews, req.user._id) ? ownReviews.at(-1) : undefined;
  const canSeeEvidence = Boolean(version?.consentRevision && await analysisPermission(sub.userId, version.consentRevision));
  const run = ownReview && canSeeEvidence ? await EvaluationRun.findOne({ versionId: version._id }) : null;
  res.json({
    success: true, manages, published: submissionPublished(event, sub),
    competitionRound: competitionRound ? publicRound(competitionRound) : undefined,
    competitionEventId: competitionRound && (manages || competitionRound.type === 'LIVE_DEMO') ? event._id : undefined,
    trackVerificationRequired: requiresTrackVerification(event.hackathonDetails?.tracks, sub.track),
    trackAvailable: !event.hackathonDetails?.tracks?.length || Boolean(findTrack(event.hackathonDetails.tracks, sub.track)),
    scoringAvailable: !competitionRound || evaluationIsOpen(competitionRound),
    directLiveDecision: canRecordLiveDecision(req, sub, competitionRound),
    liveReviewOnly: Boolean(sub.liveReviewOnly),
    decision: reviewed(sub) ? { status: sub.humanOverride.status, score: sub.score } : undefined,
    project: { ...projectFields(sub), teamName: manages ? sub.teamName : undefined, _id: sub._id, versionId: sub.versionId },
    rubric: rounds[0].rubric, ownReview, reviewed: reviewed(sub),
    rounds: rounds.map((round) => ({ ...round, ownReview: ownReviews.find((review) => review.roundId === round.id) })),
    reviewCount: reviews.length,
    requiredCount: sub.assignedJudges.length,
    requiredHumanReviews: competitionRound?.requiredJudges,
    assignedReviewsComplete: (!competitionRound || reviews.length >= competitionRound.requiredJudges) &&
      sub.assignedJudges.every((judge) => reviewsAreComplete(rounds, reviews, judge)),
    analysisStatus: !version?.consentRevision || version.modules?.length === 0 ? 'manual' : !canSeeEvidence ? 'withdrawn' : !ownReview ? 'hidden' : run?.status ?? 'queued',
    evidence: run?.evidence ?? [], warnings: run?.warnings ?? [], advice: run?.advice ?? [],
    corrections: run ? sub.corrections.filter((correction) => correction.versionId.equals(sub.versionId)) : [],
    reviews: manages && ownReview ? reviews : [],
    appeal: manages && submissionPublished(event, sub) ? sub.appeal : undefined,
  });
});

async function mutateReview(req: AuthRequest, action: (sub: IHackathonSubmission, event: IEvent) => Promise<void>) {
  const original = await findSubmission(req.params.id);
  await withEvaluationLock(original.eventId, async () => {
    const sub = await findSubmission(String(original._id));
    const event = await findEvent(sub.eventId);
    await action(sub, event);
  });
}

function requireCurrentVersion(sub: IHackathonSubmission, value: unknown) {
  if (!sub.versionId || sub.versionId.toString() !== value) throw new WorkflowError(409, 'Refresh and review the current submitted version.');
}

function readRubricScores(rubric: { criteria: Criterion[] }, suppliedScores: unknown, required = false) {
  if ((required || suppliedScores !== undefined) && (!suppliedScores || typeof suppliedScores !== 'object' || Array.isArray(suppliedScores))) {
    throw new WorkflowError(400, 'Enter scores keyed by rubric criterion.');
  }
  const input = suppliedScores as Record<string, number> | undefined;
  const scores = Object.fromEntries(rubric.criteria.map(({ key }) => {
    const value = input && Object.hasOwn(input, key) ? input[key] : required ? undefined : 0;
    if (!Number.isInteger(value) || value < 0 || value > 100) throw new WorkflowError(400, 'Score each criterion from 0 to 100.');
    return [key, value];
  }));
  return { scores, score: Math.round(rubric.criteria.reduce((sum, criterion) =>
    sum + scores[criterion.key] * criterion.weight, 0) / 100) };
}

export const saveIndependentReview = endpoint(async (req, res) => {
  await mutateReview(req, async (sub, event) => {
    if (!canReview(req, event, sub)) throw new WorkflowError(403, 'Not authorized.');
    if (submissionPublished(event, sub) || reviewed(sub)) throw new WorkflowError(409, 'This assessment has been finalized.');
    requireCurrentVersion(sub, req.body.versionId);
    requireRoundEvaluation(event, sub);
    const rounds = scoringRounds(event, sub);
    const round = rounds.find((item) => item.id === req.body.roundId);
    if (!round) throw new WorkflowError(400, 'Select a judging round configured for this event.');
    const ownReviews = currentReviews(sub).filter((review) => review.reviewer.equals(req.user._id));
    const nextRound = rounds.find((item) => !ownReviews.some((review) => review.roundId === item.id));
    if (round !== nextRound) throw new WorkflowError(409, 'Complete each judging round once, in order.');
    const { rubric } = round;
    const { scores, score } = readRubricScores(rubric, req.body.scores);
    const note = text(req.body.note, 2500, 'assessment notes') || 'No assessment notes provided.';
    sub.reviews.push({ roundId: round.id, versionId: sub.versionId, reviewer: req.user._id, rubricVersion: rubric.version, scores, score, note, at: new Date() });
    await sub.save();
  });
  res.json({ success: true, message: 'Independent assessment saved.' });
});

export const rejudgeSubmission = endpoint(async (req, res) => {
  await mutateReview(req, async (sub, event) => {
    if (!canManage(req, event)) throw new WorkflowError(403, 'Not authorized.');
    if (submissionPublished(event, sub) || reviewed(sub)) throw new WorkflowError(409, 'This assessment has been finalized.');
    const version = latestVersion(sub);
    if (!version?.consentRevision || version.modules?.length === 0 || !await analysisPermission(sub.userId, version.consentRevision)) {
      throw new WorkflowError(409, 'The participant has not granted analysis permission for this version.');
    }
    const result = await EvaluationRun.updateOne({ versionId: sub.versionId, status: 'failed' }, {
      $set: { status: 'queued', attempts: 0 }, $unset: { error: '' },
    });
    if (!result.modifiedCount) throw new WorkflowError(409, 'Only a failed evaluation can be retried.');
  });
  res.json({ success: true });
});

export const correctEvidence = endpoint(async (req, res) => {
  await mutateReview(req, async (sub, event) => {
    if (!canManage(req, event) || !canReview(req, event, sub)) throw new WorkflowError(403, 'Not authorized.');
    if (submissionPublished(event, sub) || reviewed(sub)) throw new WorkflowError(409, 'This assessment has been finalized.');
    requireCurrentVersion(sub, req.body.versionId);
    if (!reviewsAreComplete(scoringRounds(event, sub), currentReviews(sub), req.user._id)) {
      throw new WorkflowError(409, 'Complete your independent scoring before correcting evidence.');
    }
    const version = latestVersion(sub);
    if (!version?.consentRevision || version.modules?.length === 0 || !await analysisPermission(sub.userId, version.consentRevision)) {
      throw new WorkflowError(409, 'Analysis consent is unavailable.');
    }
    const evidenceId = requireId(req.body.evidenceId);
    const run = await EvaluationRun.findOne({ versionId: sub.versionId, 'evidence._id': evidenceId }).select('_id');
    if (!run) throw new WorkflowError(404, 'Evidence not found.');
    const { status } = req.body;
    if (!['verified', 'partially_verified', 'unverified'].includes(status)) throw new WorkflowError(400, 'Select an evidence status.');
    if (sub.corrections.length >= 250) throw new WorkflowError(409, 'The correction limit has been reached.');
    sub.corrections.push({ versionId: sub.versionId, evidenceId: new Types.ObjectId(evidenceId), reviewer: req.user._id,
      status, reason: text(req.body.reason, 800, 'correction reason', true), at: new Date() });
    await sub.save();
  });
  res.json({ success: true });
});

function readDecision(req: AuthRequest, sub: IHackathonSubmission, event: IEvent) {
  const { status } = req.body;
  if (!['approved', 'rejected'].includes(status)) throw new WorkflowError(400, 'Select an assessment decision.');
  const tracks = event.hackathonDetails?.tracks;
  const verifyTrack = requiresTrackVerification(tracks, sub.track);
  if (status === 'approved' && tracks?.length && !findTrack(tracks, sub.track)) {
    throw new WorkflowError(409, 'This project was submitted under a track the hackathon does not offer.');
  }
  if (status === 'approved' && verifyTrack && req.body.trackVerified !== true) {
    throw new WorkflowError(400, 'Confirm the submitted work fits the selected track before approving it.');
  }
  const note = text(req.body.note, 2500, 'feedback or decision reason', status === 'rejected') || 'No additional feedback provided.';
  return { status, note, verifyTrack };
}

export const recordLiveDemoDecision = endpoint(async (req, res) => {
  await mutateReview(req, async (sub, event) => {
    if (!canReview(req, event, sub)) throw new WorkflowError(403, 'Not authorized.');
    if (submissionPublished(event, sub) || reviewed(sub)) throw new WorkflowError(409, 'This assessment has been finalized.');
    const round = competitionRoundFor(event, sub.competitionRoundId);
    if (!canRecordLiveDecision(req, sub, round)) {
      throw new WorkflowError(409, 'This team needs its assigned or independent judges to complete the assessment.');
    }
    if (!['published', 'completed'].includes(event.status)) throw new WorkflowError(409, 'This competition is closed for judging.');
    requireCurrentVersion(sub, req.body.versionId);
    requireRoundEvaluation(event, sub);
    const { rubric } = scoringRounds(event, sub)[0];
    const { scores, score } = readRubricScores(rubric, req.body.scores, true);
    const { status, note, verifyTrack } = readDecision(req, sub, event);
    const now = new Date();
    sub.reviews.push({ versionId: sub.versionId, reviewer: req.user._id, rubricVersion: rubric.version, scores, score, note, at: now });
    sub.score = score;
    sub.humanOverride = {
      status, note, reviewedBy: req.user._id, reviewedAt: now, versionId: sub.versionId,
      rubricVersion: rubric.version, trackVerified: status === 'approved' && verifyTrack,
    };
    sub.judgeSummary = note;
    sub.verdict = status === 'approved' ? 'ACCEPTED' : 'DISQUALIFIED';
    await sub.save();
  });
  res.json({ success: true, message: 'Live demo decision saved.' });
});

export const humanReviewSubmission = endpoint(async (req, res) => {
  await mutateReview(req, async (sub, event) => {
    if (!canManage(req, event) || !canReview(req, event, sub)) throw new WorkflowError(403, 'Not authorized.');
    if (submissionPublished(event, sub) || reviewed(sub)) throw new WorkflowError(409, 'This assessment has been finalized.');
    const { status, note, verifyTrack } = readDecision(req, sub, event);
    if (sub.versionId) {
      requireCurrentVersion(sub, req.body.versionId);
      requireRoundEvaluation(event, sub);
      const rounds = scoringRounds(event, sub);
      const reviews = currentReviews(sub);
      const competitionRound = competitionRoundFor(event, sub.competitionRoundId);
      const requiredReviewers = [req.user._id, ...sub.assignedJudges];
      if ((competitionRound && reviews.length < competitionRound.requiredJudges) || !requiredReviewers.every((judge) => reviewsAreComplete(rounds, reviews, judge))) {
        throw new WorkflowError(409, 'Complete all judging rounds before approval.');
      }
      const roundResults = rounds.map((round) => {
        const scores = reviews.filter((review) => review.roundId === round.id).map((review) => review.score);
        return { round, scores, average: scores.reduce((sum, score) => sum + score, 0) / scores.length };
      });
      if (roundResults.some(({ scores }) => Math.max(...scores) - Math.min(...scores) >= 20)) {
        text(req.body.disagreementReason, 800, 'disagreement resolution', true);
      }
      sub.score = Math.round(roundResults.reduce((sum, { average, round }) => sum + average * round.weight, 0) / 100);
      sub.humanOverride = { status, note: [note, req.body.disagreementReason && `Disagreement resolution — ${text(req.body.disagreementReason, 800, 'disagreement resolution')}`].filter(Boolean).join('\n'), reviewedBy: req.user._id, reviewedAt: new Date(), versionId: sub.versionId, rubricVersion: rounds[0].rubric.version };
    } else {
      const { score = 0 } = req.body;
      if (!Number.isInteger(score) || score < 0 || score > 100) throw new WorkflowError(400, 'Enter a human assessment score from 0 to 100.');
      sub.score = score;
      sub.humanOverride = { status, note, reviewedBy: req.user._id, reviewedAt: new Date() };
    }
    if (sub.humanOverride && status === 'approved' && verifyTrack) sub.humanOverride.trackVerified = true;
    sub.judgeSummary = note;
    sub.verdict = status === 'approved' ? 'ACCEPTED' : 'DISQUALIFIED';
    await sub.save();
  });
  res.json({ success: true, message: 'Organizer decision saved.' });
});

export const assignJudge = endpoint(async (req, res) => {
  await mutateReview(req, async (sub, event) => {
    if (!canManage(req, event)) throw new WorkflowError(403, 'Not authorized.');
    if (submissionPublished(event, sub) || reviewed(sub)) throw new WorkflowError(409, 'This assessment has been finalized.');
    const email = text(req.body.email, 240, 'judge email', true).toLowerCase();
    const judge = await User.findOne({ email }).select('_id');
    if (!judge) throw new WorkflowError(404, 'The judge must have a NexusGate account.');
    if ([sub.userId, event.organizerId].some((id) => id.equals(judge._id)) ||
        await Registration.exists({ eventId: event._id, userId: judge._id, status: { $ne: 'cancelled' } })) {
      throw new WorkflowError(400, 'Choose a reviewer who is not competing in this event.');
    }
    if (sub.assignedJudges.some((id) => id.equals(judge._id))) return;
    if (sub.assignedJudges.length >= 5) throw new WorkflowError(409, 'This project already has five assigned judges.');
    sub.assignedJudges.push(judge._id);
    await sub.save();
  });
  res.json({ success: true });
});

export const setEventRubric = endpoint(async (req, res) => {
  const eventId = new Types.ObjectId(requireId(req.params.eventId));
  await withEvaluationLock(eventId, async () => {
    const event = await findEvent(eventId);
    if (!canManage(req, event)) throw new WorkflowError(403, 'Not authorized.');
    if (event.competition) throw new WorkflowError(409, 'Configure this event through Round Builder.');
    if (locked(event) || await HackathonSubmission.exists({ eventId, 'reviews.0': { $exists: true } })) {
      throw new WorkflowError(409, 'The rubric is locked after independent scoring begins.');
    }
    if (!Array.isArray(req.body.criteria) || req.body.criteria.length < 2 || req.body.criteria.length > 12) {
      throw new WorkflowError(400, 'Provide 2 to 12 rubric criteria.');
    }
    const criteria: Criterion[] = req.body.criteria.map((criterion, index) => {
      if (!Number.isInteger(criterion?.weight) || criterion.weight < 1 || criterion.weight > 100) {
        throw new WorkflowError(400, 'Use whole-number weights from 1 to 100.');
      }
      return { key: `criterion_${index + 1}`, title: text(criterion.title, 120, 'criterion title', true), weight: criterion.weight };
    });
    if (criteria.reduce((sum, criterion) => sum + criterion.weight, 0) !== 100) throw new WorkflowError(400, 'Rubric weights must total 100.');
    event.evaluationRubric = { version: randomUUID(), criteria };
    await event.save();
  });
  res.json({ success: true });
});

export const setEventRounds = endpoint(async (req, res) => {
  const eventId = new Types.ObjectId(requireId(req.params.eventId));
  const { count } = req.body;
  if (![1, 3, 4].includes(count)) throw new WorkflowError(400, 'Choose single-round, three-round, or four-round judging.');
  await withEvaluationLock(eventId, async () => {
    const event = await findEvent(eventId);
    if (!canManage(req, event)) throw new WorkflowError(403, 'Not authorized.');
    if (event.competition) throw new WorkflowError(409, 'Configure this event through Round Builder.');
    if (event.eventType !== 'hackathon' && event.domain !== 'Hackathons') throw new WorkflowError(400, 'Judging rounds are available for hackathons.');
    if (locked(event) || await HackathonSubmission.exists({
      eventId, $or: [{ 'reviews.0': { $exists: true } }, { 'humanOverride.status': { $exists: true } }],
    })) {
      throw new WorkflowError(409, 'The judging format is locked after independent scoring or an organizer decision.');
    }
    event.evaluationRoundCount = count === 1 ? undefined : count;
    await event.save();
  });
  res.json({ success: true });
});

export const publishHackathonResults = endpoint(async (req, res) => {
  const eventId = new Types.ObjectId(requireId(req.params.eventId));
  const { event, submissions, newlyPublished } = await withEvaluationLock(eventId, async () => {
    const event = await findEvent(eventId);
    if (!canManage(req, event)) throw new WorkflowError(403, 'Not authorized.');
    if (event.competition) throw new WorkflowError(409, 'Publish results from the competition round controls.');
    if (locked(event)) return { event, submissions: [], newlyPublished: false };
    const submissions = await HackathonSubmission.find({ eventId }).select('userId versionId humanOverride');
    if (!submissions.length) throw new WorkflowError(400, 'No submissions available to publish.');
    const remaining = submissions.filter((submission) => !reviewed(submission)).length;
    if (remaining) throw new WorkflowError(400, `${remaining} submissions still require organizer approval.`);
    event.set('hackathonDetails.resultsPublished', true);
    event.set('hackathonDetails.resultsPublishedAt', new Date());
    await event.save();
    return { event, submissions, newlyPublished: true };
  });
  if (newlyPublished) await Promise.allSettled(submissions.map((submission) => Notification.create({
    userId: submission.userId, title: 'Hackathon results published',
    message: `The official results for "${event.title}" are available.`, type: 'system', link: `/hackathons/${event.slug}`,
  })));
  res.json({ success: true, message: 'Official results published.', resultsPublishedAt: event.hackathonDetails.resultsPublishedAt });
});

export const getFinalReport = endpoint(async (req, res) => {
  const sub = await findSubmission(req.params.id);
  const event = await findEvent(sub.eventId);
  if (!sub.userId.equals(req.user._id) && !canManage(req, event)) throw new WorkflowError(403, 'Not authorized.');
  if (!submissionPublished(event, sub)) throw new WorkflowError(404, 'The official assessment is not available.');
  const approvedAi = !reviewed(sub) ? (await aiScores(event, [sub])).get(String(sub.versionId)) : undefined;
  if (!reviewed(sub) && !approvedAi) throw new WorkflowError(404, 'The official assessment is not available.');
  const reviews = currentReviews(sub);
  const rounds = scoringRounds(event, sub);
  const round = competitionRoundFor(event, sub.competitionRoundId);
  const finalPosition = event.competition ? event.competition.rounds.length - 1 : -1;
  const finalPlacement = round && event.competition?.rounds[finalPosition].id === round.id
    ? (await rankRound(event, finalPosition, await RoundSubmission.find({
      eventId: event._id, competitionRoundId: round.id,
    }).select('competitionRoundId versionId score userId humanOverride projectTitle track'))).find((row) => row.id.equals(sub._id))
    : undefined;
  const breakdown = rounds.flatMap((round) => {
    const scores = reviews.filter((review) => review.roundId === round.id);
    if (!scores.length) return [];
    return [{
      title: round.title,
      weight: round.weight,
      score: Math.round(scores.reduce((sum, review) => sum + review.score, 0) / scores.length),
      criteria: round.rubric.criteria.map((criterion) => ({
        title: criterion.title, weight: criterion.weight,
        score: Math.round(scores.reduce((sum, review) => sum + review.scores[criterion.key], 0) / scores.length),
      })),
    }];
  });
  res.json({
    success: true, projectTitle: sub.projectTitle, versionId: sub.versionId, rubricVersion: sub.humanOverride?.rubricVersion ?? rounds[0].rubric.version,
    score: approvedAi?.score ?? sub.score,
    decision: approvedAi ? approvedAi.trackFit === 'fits' ? 'approved' : 'rejected' : sub.humanOverride.status,
    feedback: approvedAi?.feedback ?? sub.humanOverride?.note,
    approvedAiModel: approvedAi?.model,
    criteria: approvedAi ? rounds[0].rubric.criteria.map((criterion) => ({
      title: criterion.title, weight: criterion.weight, score: approvedAi.criteria.find((entry) => entry.key === criterion.key)?.score,
    })) : rounds.length === 1 ? breakdown[0]?.criteria ?? [] : [],
    rounds: rounds.length > 1 ? breakdown : [],
    publishedAt: round?.publishedAt ?? event.hackathonDetails?.resultsPublishedAt,
    roundTitle: round?.title,
    finalPlacement: finalPlacement ? { score: finalPlacement.score, rank: finalPlacement.rank } : undefined,
    qualification: round ? round.qualifiedUsers.some((user) => user.equals(sub.userId)) : undefined,
    canAppeal: sub.userId.equals(req.user._id),
    appeal: sub.appeal?.reason ? { reason: sub.appeal.reason, at: sub.appeal.at, response: sub.appeal.response } : null,
  });
});

export const recordAppeal = endpoint(async (req, res) => {
  await mutateReview(req, async (sub, event) => {
    if (!submissionPublished(event, sub) || (!reviewed(sub) && !(await aiScores(event, [sub])).has(String(sub.versionId)))) {
      throw new WorkflowError(409, 'Only published assessments can be appealed.');
    }
    if (req.method === 'POST') {
      if (!sub.userId.equals(req.user._id)) throw new WorkflowError(403, 'Not authorized.');
      if (sub.appeal?.reason) throw new WorkflowError(409, 'An appeal was already recorded.');
      sub.appeal = { reason: text(req.body.reason, 2000, 'appeal reason', true), at: new Date() };
    } else {
      if (!canManage(req, event)) throw new WorkflowError(403, 'Not authorized.');
      if (!sub.appeal?.reason || sub.appeal?.resolvedAt) throw new WorkflowError(409, 'There is no open appeal.');
      sub.set('appeal.response', text(req.body.response, 2500, 'appeal response', true));
      sub.set('appeal.resolvedAt', new Date());
      sub.set('appeal.resolvedBy', req.user._id);
    }
    await sub.save();
  });
  res.json({ success: true });
});
