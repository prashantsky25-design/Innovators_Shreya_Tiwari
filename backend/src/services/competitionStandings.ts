import type { IEvent } from '../models/Event.js';
import { RoundSubmission, type IHackathonSubmission } from '../models/HackathonSubmission.js';
import { aiScores, type AiScore } from './aiJudging.js';

export async function rankRound(event: IEvent, position: number, submissions: IHackathonSubmission[], provisional?: Map<string, AiScore>) {
  const { scoring, rounds } = event.competition;
  const round = rounds[position];
  const proposals = provisional ?? await aiScores(event, submissions);
  const approved = submissions.flatMap((sub) => {
    if (sub.humanOverride?.versionId?.equals(sub.versionId)) {
      return sub.humanOverride.status === 'approved' ? [{ sub, score: sub.score }] : [];
    }
    const proposed = proposals.get(String(sub.versionId));
    return proposed?.trackFit === 'fits' ? [{ sub, score: proposed.score }] : [];
  });
  const cumulative = scoring === 'cumulative' && position === rounds.length - 1 && position > 0;
  const previous = cumulative ? await RoundSubmission.find({
    eventId: event._id, userId: { $in: approved.map(({ sub }) => sub.userId) },
    competitionRoundId: { $in: rounds.slice(0, position).map((stage) => stage.id) },
  }).select('userId competitionRoundId versionId humanOverride score teamName projectTitle') : [];
  const previousAi = await aiScores(event, previous);
  const weights = new Map(rounds.map((stage) => [stage.id, stage.weight]));
  const totals = new Map<string, number>();
  for (const sub of previous) {
    const user = String(sub.userId);
    const score = sub.humanOverride?.status ? sub.score : previousAi.get(String(sub.versionId))?.score ?? sub.score;
    totals.set(user, (totals.get(user) ?? 0) + score * (weights.get(sub.competitionRoundId) ?? 0));
  }
  const rows = approved.map(({ sub, score }) => ({
    id: sub._id, userId: sub.userId, name: sub.projectTitle, teamName: sub.teamName, track: sub.track, roundScore: score,
    score: cumulative ? Math.round(((totals.get(String(sub.userId)) ?? 0) + score * round.weight) / 100) : score,
  })).sort((a, b) => b.score - a.score || b.roundScore - a.roundScore || a.id.toString().localeCompare(b.id.toString()));
  const { method, value } = round.qualification;
  // Default all teams to selected - organizer manually deselects teams that shouldn't advance
  const qualifiesDefault = method === 'threshold' ? (row: typeof rows[0]) => row.score >= value : () => true;
  return rows.map((row, index) => ({ ...row, rank: index + 1, qualifies: qualifiesDefault(row) }));
}

