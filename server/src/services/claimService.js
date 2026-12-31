import Claim from '../models/Claim.js';
import Item from '../models/Item.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { config } from '../config/env.js';
import { CLAIM_STATUSES, ITEM_STATUSES, ITEM_TYPES, ROLES } from '../constants.js';
import { runInTransaction } from '../config/db.js';
import { createNotification } from './notificationService.js';
import { recordAudit } from './auditService.js';
import { serializeClaim } from '../utils/serialize.js';

const sameId = (a, b) => a?.toString() === b?.toString();

export async function createClaim({ itemId, claimantId, answers }) {
  const item = await Item.findById(itemId).select('+estimatedValue').populate('reportedBy');
  if (!item) throw new ApiError(404, 'Found item not found');
  if (item.type !== ITEM_TYPES.FOUND) throw new ApiError(400, 'Only found reports can receive ownership claims');
  if (item.itemStatus !== ITEM_STATUSES.OPEN) throw new ApiError(400, 'This item is no longer available for claims');
  if (sameId(item.reportedBy._id || item.reportedBy, claimantId)) throw new ApiError(400, 'You cannot claim your own found report');

  const existing = await Claim.findOne({ item: item._id, claimant: claimantId, status: { $in: [CLAIM_STATUSES.PENDING, CLAIM_STATUSES.UNDER_REVIEW] } });
  if (existing) throw new ApiError(409, 'You already have an active claim for this item');

  const requiresAdminReview = Boolean(item.isSensitive || (item.estimatedValue !== undefined && item.estimatedValue >= config.highValueThreshold));
  const claim = await Claim.create({ item: item._id, claimant: claimantId, answers, requiresAdminReview });
  await createNotification({
    recipient: item.reportedBy._id || item.reportedBy,
    title: 'New ownership claim',
    message: `A new claim was submitted for “${item.title}”.`,
    type: 'NEW_CLAIM',
    relatedItem: item._id,
  });
  await recordAudit({ performedBy: claimantId, action: 'CLAIM_CREATED', entityType: 'Claim', entityId: claim._id, newState: { status: claim.status } });
  return claim;
}

export async function getClaimForUser(claimId, user) {
  const claim = await Claim.findById(claimId)
    .select('+answers +reviewNotes')
    .populate({ path: 'item', populate: [{ path: 'reportedBy' }, { path: 'location' }] })
    .populate('claimant reviewedBy');
  if (!claim) throw new ApiError(404, 'Claim not found');
  const isAdmin = user.role === ROLES.ADMIN;
  const isClaimant = sameId(claim.claimant?._id || claim.claimant, user._id);
  const isFinder = sameId(claim.item?.reportedBy?._id || claim.item?.reportedBy, user._id);
  if (!isAdmin && !isClaimant && !isFinder) throw new ApiError(403, 'You are not authorized to view this claim');
  return serializeClaim(claim, { includePrivate: true });
}

