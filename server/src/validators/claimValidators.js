import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier');

export const createClaimSchema = z.object({
  item: objectId,
  answers: z.record(z.string(), z.unknown()).refine((value) => Object.keys(value).length > 0, 'Ownership verification information is required'),
}).strict();

export const reviewClaimSchema = z.object({
  status: z.enum(['UNDER_REVIEW', 'APPROVED', 'REJECTED']),
  reviewNotes: z.string().trim().min(2).max(2000).optional(),
}).strict();

export const disputeClaimSchema = z.object({
  disputeNotes: z.string().trim().min(5).max(2000),
}).strict();

export const claimIdSchema = z.object({ id: objectId }).strict();
