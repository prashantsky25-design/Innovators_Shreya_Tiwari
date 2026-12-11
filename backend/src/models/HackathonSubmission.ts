import mongoose, { Schema, Document } from 'mongoose';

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
    },
  },
  { timestamps: true }
);

HackathonSubmissionSchema.index({ eventId: 1, userId: 1 }, { unique: true });

export const HackathonSubmission = mongoose.model<IHackathonSubmission>(
  'HackathonSubmission',
  HackathonSubmissionSchema
);
