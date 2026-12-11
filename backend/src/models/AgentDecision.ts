import mongoose, { Schema, Document } from 'mongoose';

export type AgentName = 'CertificateDesignAgent' | 'EventReadinessAgent' | 'BatchIssuanceAgent';
export type DecisionType = 'certificate_design' | 'event_launch_review' | 'batch_certificate_issuance';
export type DecisionStatus = 'pending_approval' | 'approved' | 'modified_and_approved' | 'rejected';

export interface IAgentDecision extends Document {
  agentName: AgentName;
  decisionType: DecisionType;
  organizerId: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  status: DecisionStatus;
  title: string;
  summary: string;
  reasoning: string[];
  confidenceScore: number;
  usedLlm: boolean;
  proposedPayload: Record<string, any>;
  humanEdits?: Record<string, any>;
  humanFeedback?: string;
  decidedBy?: mongoose.Types.ObjectId;
  decidedAt?: Date;
  appliedResourceId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const AgentDecisionSchema = new Schema<IAgentDecision>(
  {
    agentName: {
      type: String,
      enum: ['CertificateDesignAgent', 'EventReadinessAgent', 'BatchIssuanceAgent'],
      required: true,
    },
    decisionType: {
      type: String,
      enum: ['certificate_design', 'event_launch_review', 'batch_certificate_issuance'],
      required: true,
    },
    organizerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    status: {
      type: String,
      enum: ['pending_approval', 'approved', 'modified_and_approved', 'rejected'],
      default: 'pending_approval',
      index: true,
    },
    title: { type: String, required: true },
    summary: { type: String, required: true },
    reasoning: [{ type: String }],
    confidenceScore: { type: Number, default: 92, min: 0, max: 100 },
    usedLlm: { type: Boolean, default: false },
    proposedPayload: { type: Schema.Types.Mixed, required: true },
    humanEdits: { type: Schema.Types.Mixed },
    humanFeedback: { type: String, default: '' },
    decidedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    decidedAt: { type: Date },
    appliedResourceId: { type: String, default: '' },
  },
  { timestamps: true }
);

AgentDecisionSchema.index({ organizerId: 1, status: 1, createdAt: -1 });

export const AgentDecision = mongoose.model<IAgentDecision>('AgentDecision', AgentDecisionSchema);
