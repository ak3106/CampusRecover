import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export async function list(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const filter = { recipient: req.user._id };
  const [notifications, total] = await Promise.all([
    Notification.find(filter).populate('relatedItem', 'title type').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Notification.countDocuments(filter),
  ]);
  return sendSuccess(res, 200, 'Notifications fetched successfully', { notifications, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}

export async function markRead(req, res) {
  const notification = await Notification.findOneAndUpdate({ _id: req.params.id, recipient: req.user._id }, { $set: { isRead: true } }, { returnDocument: 'after' });
  if (!notification) throw new ApiError(404, 'Notification not found');
  return sendSuccess(res, 200, 'Notification marked as read', { notification });
}

export async function markAllRead(req, res) {
  const result = await Notification.updateMany({ recipient: req.user._id, isRead: false }, { $set: { isRead: true } });
  return sendSuccess(res, 200, 'Notifications marked as read', { modifiedCount: result.modifiedCount });
}
