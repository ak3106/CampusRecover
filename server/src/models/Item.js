import mongoose from 'mongoose';
import { CUSTODY_STATUSES, ITEM_STATUSES, ITEM_TYPES } from '../constants.js';

const imageSchema = new mongoose.Schema(
  { url: { type: String, required: true }, publicId: { type: String, required: true } },
  { _id: false },
);

const itemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    type: { type: String, enum: Object.values(ITEM_TYPES), required: true, index: true },
    category: { type: String, required: true, trim: true, lowercase: true, maxlength: 80, index: true },
    images: { type: [imageSchema], default: [] },
    location: { type: mongoose.Schema.Types.ObjectId, ref: 'Location', required: true, index: true },
    additionalLocationDetails: { type: String, trim: true, maxlength: 500 },
    eventDate: { type: Date, required: true, index: true },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    privateDetails: { type: mongoose.Schema.Types.Mixed, select: false },
    custodyStatus: { type: String, enum: Object.values(CUSTODY_STATUSES), default: CUSTODY_STATUSES.NOT_APPLICABLE, index: true },
    itemStatus: { type: String, enum: Object.values(ITEM_STATUSES), default: ITEM_STATUSES.OPEN, index: true },
    isSensitive: { type: Boolean, default: false, index: true },
    estimatedValue: { type: Number, min: 0, select: false },
  },
  { timestamps: true, strict: true },
);

itemSchema.index({ type: 1, itemStatus: 1, category: 1, eventDate: 1 });

export default mongoose.models.Item || mongoose.model('Item', itemSchema);
