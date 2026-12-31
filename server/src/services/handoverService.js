import Handover from '../models/Handover.js';
import Claim from '../models/Claim.js';
import Item from '../models/Item.js';
import ApiError from '../utils/ApiError.js';
import { runInTransaction } from '../config/db.js';
import { CLAIM_STATUSES, CUSTODY_STATUSES, HANDOVER_METHODS, HANDOVER_STATUSES, ITEM_STATUSES, ROLES } from '../constants.js';
import { createNotification } from './notificationService.js';
import { recordAudit } from './auditService.js';
import generateReference from '../utils/generateReference.js';

const sameId = (a, b) => a?.toString() === b?.toString();

async function getApprovedClaim(claimId) {
  const claim = await Claim.findById(claimId).populate({ path: 'item', populate: { path: 'reportedBy' } }).populate('claimant');
  if (!claim || claim.status !== CLAIM_STATUSES.APPROVED) throw new ApiError(400, 'A handover requires an approved claim');
  if (claim.item.itemStatus !== ITEM_STATUSES.OPEN) throw new ApiError(409, 'This item is not eligible for handover');
  return claim;
}

export async function createHandover({ claimId, method, user }) {
  const claim = await getApprovedClaim(claimId);
  const finderId = claim.item.reportedBy?._id || claim.item.reportedBy;
  if (method === HANDOVER_METHODS.DIRECT && !sameId(finderId, user._id) && user.role !== ROLES.ADMIN) {
    throw new ApiError(403, 'Only the finder or an administrator can create a direct handover');
  }
  if (method === HANDOVER_METHODS.OFFICE && user.role !== ROLES.ADMIN) {
    throw new ApiError(403, 'Only an administrator can create an office handover');
  }
  const existing = await Handover.findOne({ claim: claim._id, status: { $in: [HANDOVER_STATUSES.PENDING, HANDOVER_STATUSES.COMPLETED] } });
  if (existing) throw new ApiError(409, 'A handover already exists for this approved claim');

  return runInTransaction(async (session) => {
    const handoverData = {
      item: claim.item._id,
      claim: claim._id,
      method,
      releasedBy: user._id,
      receivedBy: claim.claimant._id || claim.claimant,
      handoverReference: generateReference('HAND'),
      status: HANDOVER_STATUSES.PENDING,
    };
    const [handover] = await Handover.create([handoverData], session ? { session } : undefined);
    const custodyStatus = method === HANDOVER_METHODS.OFFICE ? CUSTODY_STATUSES.WITH_OFFICE : CUSTODY_STATUSES.WITH_FINDER;
    const itemUpdate = Item.findByIdAndUpdate(claim.item._id, { $set: { custodyStatus } }, { returnDocument: 'after', runValidators: true });
    if (session) itemUpdate.session(session);
    await itemUpdate;
    await recordAudit({ performedBy: user._id, action: 'HANDOVER_CREATED', entityType: 'Handover', entityId: handover._id, newState: { method, status: handover.status }, session });
    await createNotification({ recipient: claim.claimant._id || claim.claimant, title: 'Handover pending', message: `Handover ${handover.handoverReference} is pending for “${claim.item.title}”.`, type: 'HANDOVER_PENDING', relatedItem: claim.item._id, session });
    return handover;
  });
}

export async function getHandoverForUser(handoverId, user) {
  const handover = await Handover.findById(handoverId).populate({ path: 'item', populate: { path: 'reportedBy' } }).populate({ path: 'claim', populate: { path: 'claimant' } }).populate('releasedBy receivedBy verifiedBy');
  if (!handover) throw new ApiError(404, 'Handover not found');
  const finderId = handover.item.reportedBy?._id || handover.item.reportedBy;
  const claimantId = handover.claim.claimant?._id || handover.claim.claimant;
  if (user.role !== ROLES.ADMIN && !sameId(user._id, finderId) && !sameId(user._id, claimantId)) throw new ApiError(403, 'You are not authorized to view this handover');
  return handover;
}

export async function completeHandover(handoverId, user) {
  return runInTransaction(async (session) => {
    let query = Handover.findById(handoverId).populate({ path: 'item', populate: { path: 'reportedBy' } }).populate({ path: 'claim', populate: { path: 'claimant' } });
    if (session) query = query.session(session);
    const handover = await query;
    if (!handover) throw new ApiError(404, 'Handover not found');
    if (handover.status !== HANDOVER_STATUSES.PENDING) throw new ApiError(409, 'A completed handover cannot be repeated');
    const finderId = handover.item.reportedBy?._id || handover.item.reportedBy;
    if (handover.method === HANDOVER_METHODS.OFFICE && user.role !== ROLES.ADMIN) throw new ApiError(403, 'Only an administrator can complete an office handover');
    if (handover.method === HANDOVER_METHODS.DIRECT && user.role !== ROLES.ADMIN && !sameId(user._id, finderId)) throw new ApiError(403, 'Only the finder can complete a direct handover');
    if (handover.item.itemStatus !== ITEM_STATUSES.OPEN) throw new ApiError(409, 'The item is no longer eligible for handover');

    const completedAt = new Date();
    let handoverUpdate = Handover.findByIdAndUpdate(handover._id, { $set: { status: HANDOVER_STATUSES.COMPLETED, completedAt, verifiedBy: user._id } }, { returnDocument: 'after', runValidators: true });
    if (session) handoverUpdate = handoverUpdate.session(session);
    const completed = await handoverUpdate;
    let itemUpdate = Item.findByIdAndUpdate(handover.item._id, { $set: { itemStatus: ITEM_STATUSES.RETURNED, custodyStatus: CUSTODY_STATUSES.NOT_APPLICABLE } }, { returnDocument: 'after', runValidators: true });
    if (session) itemUpdate = itemUpdate.session(session);
    await itemUpdate;
    await recordAudit({ performedBy: user._id, action: 'HANDOVER_COMPLETED', entityType: 'Handover', entityId: handover._id, previousState: { status: handover.status }, newState: { status: HANDOVER_STATUSES.COMPLETED, itemStatus: ITEM_STATUSES.RETURNED }, session });
    await createNotification({ recipient: handover.claim.claimant?._id || handover.claim.claimant, title: 'Item returned', message: `Handover ${handover.handoverReference} is complete.`, type: 'ITEM_RETURNED', relatedItem: handover.item._id, session });
    return completed;
  });
}
