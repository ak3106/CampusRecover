import { z } from 'zod';
import { CUSTODY_STATUSES, ITEM_STATUSES } from '../constants.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier');
const eventDate = z.coerce.date().refine((date) => !Number.isNaN(date.getTime()), 'Invalid event date');
const privateDetails = z.preprocess((value) => {
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch { return value; }
  }
  return value;
}, z.record(z.string(), z.unknown())).optional();
const booleanField = z.preprocess((value) => {
  if (typeof value === 'string') return ['true', '1', 'yes', 'on'].includes(value.toLowerCase());
  return value;
}, z.boolean());

export const createItemSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(3000),
  category: z.string().trim().min(2).max(80),
  location: objectId,
  additionalLocationDetails: z.string().trim().max(500).optional(),
  eventDate,
  privateDetails,
  custodyStatus: z.enum(Object.values(CUSTODY_STATUSES)).optional(),
  isSensitive: booleanField.optional(),
  estimatedValue: z.coerce.number().min(0).optional(),
}).strict();

export const updateItemSchema = createItemSchema.partial().extend({
  removeImagePublicIds: z.array(z.string().min(1)).max(10).optional(),
}).strict();

export const itemQuerySchema = z.object({
  keyword: z.string().trim().max(100).optional(),
  category: z.string().trim().max(80).optional(),
  location: objectId.optional(),
  dateFrom: eventDate.optional(),
  dateTo: eventDate.optional(),
  type: z.enum(['LOST', 'FOUND']).optional(),
  itemStatus: z.enum(Object.values(ITEM_STATUSES)).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(['createdAt', 'eventDate', 'title']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
}).strict();

export const itemIdSchema = z.object({ id: objectId }).strict();
