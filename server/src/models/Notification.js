import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    type: { type: String, required: true, trim: true, maxlength: 80 },
    relatedItem: { type: mongoose.Schema.Types.ObjectId, ref: 'Item' },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, strict: true },
);

export default mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