export async function reviewClaim(claimId, reviewer, status, reviewNotes) {
  return runInTransaction(async (session) => {
    let query = Claim.findById(claimId).select('+answers +reviewNotes').populate({ path: 'item', select: '+estimatedValue', populate: { path: 'reportedBy' } });
    if (session) query = query.session(session);
    const claim = await query;
    if (!claim) throw new ApiError(404, 'Claim not found');
    const finderId = claim.item.reportedBy?._id || claim.item.reportedBy;
    const isAdmin = reviewer.role === ROLES.ADMIN;
    const isFinder = sameId(finderId, reviewer._id);
    if (!isAdmin && !isFinder) throw new ApiError(403, 'You are not authorized to review this claim');
    if (claim.isDisputed && !isAdmin) throw new ApiError(403, 'This disputed claim must be reviewed by an administrator');
    const requiresAdminReview = Boolean(claim.requiresAdminReview || claim.item.isSensitive || (claim.item.estimatedValue !== undefined && claim.item.estimatedValue >= config.highValueThreshold));
    if (requiresAdminReview && !isAdmin) throw new ApiError(403, 'This sensitive or high-value claim requires administrator approval');
    if (![CLAIM_STATUSES.PENDING, CLAIM_STATUSES.UNDER_REVIEW].includes(claim.status)) throw new ApiError(409, 'This claim can no longer be reviewed');
    if (status === CLAIM_STATUSES.APPROVED && claim.item.itemStatus !== ITEM_STATUSES.OPEN) throw new ApiError(409, 'The item is no longer eligible for approval');

    if (status === CLAIM_STATUSES.APPROVED) {
      let approvedQuery = Claim.findOne({ item: claim.item._id, status: CLAIM_STATUSES.APPROVED });
      if (session) approvedQuery = approvedQuery.session(session);
      if (await approvedQuery) throw new ApiError(409, 'This item already has an approved claim');
    }

    const previousState = { status: claim.status, reviewedBy: claim.reviewedBy, reviewedAt: claim.reviewedAt };
    const update = { status, reviewedBy: reviewer._id, reviewedAt: new Date() };
    if (reviewNotes !== undefined) update.reviewNotes = reviewNotes;
    let updatedQuery = Claim.findByIdAndUpdate(claim._id, { $set: update }, { returnDocument: 'after', runValidators: true }).select('+answers +reviewNotes').populate('claimant item');
    if (session) updatedQuery = updatedQuery.session(session);
    const updated = await updatedQuery;
    await recordAudit({ performedBy: reviewer._id, action: `CLAIM_${status}`, entityType: 'Claim', entityId: claim._id, previousState, newState: { status }, session });
    if (status === CLAIM_STATUSES.APPROVED || status === CLAIM_STATUSES.REJECTED) {
      await createNotification({
        recipient: claim.claimant._id || claim.claimant,
        title: `Claim ${status.toLowerCase()}`,
        message: `Your ownership claim for “${claim.item.title}” was ${status.toLowerCase()}.`,
        type: status === CLAIM_STATUSES.APPROVED ? 'CLAIM_APPROVED' : 'CLAIM_REJECTED',
        relatedItem: claim.item._id,
        session,
      });
    }
    return updated;
  });
}

export async function listClaimsForUser(userId, role) {
  const filter = role === ROLES.ADMIN ? {} : { claimant: userId };
  return Claim.find(filter)
    .select('-answers -reviewNotes')
    .populate('claimant', 'name email enrollmentNumber')
    .populate({
      path: 'item',
      select: 'title type category itemStatus images location',
      populate: { path: 'location' },
    })
    .sort({ createdAt: -1 });
}

export async function listClaimsForReview() {
  return Claim.find({ status: { $in: [CLAIM_STATUSES.PENDING, CLAIM_STATUSES.UNDER_REVIEW] } })
    .select('-answers -reviewNotes')
    .populate('claimant', 'name email enrollmentNumber')
    .populate('item', 'title category itemStatus reportedBy requiresAdminReview')
    .sort({ createdAt: 1 });
}

export async function disputeClaim(claimId, userId, disputeNotes) {
  const claim = await Claim.findById(claimId).populate({ path: 'item', populate: { path: 'reportedBy' } });
  if (!claim) throw new ApiError(404, 'Claim not found');
  const isClaimant = sameId(claim.claimant, userId);
  const isFinder = sameId(claim.item.reportedBy?._id || claim.item.reportedBy, userId);
  if (!isClaimant && !isFinder) throw new ApiError(403, 'You are not authorized to dispute this claim');
  if ([CLAIM_STATUSES.REJECTED, CLAIM_STATUSES.CANCELLED].includes(claim.status)) throw new ApiError(409, 'This claim cannot be disputed');
  claim.isDisputed = true;
  claim.disputeNotes = disputeNotes;
  claim.disputedBy = userId;
  claim.disputedAt = new Date();
  await claim.save();
  const admins = await User.find({ role: ROLES.ADMIN, isActive: true }).select('_id').lean();
  await Promise.all(admins.map((admin) => createNotification({ recipient: admin._id, title: 'Claim dispute escalated', message: `A claim dispute requires administrator review for “${claim.item.title}”.`, type: 'CLAIM_DISPUTE', relatedItem: claim.item._id })));
  await recordAudit({ performedBy: userId, action: 'CLAIM_DISPUTED', entityType: 'Claim', entityId: claim._id, newState: { isDisputed: true } });
  return claim;
}
