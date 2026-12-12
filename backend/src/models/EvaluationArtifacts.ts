import { Schema, model } from 'mongoose';

const deckSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true },
  storageKey: { type: String, required: true },
  sha256: { type: String, required: true },
  size: { type: Number, required: true },
}, { timestamps: true });

export const PitchArtifact = model('PitchArtifact', deckSchema);

const evidenceSchema = new Schema({
  claim: { type: String },
  finding: { type: String, required: true },
  status: { type: String, enum: ['observed', 'candidate', 'manual_review'], required: true },
  source: {
    kind: { type: String, enum: ['repository', 'source_code', 'pitch', 'claim'], required: true },
    path: String,
    url: String,
    line: Number,
    page: Number,
    sha256: String,
  },
});

const runSchema = new Schema({
  submissionId: { type: Schema.Types.ObjectId, ref: 'HackathonSubmission', required: true, index: true },
  versionId: { type: Schema.Types.ObjectId, required: true, unique: true },
  eventId: Schema.Types.ObjectId,
  competitionRoundId: String,
  consentRevision: { type: String, required: true },
  analyzer: { type: String, default: 'artifact-evidence-v1', immutable: true },
  status: { type: String, enum: ['queued', 'running', 'completed', 'failed', 'withdrawn'], required: true },
  attempts: { type: Number, default: 0 },
  leaseUntil: Date,
  leaseId: String,
  evidence: { type: [evidenceSchema], default: [] },
  warnings: { type: [String], default: [] },
  advice: { type: [{ _id: false, index: Number, action: String, model: String }], default: [] },
  error: String,
}, { timestamps: true });
runSchema.index({ status: 1, leaseUntil: 1, createdAt: 1 });

export const EvaluationRun = model('EvaluationRun', runSchema);
export type Evidence = {
  claim?: string;
  finding: string;
  status: 'observed' | 'candidate' | 'manual_review';
  source: {
    kind: 'repository' | 'source_code' | 'pitch' | 'claim';
    path?: string;
    url?: string;
    line?: number;
    page?: number;
    sha256?: string;
  };
};

const proposedScoreSchema = new Schema({
  versionId: { type: Schema.Types.ObjectId, required: true, unique: true },
  eventId: { type: Schema.Types.ObjectId, required: true },
  roundId: { type: String, required: true },
  submissionId: { type: Schema.Types.ObjectId, required: true },
  consentRevision: { type: String, required: true },
  provider: { type: String, enum: ['deepseek', 'groq', 'ollama'] },
  status: { type: String, enum: ['queued', 'running', 'ready', 'failed'], required: true },
  lease: String,
  leaseUntil: Date,
  model: String,
  rubricVersion: String,
  score: Number,
  feedback: String,
  trackFit: { type: String, enum: ['fits', 'mismatch', 'uncertain'] },
  criteria: [{ _id: false, key: String, score: Number, reason: String }],
  error: String,
}, { timestamps: true });
proposedScoreSchema.index({ status: 1, leaseUntil: 1, createdAt: 1 });
proposedScoreSchema.index({ eventId: 1, roundId: 1 });
export const ProposedScore = model('ProposedScore', proposedScoreSchema);
