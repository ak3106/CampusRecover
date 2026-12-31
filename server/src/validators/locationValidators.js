import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier');

export const createLocationSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional(),
  buildingOrZone: z.string().trim().min(2).max(120),
  nearbyLocations: z.array(objectId).max(50).default([]),
}).strict();

export const updateLocationSchema = createLocationSchema.partial().extend({ isActive: z.boolean().optional() }).strict();
export const locationIdSchema = z.object({ id: objectId }).strict();
