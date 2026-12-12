import mongoose, { Schema, Document } from 'mongoose';
import type { AnalysisModule } from '../services/competitionPlan.js';

export type JudgeVerdict =
  | 'PENDING'
  | 'RUNNING'
  | 'ACCEPTED'
  | 'WRONG_ANSWER'
  | 'COMPILATION_ERROR'
  | 'PRESENTATION_ERROR'
  | 'TIME_LIMIT_EXCEEDED'
  | 'DISQUALIFIED';

export interface IRuleCheckResult {
  ruleCode: string;
  ruleName: string;
  passed: boolean;
  verdict: 'PASS' | 'FAIL' | 'WARN';
  points: number;
  maxPoints: number;
  details: string;
}

export interface ProjectInput {
  teamName: string;
  track: string;
  projectTitle: string;
  description: string;
  techStack: string[];
  githubUrl: string;
  prototypeUrl: string;
  pptUrl: string;
  pptFileName?: string;
  commit?: string;
  claims: string[];
  deckId?: mongoose.Types.ObjectId;
  deckSha256?: string;
  demoVideoUrl?: string;
  architectureUrl?: string;
  documentationUrl?: string;
}

export interface ProjectVersion extends ProjectInput {
  _id: mongoose.Types.ObjectId;
  requestId?: string;
  declaration?: boolean;
  legacy?: boolean;
  digest: string;
  consentRevision?: string;
  modules?: AnalysisModule[];
  submittedAt: Date;
}

export interface IndependentReview {
  roundId?: string;
  versionId: mongoose.Types.ObjectId;
  reviewer: mongoose.Types.ObjectId;
  rubricVersion: string;
  scores: Record<string, number>;
  score: number;
  note: string;
  at: Date;
}

const versionSchema = new Schema<ProjectVersion>({
  teamName: String, track: String, projectTitle: String, description: String,
  techStack: [String], githubUrl: String, prototypeUrl: String, pptUrl: String, pptFileName: String,
  commit: String, claims: [String], deckId: Schema.Types.ObjectId, deckSha256: String,
  demoVideoUrl: String, architectureUrl: String, documentationUrl: String,
  requestId: String, declaration: Boolean, legacy: Boolean, digest: String, consentRevision: String, modules: { type: [String], default: undefined }, submittedAt: Date,
});

const reviewSchema = new Schema<IndependentReview>({
  roundId: String,
  versionId: Schema.Types.ObjectId, reviewer: Schema.Types.ObjectId,
  rubricVersion: String, scores: { type: Schema.Types.Mixed, required: true }, score: Number,
  note: String, at: Date,
}, { _id: false });

