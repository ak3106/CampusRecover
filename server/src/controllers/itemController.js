import { deleteImage, isCloudinaryConfigured, uploadBuffer } from '../config/cloudinary.js';
import Item from '../models/Item.js';
import Location from '../models/Location.js';
import Handover from '../models/Handover.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { config } from '../config/env.js';
import { ITEM_STATUSES, ITEM_TYPES, ROLES, CUSTODY_STATUSES } from '../constants.js';
import { serializeItem } from '../utils/serialize.js';
import { recordAudit } from '../services/auditService.js';
import { findMatchesForItem, triggerMatchingForItem } from '../services/matchingService.js';

const sameId = (a, b) => a?.toString() === b?.toString();
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function uploadImages(files = []) {
  if (!files.length) return [];
  if (!isCloudinaryConfigured()) throw new ApiError(503, 'Image uploads are not configured on this server');
  const uploaded = [];
  try {
    for (const file of files) {
      const result = await uploadBuffer(file.buffer, { folder: config.cloudinaryFolder, resource_type: 'image' });
      uploaded.push({ url: result.secure_url, publicId: result.public_id });
    }
    return uploaded;
  } catch (error) {
    await Promise.all(uploaded.map((image) => deleteImage(image.publicId).catch(() => null)));
    throw new ApiError(502, 'Image upload failed');
  }
}

function itemQueryFromRequest(query, user) {
  const filter = user.role === ROLES.ADMIN ? {} : { itemStatus: { $ne: ITEM_STATUSES.FLAGGED } };
  if (query.keyword) {
    const keyword = new RegExp(escapeRegex(query.keyword), 'i');
    filter.$or = [{ title: keyword }, { description: keyword }, { additionalLocationDetails: keyword }];
  }
  if (query.category) filter.category = query.category.toLowerCase();
  if (query.location) filter.location = query.location;
  if (query.type) filter.type = query.type;
  if (query.itemStatus) filter.itemStatus = query.itemStatus;
  if (query.dateFrom || query.dateTo) {
    filter.eventDate = {};
    if (query.dateFrom) filter.eventDate.$gte = query.dateFrom;
    if (query.dateTo) filter.eventDate.$lte = query.dateTo;
  }
  return filter;
}

export async function createItem(req, res) {
  const data = req.validatedBody;
  const type = req.params.type;
  const location = await Location.findOne({ _id: data.location, isActive: true });
  if (!location) throw new ApiError(400, 'Select an active official campus location');
  if (type === ITEM_TYPES.LOST && data.custodyStatus && data.custodyStatus !== CUSTODY_STATUSES.NOT_APPLICABLE) throw new ApiError(400, 'Lost reports cannot have physical custody');
  if (type === ITEM_TYPES.FOUND && data.custodyStatus === CUSTODY_STATUSES.WITH_OFFICE && req.user.role !== ROLES.ADMIN) throw new ApiError(403, 'Only administrators can record office custody');
  const images = await uploadImages(req.files);
  const item = await Item.create({
    title: data.title,
    description: data.description,
    type,
    category: data.category,
    images,
    location: location._id,
    additionalLocationDetails: data.additionalLocationDetails,
    eventDate: data.eventDate,
    reportedBy: req.user._id,
    privateDetails: data.privateDetails,
    custodyStatus: type === ITEM_TYPES.LOST ? CUSTODY_STATUSES.NOT_APPLICABLE : (data.custodyStatus || CUSTODY_STATUSES.WITH_FINDER),
    itemStatus: ITEM_STATUSES.OPEN,
    isSensitive: req.user.role === ROLES.ADMIN ? Boolean(data.isSensitive) : false,
    estimatedValue: data.estimatedValue,
  });
  await item.populate(['location', 'reportedBy']);
  await recordAudit({ performedBy: req.user._id, action: 'ITEM_CREATED', entityType: 'Item', entityId: item._id, newState: { type, itemStatus: item.itemStatus } });
  await triggerMatchingForItem(item);
  return sendSuccess(res, 201, `${type === ITEM_TYPES.LOST ? 'Lost' : 'Found'} report created successfully`, { item: serializeItem(item, { includePrivate: true }) });
}

export async function getItems(req, res) {
  const query = req.validatedQuery;
  const filter = itemQueryFromRequest(query, req.user);
  const skip = (query.page - 1) * query.limit;
  const sort = { [query.sortBy]: query.sortOrder === 'asc' ? 1 : -1 };
  const [items, total] = await Promise.all([
    Item.find(filter).populate('location').populate('reportedBy', 'name enrollmentNumber email role').sort(sort).skip(skip).limit(query.limit),
    Item.countDocuments(filter),
  ]);
  return sendSuccess(res, 200, 'Items fetched successfully', { items: items.map((item) => serializeItem(item)), pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) } });
}

