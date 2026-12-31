import mongoose from 'mongoose';
import { HANDOVER_METHODS, HANDOVER_STATUSES } from '../constants.js';

const handoverSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
    claim: { type: mongoose.Schema.Types.ObjectId, ref: 'Claim', required: true, index: true },
    method: { type: String, enum: Object.values(HANDOVER_METHODS), required: true },
    releasedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    handoverReference: { type: String, required: true, unique: true, index: true },
    status: { type: String, enum: Object.values(HANDOVER_STATUSES), default: HANDOVER_STATUSES.PENDING, index: true },
    completedAt: { type: Date },
  },
  { timestamps: true, strict: true },
);

export default mongoose.models.Handover || mongoose.model('Handover', handoverSchema);
