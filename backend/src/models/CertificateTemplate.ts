import mongoose, { Schema, Document } from 'mongoose';

export interface ICertificateSponsor {
  name: string;
  logoUrl?: string;
  tier?: string;
}

export interface ICertificateTemplate extends Document {
  organizerId: mongoose.Types.ObjectId;
  eventId?: mongoose.Types.ObjectId;
  name: string;
  title: string;
  subtitle: string;
  bodyText: string;
  signatureName: string;
  signatureTitle: string;
  signatureImageUrl?: string;
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: 'Helvetica' | 'Times-Roman' | 'Courier';
  themeName: string;
  borderStyle: 'classic' | 'modern' | 'minimal' | 'golden' | 'cyber';
  showQr: boolean;
  bgImageUrl?: string;
  sponsors: ICertificateSponsor[];
  generatedByAgent: boolean;
  agentReasoning?: string;
  approvedByHuman: boolean;
  approvedAt?: Date;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CertificateTemplateSchema = new Schema<ICertificateTemplate>(
  {
    organizerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    eventId: { type: Schema.Types.ObjectId, ref: 'Event' },
    name: { type: String, required: true, trim: true },
    title: { type: String, default: 'CERTIFICATE OF EXCELLENCE' },
    subtitle: { type: String, default: 'THIS IS PROUDLY PRESENTED TO' },
    bodyText: {
      type: String,
      default: 'for active participation and outstanding commitment demonstrated during the event',
    },
    signatureName: { type: String, default: 'Event Director' },
    signatureTitle: { type: String, default: 'Lead Organizer, Elevate' },
    signatureImageUrl: { type: String, default: '' },
    primaryColor: { type: String, default: '#4338ca' },
    accentColor: { type: String, default: '#eab308' },
    backgroundColor: { type: String, default: '#fafafa' },
    textColor: { type: String, default: '#0f172a' },
    fontFamily: {
      type: String,
      enum: ['Helvetica', 'Times-Roman', 'Courier'],
      default: 'Helvetica',
    },
    themeName: { type: String, default: 'Royal Indigo & Gold' },
    borderStyle: {
      type: String,
      enum: ['classic', 'modern', 'minimal', 'golden', 'cyber'],
      default: 'golden',
    },
    showQr: { type: Boolean, default: true },
    bgImageUrl: { type: String, default: '' },
    sponsors: [
      {
        name: { type: String, required: true, trim: true },
        logoUrl: { type: String, default: '' },
        tier: { type: String, default: 'Partner' },
      },
    ],
    generatedByAgent: { type: Boolean, default: false },
    agentReasoning: { type: String, default: '' },
    approvedByHuman: { type: Boolean, default: true },
    approvedAt: { type: Date },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const CertificateTemplate = mongoose.model<ICertificateTemplate>(
  'CertificateTemplate',
  CertificateTemplateSchema
);
