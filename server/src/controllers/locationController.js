import Location from '../models/Location.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { recordAudit } from '../services/auditService.js';
import { serializeLocation } from '../utils/serialize.js';

export async function list(req, res) {
  const filter = req.user?.role === 'ADMIN' && req.query.includeInactive === 'true' ? {} : { isActive: true };
  const locations = await Location.find(filter).populate('nearbyLocations').sort({ name: 1 });
  return sendSuccess(res, 200, 'Locations fetched successfully', { locations: locations.map(serializeLocation) });
}

export async function create(req, res) {
  const location = await Location.create(req.validatedBody);
  await recordAudit({ performedBy: req.user._id, action: 'LOCATION_CREATED', entityType: 'Location', entityId: location._id, newState: { name: location.name } });
  return sendSuccess(res, 201, 'Location created successfully', { location: serializeLocation(location) });
}

export async function update(req, res) {
  const location = await Location.findById(req.validatedParams.id);
  if (!location) throw new ApiError(404, 'Location not found');
  const previousState = { name: location.name, isActive: location.isActive, nearbyLocations: location.nearbyLocations };
  Object.assign(location, req.validatedBody);
  await location.save();
  await recordAudit({ performedBy: req.user._id, action: 'LOCATION_UPDATED', entityType: 'Location', entityId: location._id, previousState, newState: { name: location.name, isActive: location.isActive, nearbyLocations: location.nearbyLocations } });
  return sendSuccess(res, 200, 'Location updated successfully', { location: serializeLocation(location) });
}

export async function deactivate(req, res) {
  const location = await Location.findById(req.validatedParams.id);
  if (!location) throw new ApiError(404, 'Location not found');
  location.isActive = false;
  await location.save();
  await recordAudit({ performedBy: req.user._id, action: 'LOCATION_DEACTIVATED', entityType: 'Location', entityId: location._id, newState: { isActive: false } });
  return sendSuccess(res, 200, 'Location deactivated successfully', { location: serializeLocation(location) });
}
