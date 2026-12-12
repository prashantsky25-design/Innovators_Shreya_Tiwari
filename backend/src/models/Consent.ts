import { Schema, model, Types } from 'mongoose';

export const ANALYSIS_POLICY = 'project-analysis-v1';
export const SCORING_POLICY = 'ai-scoring-ollama-v1';

const change = new Schema({
  granted: { type: Boolean, required: true },
  revision: { type: String, required: true },
  at: { type: Date, required: true },
  policy: String,
}, { _id: false });

const schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  purpose: { type: String, default: 'project-analysis', immutable: true },
  policy: { type: String, required: true },
  current: { type: change, required: true },
  history: { type: [change], default: [] },
});

export const Consent = model('Consent', schema);
export const ScoringConsent = model('ScoringConsent', schema.clone());

export async function analysisPermission(userId: Types.ObjectId, revision?: string) {
  const consent = await Consent.findOne({ userId, policy: ANALYSIS_POLICY, 'current.granted': true });
  return consent && (!revision || consent.current.revision === revision) ? consent.current.revision : null;
}

export async function scoringPermission(userId: Types.ObjectId) {
  const consent = await ScoringConsent.findOne({ userId, policy: SCORING_POLICY, 'current.granted': true });
  return consent?.current.revision ?? null;
}
