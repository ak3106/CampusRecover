import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier');

export const createHandoverSchema = z.object({
  claim: objectId,
  method: z.enum(['DIRECT', 'OFFICE']),
}).strict();

export const handoverIdSchema = z.object({ id: objectId }).strict();
