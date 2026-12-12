import { Schema, Types } from 'mongoose';
import type { Criterion } from './evaluationPolicy.js';

export const roundTypes = [
  'IDEA_SCREENING', 'PITCH_DECK', 'PROTOTYPE', 'DEMO_VIDEO', 'TECHNICAL_REVIEW',
  'LIVE_DEMO', 'VIVA', 'BUSINESS_PITCH', 'GRAND_FINALE', 'CUSTOM',
] as const;
export const artifactTypes = ['pitch', 'repository', 'commit', 'prototype', 'demoVideo', 'architecture', 'documentation', 'claims'] as const;
export const analysisModules = ['pitch', 'repository'] as const;
export type Artifact = typeof artifactTypes[number];
export type AnalysisModule = typeof analysisModules[number];

export interface CompetitionRound {
  id: string;
  type: typeof roundTypes[number];
  title: string;
  instructions: string;
  mode: 'online' | 'in-person' | 'hybrid';
  opensAt?: Date;
  submissionDeadline?: Date;
  evaluationOpensAt?: Date;
  evaluationDeadline?: Date;
  resultsAt?: Date;
  requiredArtifacts: Artifact[];
  optionalArtifacts: Artifact[];
  modules: AnalysisModule[];
  criteria: (Criterion & { description?: string; anchor?: string })[];
  requiredJudges: number;
  weight: number;
  qualification: { method: 'all' | 'top' | 'percentage' | 'threshold'; value: number };
  allowResubmission: boolean;
  status: 'draft' | 'open' | 'closed' | 'published';
  transitions: { status: string; actor: Types.ObjectId; at: Date }[];
  qualifiedUsers: Types.ObjectId[];
  qualificationOverrides?: { submissionId: Types.ObjectId; qualifies: boolean; reason: string; actor: Types.ObjectId; at: Date }[];
  publishedAt?: Date;
  aiRequestedAt?: Date;
  aiApprovedBy?: Types.ObjectId;
}

export interface CompetitionPlan {
  version: string;
  scoring: 'cumulative' | 'final-only';
  rounds: CompetitionRound[];
}

const roundSchema = new Schema<CompetitionRound>({
  id: String, type: String, title: String, instructions: String, mode: String,
  opensAt: Date, submissionDeadline: Date, evaluationOpensAt: Date, evaluationDeadline: Date, resultsAt: Date,
  requiredArtifacts: [String], optionalArtifacts: [String], modules: [String],
  criteria: [{ _id: false, key: String, title: String, weight: Number, description: String, anchor: String }],
  requiredJudges: Number, weight: Number,
  qualification: { method: String, value: Number },
  allowResubmission: Boolean, status: String,
  transitions: [{ _id: false, status: String, actor: Schema.Types.ObjectId, at: Date }],
  qualifiedUsers: [Schema.Types.ObjectId], publishedAt: Date, aiRequestedAt: Date, aiApprovedBy: Schema.Types.ObjectId,
  qualificationOverrides: [{ _id: false, submissionId: Schema.Types.ObjectId, qualifies: Boolean, reason: String, actor: Schema.Types.ObjectId, at: Date }],
}, { _id: false });

export const competitionSchema = new Schema<CompetitionPlan>({
  version: String, scoring: String, rounds: [roundSchema],
}, { _id: false });

export function roundPosition(plan: CompetitionPlan, id: string) {
  return plan.rounds.findIndex((round) => round.id === id);
}

export function eligibleForRound(plan: CompetitionPlan, position: number, userId: Types.ObjectId) {
  if (position === 0) return true;
  const previous = plan.rounds[position - 1];
  return previous?.status === 'published' && previous.qualifiedUsers.some((id) => id.equals(userId));
}

export function evaluationIsOpen(round: CompetitionRound, now = new Date()) {
  return Boolean(round && (round.status === 'closed' || (round.type === 'LIVE_DEMO' && round.status === 'open')) &&
    (!round.opensAt || round.opensAt <= now) && (!round.evaluationOpensAt || round.evaluationOpensAt <= now) &&
    (!round.evaluationDeadline || round.evaluationDeadline >= now));
}

export function publicRound(round: CompetitionRound) {
  const { id, type, title, instructions, mode, opensAt, submissionDeadline, evaluationOpensAt, evaluationDeadline,
    resultsAt, requiredArtifacts, optionalArtifacts, modules, criteria, requiredJudges, weight, qualification,
    allowResubmission, status, publishedAt } = round;
  return { id, type, title, instructions, mode, opensAt, submissionDeadline, evaluationOpensAt, evaluationDeadline,
    resultsAt, requiredArtifacts, optionalArtifacts, modules, criteria, requiredJudges, weight, qualification,
    allowResubmission, status, publishedAt,
    qualifiedCount: status === 'published' ? round.qualifiedUsers.length : undefined };
}
