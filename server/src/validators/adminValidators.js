import { z } from 'zod';
import { ITEM_STATUSES } from '../constants.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier');

export const moderateItemSchema = z.object({
  itemStatus: z.enum([ITEM_STATUSES.OPEN, ITEM_STATUSES.CLOSED, ITEM_STATUSES.FLAGGED]),
  reason: z.string().trim().min(2).max(500).optional(),
}).strict();

export const userIdSchema = z.object({ id: objectId }).strict();
export const userStatusSchema = z.object({ isActive: z.preprocess((value) => {
  if (typeof value === 'string') return ['true', '1', 'yes', 'on'].includes(value.toLowerCase());
  return value;
}, z.boolean()) }).strict();
