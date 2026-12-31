import Item from '../models/Item.js';
import Location from '../models/Location.js';
import { config } from '../config/env.js';
import { ITEM_STATUSES, ITEM_TYPES } from '../constants.js';
import { createNotifications } from './notificationService.js';
import { serializeItem } from '../utils/serialize.js';

function idString(value) {
  return (value?._id || value)?.toString?.() || String(value);
}

async function getNearbyLocationIds(locationId) {
  const ids = new Set([idString(locationId)]);
  const [location, reverseRelations] = await Promise.all([
    Location.findById(locationId).select('nearbyLocations').lean(),
    Location.find({ nearbyLocations: locationId }).select('_id').lean(),
  ]);

  for (const related of location?.nearbyLocations || []) ids.add(idString(related));
  for (const related of reverseRelations) ids.add(idString(related._id));

  for (const group of config.nearbyLocationGroups) {
    if (!Array.isArray(group)) continue;
    const groupIds = group.map(idString);
    if (groupIds.includes(idString(locationId))) groupIds.forEach((id) => ids.add(id));
  }
  return ids;
}

function makeWindow(eventDate, type) {
  const date = new Date(eventDate);
  const windowMs = config.matchingWindowDays * 24 * 60 * 60 * 1000;
  if (type === ITEM_TYPES.LOST) return { $gte: date, $lte: new Date(date.getTime() + windowMs) };
  return { $gte: new Date(date.getTime() - windowMs), $lte: date };
}

export async function findMatchesForItem(itemOrId) {
  const item = itemOrId?.title
    ? itemOrId
    : await Item.findById(itemOrId).populate('location').populate('reportedBy');
  if (!item || item.itemStatus !== ITEM_STATUSES.OPEN) return [];

  const locations = await getNearbyLocationIds(item.location?._id || item.location);
  const oppositeType = item.type === ITEM_TYPES.LOST ? ITEM_TYPES.FOUND : ITEM_TYPES.LOST;
  const candidates = await Item.find({
    _id: { $ne: item._id },
    type: oppositeType,
    category: item.category.toLowerCase(),
    itemStatus: ITEM_STATUSES.OPEN,
    eventDate: makeWindow(item.eventDate, item.type),
    location: { $in: [...locations] },
  })
    .populate('location')
    .populate('reportedBy')
    .sort({ eventDate: 1 })
    .limit(100);

  const seen = new Set();
  return candidates.map((candidate) => {
    const candidateId = idString(candidate._id);
    if (seen.has(candidateId)) return null;
    seen.add(candidateId);
    const exactLocation = idString(candidate.location) === idString(item.location);
    const dateDifference = Math.abs(new Date(candidate.eventDate).getTime() - new Date(item.eventDate).getTime());
    return {
      item: serializeItem(candidate),
      category: candidate.category,
      location: candidate.location?.name || candidate.location,
      eventDate: candidate.eventDate,
      matchScore: (exactLocation ? 100 : 50) + Math.max(0, 10 - dateDifference / (24 * 60 * 60 * 1000)),
      matchReasons: [
        'Category matches exactly',
        exactLocation ? 'Location matches exactly' : 'Locations are configured as nearby',
        `Dates are ${Math.round(dateDifference / (24 * 60 * 60 * 1000))} day(s) apart`,
      ],
      _dateDifference: dateDifference,
      _exactLocation: exactLocation,
      _reportedBy: candidate.reportedBy?._id || candidate.reportedBy,
    };
  }).filter(Boolean).sort((a, b) => {
    if (a._exactLocation !== b._exactLocation) return a._exactLocation ? -1 : 1;
    if (a._dateDifference !== b._dateDifference) return a._dateDifference - b._dateDifference;
    return b.matchScore - a.matchScore;
  }).map(({ _dateDifference, _exactLocation, _reportedBy, ...match }) => ({ ...match, reportedBy: _reportedBy }));
}

export async function triggerMatchingForItem(itemOrId) {
  const item = itemOrId?.title ? itemOrId : await Item.findById(itemOrId).populate('reportedBy');
  if (!item) return [];
  const matches = await findMatchesForItem(item);
  for (const match of matches) {
    await createNotifications([item.reportedBy?._id || item.reportedBy, match.reportedBy], {
      title: 'Potential item match found',
      message: `A ${item.type === ITEM_TYPES.LOST ? 'found' : 'lost'} report may match “${item.title}”. This is only a lead and does not prove ownership.`,
      type: 'POTENTIAL_MATCH',
      relatedItem: item._id,
    });
  }
  return matches;
}
