import mongoose from 'mongoose';
import { CLAIM_STATUSES } from '../constants.js';

const claimSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    claimant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    answers: { type: mongoose.Schema.Types.Mixed, required: true, select: false },
    status: { type: String, enum: Object.values(CLAIM_STATUSES), default: CLAIM_STATUSES.PENDING, index: true },
    requiresAdminReview: { type: Boolean, default: false, index: true },
    isDisputed: { type: Boolean, default: false, index: true },
    disputeNotes: { type: String, trim: true, maxlength: 2000, select: false },
    disputedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    disputedAt: { type: Date },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewNotes: { type: String, trim: true, maxlength: 2000, select: false },
    reviewedAt: { type: Date },
  },
  { timestamps: true, strict: true },
);

claimSchema.index({ item: 1, status: 1 });
claimSchema.index({ item: 1 }, { unique: true, partialFilterExpression: { status: 'APPROVED' } });

export default mongoose.models.Claim || mongoose.model('Claim', claimSchema);