export interface IHackathonSubmission extends Document {
  eventId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  teamName: string;
  track: string;
  projectTitle: string;
  description: string;
  techStack: string[];
  githubUrl: string;
  prototypeUrl: string;
  pptUrl: string;
  pptFileName?: string;
  versionId?: mongoose.Types.ObjectId;
  competitionRoundId?: string;
  liveReviewOnly?: boolean;
  analysisPending?: boolean;
  versions: ProjectVersion[];
  reviews: IndependentReview[];
  assignedJudges: mongoose.Types.ObjectId[];
  corrections: { versionId: mongoose.Types.ObjectId; evidenceId: mongoose.Types.ObjectId; reviewer: mongoose.Types.ObjectId; status: string; reason: string; at: Date }[];
  appeal?: { reason: string; at: Date; response?: string; resolvedAt?: Date; resolvedBy?: mongoose.Types.ObjectId };
  commit?: string;
  claims: string[];
  deckId?: mongoose.Types.ObjectId;
  deckSha256?: string;
  demoVideoUrl?: string;
  architectureUrl?: string;
  documentationUrl?: string;
  verdict: JudgeVerdict;
  score: number;
  ruleChecks: IRuleCheckResult[];
  judgeSummary: string;
  agentBriefSummary: string;
  readmeExcerpt?: string;
  usedLlm: boolean;
  judgedAt: Date;
  humanOverride?: {
    status: 'approved' | 'rejected';
    note?: string;
    reviewedBy?: mongoose.Types.ObjectId;
    reviewedAt?: Date;
    versionId?: mongoose.Types.ObjectId;
    rubricVersion?: string;
    trackVerified?: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const HackathonSubmissionSchema = new Schema<IHackathonSubmission>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    teamName: { type: String, default: 'Solo Builder', trim: true },
    track: { type: String, default: 'Open Innovation', trim: true },
    projectTitle: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    techStack: [{ type: String, trim: true }],
    githubUrl: { type: String, required: true, trim: true },
    prototypeUrl: { type: String, required: true, trim: true },
    pptUrl: { type: String, required: true, trim: true },
    pptFileName: { type: String, default: '' },
    versionId: Schema.Types.ObjectId,
    analysisPending: { type: Boolean, index: true },
    versions: { type: [versionSchema], default: [], select: false },
    assignedJudges: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    reviews: { type: [reviewSchema], default: [], select: false },
    corrections: { type: [{
      versionId: Schema.Types.ObjectId, evidenceId: Schema.Types.ObjectId,
      reviewer: Schema.Types.ObjectId, status: String, reason: String, at: Date,
    }], default: [], select: false },
    appeal: { reason: String, at: Date, response: String, resolvedAt: Date, resolvedBy: Schema.Types.ObjectId },
    commit: String,
    claims: { type: [String], default: [] },
    deckId: Schema.Types.ObjectId,
    deckSha256: String,
    demoVideoUrl: String, architectureUrl: String, documentationUrl: String,
    verdict: {
      type: String,
      enum: [
        'PENDING',
        'RUNNING',
        'ACCEPTED',
        'WRONG_ANSWER',
        'COMPILATION_ERROR',
        'PRESENTATION_ERROR',
        'TIME_LIMIT_EXCEEDED',
        'DISQUALIFIED',
      ],
      default: 'PENDING',
      index: true,
    },
    score: { type: Number, default: 0, min: 0, max: 100 },
    ruleChecks: [
      {
        ruleCode: { type: String, required: true },
        ruleName: { type: String, required: true },
        passed: { type: Boolean, required: true },
        verdict: { type: String, enum: ['PASS', 'FAIL', 'WARN'], required: true },
        points: { type: Number, required: true },
        maxPoints: { type: Number, required: true },
        details: { type: String, required: true },
      },
    ],
    judgeSummary: { type: String, default: '' },
    agentBriefSummary: { type: String, default: '' },
    readmeExcerpt: { type: String, default: '' },
    usedLlm: { type: Boolean, default: false },
    judgedAt: { type: Date, default: Date.now },
    humanOverride: {
      status: { type: String, enum: ['approved', 'rejected'] },
      note: { type: String },
      reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      reviewedAt: { type: Date },
      versionId: Schema.Types.ObjectId,
      rubricVersion: String,
      trackVerified: Boolean,
    },
  },
  { timestamps: true }
);

HackathonSubmissionSchema.index({ eventId: 1, userId: 1 }, { unique: true });

HackathonSubmissionSchema.index({ 'versions.deckId': 1 });
HackathonSubmissionSchema.index({ assignedJudges: 1 });

// A separate collection preserves the event/user uniqueness of legacy submissions.
const RoundSubmissionSchema = HackathonSubmissionSchema.clone();
RoundSubmissionSchema.clearIndexes();
RoundSubmissionSchema.add({ competitionRoundId: { type: String, required: true }, liveReviewOnly: Boolean });
for (const field of ['githubUrl', 'prototypeUrl', 'pptUrl']) RoundSubmissionSchema.path(field).required(false);
RoundSubmissionSchema.index({ eventId: 1, competitionRoundId: 1, userId: 1 }, { unique: true });
RoundSubmissionSchema.index({ 'versions.deckId': 1 });
RoundSubmissionSchema.index({ assignedJudges: 1 });
export const RoundSubmission = mongoose.model<IHackathonSubmission>('RoundSubmission', RoundSubmissionSchema);

export const HackathonSubmission = mongoose.model<IHackathonSubmission>(
  'HackathonSubmission',
  HackathonSubmissionSchema
);