export async function getItem(req, res) {
  const item = await Item.findById(req.validatedParams.id).select('+privateDetails +estimatedValue').populate('location').populate('reportedBy', 'name enrollmentNumber email role');
  if (!item) throw new ApiError(404, 'Item not found');
  const includePrivate = req.user.role === ROLES.ADMIN || sameId(req.user._id, item.reportedBy?._id || item.reportedBy);
  return sendSuccess(res, 200, 'Item fetched successfully', { item: serializeItem(item, { includePrivate }) });
}

export async function updateItem(req, res) {
  const data = req.validatedBody;
  const item = await Item.findById(req.validatedParams.id).select('+privateDetails +estimatedValue');
  if (!item) throw new ApiError(404, 'Item not found');
  const isOwner = sameId(item.reportedBy, req.user._id);
  if (!isOwner && req.user.role !== ROLES.ADMIN) throw new ApiError(403, 'Only the reporter or an administrator can modify this report');
  if (isOwner && req.user.role !== ROLES.ADMIN && item.itemStatus !== ITEM_STATUSES.OPEN) throw new ApiError(409, 'Only open reports can be edited');
  if (data.location) {
    const location = await Location.findOne({ _id: data.location, isActive: true });
    if (!location) throw new ApiError(400, 'Select an active official campus location');
  }
  const previousState = { title: item.title, category: item.category, location: item.location, eventDate: item.eventDate, itemStatus: item.itemStatus };
  const uploaded = await uploadImages(req.files);
  const updates = {};
  for (const field of ['title', 'description', 'category', 'location', 'additionalLocationDetails', 'eventDate', 'privateDetails', 'estimatedValue']) {
    if (data[field] !== undefined) updates[field] = data[field];
  }
  if (req.user.role === ROLES.ADMIN && data.isSensitive !== undefined) updates.isSensitive = data.isSensitive;
  const removals = new Set(data.removeImagePublicIds || []);
  if (removals.size) {
    const associated = item.images.filter((image) => removals.has(image.publicId));
    await Promise.all(associated.map((image) => deleteImage(image.publicId).catch(() => null)));
    updates.images = item.images.filter((image) => !removals.has(image.publicId));
  }
  if (uploaded.length) updates.images = [...(updates.images || item.images), ...uploaded];
  const updated = await Item.findByIdAndUpdate(item._id, { $set: updates }, { returnDocument: 'after', runValidators: true }).populate('location').populate('reportedBy');
  await recordAudit({ performedBy: req.user._id, action: 'ITEM_UPDATED', entityType: 'Item', entityId: item._id, previousState, newState: { title: updated.title, category: updated.category, location: updated.location?._id || updated.location, eventDate: updated.eventDate } });
  await triggerMatchingForItem(updated);
  return sendSuccess(res, 200, 'Item updated successfully', { item: serializeItem(updated, { includePrivate: isOwner || req.user.role === ROLES.ADMIN }) });
}

export async function closeItem(req, res) {
  const item = await Item.findById(req.validatedParams.id);
  if (!item) throw new ApiError(404, 'Item not found');
  if (!sameId(item.reportedBy, req.user._id) && req.user.role !== ROLES.ADMIN) throw new ApiError(403, 'Only the reporter or an administrator can close this report');
  if (item.itemStatus !== ITEM_STATUSES.OPEN) throw new ApiError(409, 'Only open reports can be closed');
  const pendingHandover = await Handover.exists({ item: item._id, status: 'PENDING' });
  if (pendingHandover) throw new ApiError(409, 'This report has a pending handover and cannot be closed');
  const updated = await Item.findByIdAndUpdate(item._id, { $set: { itemStatus: ITEM_STATUSES.CLOSED } }, { returnDocument: 'after' });
  await recordAudit({ performedBy: req.user._id, action: 'ITEM_CLOSED', entityType: 'Item', entityId: item._id, previousState: { itemStatus: item.itemStatus }, newState: { itemStatus: updated.itemStatus } });
  return sendSuccess(res, 200, 'Item report closed successfully', { item: serializeItem(updated) });
}

export async function getMatches(req, res) {
  const item = await Item.findById(req.validatedParams.id).populate('location').populate('reportedBy');
  if (!item) throw new ApiError(404, 'Item not found');
  const matches = await findMatchesForItem(item);
  return sendSuccess(res, 200, 'Potential matches fetched successfully', { matches: matches.map(({ reportedBy, ...match }) => match), disclaimer: 'Potential matches are recommendations only and do not prove ownership.' });
}
