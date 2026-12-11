import mongoose, { Schema, Document } from 'mongoose';

export interface IGoodieClaim extends Document {
  userId: mongoose.Types.ObjectId;
  goodieId: string;
  goodieName: string;
  coinsCost: number;
  claimCode: string;
  shippingSize?: string;
  deliveryNote?: string;
  status: 'claimed' | 'dispatched' | 'delivered';
  claimedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const GoodieClaimSchema = new Schema<IGoodieClaim>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    goodieId: { type: String, required: true },
    goodieName: { type: String, required: true },
    coinsCost: { type: Number, required: true, default: 100 },
    claimCode: { type: String, required: true, unique: true },
    shippingSize: { type: String, default: 'M' },
    deliveryNote: { type: String, default: '' },
    status: {
      type: String,
      enum: ['claimed', 'dispatched', 'delivered'],
      default: 'claimed',
    },
    claimedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const GoodieClaim = mongoose.model<IGoodieClaim>('GoodieClaim', GoodieClaimSchema);
