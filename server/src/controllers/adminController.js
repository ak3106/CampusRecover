import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Item from '../models/Item.js';
import Claim from '../models/Claim.js';
import Handover from '../models/Handover.js';
import AuditLog from '../models/AuditLog.js';
import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { config } from '../config/env.js';
import { CLAIM_STATUSES, HANDOVER_STATUSES, ITEM_STATUSES, ITEM_TYPES, ROLES } from '../constants.js';
import { serializeItem, serializeUser } from '../utils/serialize.js';
import { recordAudit } from '../services/auditService.js';
import { createNotification } from '../services/notificationService.js';
import { listClaimsForReview } from '../services/claimService.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function provisionUser(req, res) {
  const data = req.validatedBody;
  const password = await bcrypt.hash(data.password, config.bcryptRounds);
  const user = await User.create({ ...data, password, isVerified: data.isVerified ?? true, isActive: true });
  await recordAudit({ performedBy: req.user._id, action: 'USER_PROVISIONED', entityType: 'User', entityId: user._id, newState: { role: user.role, email: user.email } });
  return sendSuccess(res, 201, `${user.role} account provisioned successfully`, { user: serializeUser(user) });
}

export async function dashboard(_req, res) {
  const [users, activeUsers, items, openItems, lostItems, foundItems, claims, pendingClaims, completedHandovers, unreadNotifications] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: true }),
    Item.countDocuments(),
    Item.countDocuments({ itemStatus: ITEM_STATUSES.OPEN }),
    Item.countDocuments({ type: ITEM_TYPES.LOST }),
    Item.countDocuments({ type: ITEM_TYPES.FOUND }),
    Claim.countDocuments(),
    Claim.countDocuments({ status: { $in: [CLAIM_STATUSES.PENDING, CLAIM_STATUSES.UNDER_REVIEW] } }),
    Handover.countDocuments({ status: HANDOVER_STATUSES.COMPLETED }),
    Notification.countDocuments({ isRead: false }),
  ]);
  return sendSuccess(res, 200, 'Dashboard statistics fetched successfully', { statistics: { users, activeUsers, items, openItems, lostItems, foundItems, claims, pendingClaims, completedHandovers, unreadNotifications } });
}

export async function listUsers(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const filter = {};
  if (req.query.role && Object.values(ROLES).includes(req.query.role)) filter.role = req.query.role;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
  if (req.query.keyword) {
    const keyword = new RegExp(escapeRegex(req.query.keyword), 'i');
    filter.$or = [{ name: keyword }, { email: keyword }, { enrollmentNumber: keyword }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  return sendSuccess(res, 200, 'Users fetched successfully', { users: users.map(serializeUser), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}

export async function setUserStatus(req, res) {
  if (req.params.id === req.user._id.toString()) throw new ApiError(400, 'You cannot deactivate your own account');
  const user = await User.findById(req.validatedParams.id);
  if (!user) throw new ApiError(404, 'User not found');
  const isActive = Boolean(req.body.isActive);
  const previousState = { isActive: user.isActive };
  user.isActive = isActive;
  await user.save();
  await recordAudit({ performedBy: req.user._id, action: isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED', entityType: 'User', entityId: user._id, previousState, newState: { isActive } });
  return sendSuccess(res, 200, `User ${isActive ? 'activated' : 'deactivated'} successfully`, { user: serializeUser(user) });
}

export async function listItems(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const filter = {};
  if (req.query.type && Object.values(ITEM_TYPES).includes(req.query.type)) filter.type = req.query.type;
  if (req.query.itemStatus && Object.values(ITEM_STATUSES).includes(req.query.itemStatus)) filter.itemStatus = req.query.itemStatus;
  const [items, total] = await Promise.all([
    Item.find(filter).populate('location').populate('reportedBy', 'name email enrollmentNumber role').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Item.countDocuments(filter),
  ]);
  return sendSuccess(res, 200, 'Moderation items fetched successfully', { items: items.map((item) => serializeItem(item)), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}

export async function moderateItem(req, res) {
  const item = await Item.findById(req.validatedParams.id).populate('reportedBy');
  if (!item) throw new ApiError(404, 'Item not found');
  if (item.itemStatus === ITEM_STATUSES.RETURNED) throw new ApiError(409, 'Returned items cannot be reopened or re-moderated');
  const previousState = { itemStatus: item.itemStatus };
  item.itemStatus = req.validatedBody.itemStatus;
  await item.save();
  await recordAudit({ performedBy: req.user._id, action: 'ITEM_MODERATED', entityType: 'Item', entityId: item._id, previousState, newState: { itemStatus: item.itemStatus, reason: req.validatedBody.reason } });
  await createNotification({ recipient: item.reportedBy._id || item.reportedBy, title: 'Administrative update', message: `The status of “${item.title}” was updated to ${item.itemStatus}.`, type: 'ADMIN_UPDATE', relatedItem: item._id });
  return sendSuccess(res, 200, 'Item moderation status updated', { item: serializeItem(item) });
}

export async function reviewQueue(_req, res) {
  const claims = await listClaimsForReview();
  return sendSuccess(res, 200, 'Claim review queue fetched successfully', { claims });
}

export async function custody(_req, res) {
  const items = await Item.find({ custodyStatus: { $in: ['WITH_FINDER', 'WITH_OFFICE'] }, itemStatus: ITEM_STATUSES.OPEN }).populate('location').populate('reportedBy', 'name email enrollmentNumber').sort({ updatedAt: -1 });
  return sendSuccess(res, 200, 'Custody records fetched successfully', { items: items.map((item) => serializeItem(item)) });
}

export async function unclaimed(_req, res) {
  const cutoff = new Date(Date.now() - config.unclaimedDays * 24 * 60 * 60 * 1000);
  const items = await Item.find({ type: ITEM_TYPES.FOUND, itemStatus: ITEM_STATUSES.OPEN, eventDate: { $lte: cutoff } }).populate('location').populate('reportedBy', 'name email enrollmentNumber').sort({ eventDate: 1 });
  const claims = await Claim.find({ item: { $in: items.map((item) => item._id) }, status: CLAIM_STATUSES.APPROVED }).select('item').lean();
  const approved = new Set(claims.map((claim) => claim.item.toString()));
  return sendSuccess(res, 200, 'Unclaimed item monitoring results fetched', { thresholdDays: config.unclaimedDays, items: items.filter((item) => !approved.has(item._id.toString())).map((item) => serializeItem(item)) });
}

export async function analytics(_req, res) {
  const [itemsByType, itemsByStatus, claimsByStatus, handoversByMethod] = await Promise.all([
    Item.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }]),
    Item.aggregate([{ $group: { _id: '$itemStatus', count: { $sum: 1 } } }]),
    Claim.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Handover.aggregate([{ $match: { status: HANDOVER_STATUSES.COMPLETED } }, { $group: { _id: '$method', count: { $sum: 1 } } }]),
  ]);
  return sendSuccess(res, 200, 'Recovery analytics fetched successfully', { itemsByType, itemsByStatus, claimsByStatus, completedHandoversByMethod: handoversByMethod });
}

export async function auditLogs(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const [logs, total] = await Promise.all([
    AuditLog.find().populate('performedBy', 'name email role').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    AuditLog.countDocuments(),
  ]);
  return sendSuccess(res, 200, 'Audit logs fetched successfully', { logs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}
