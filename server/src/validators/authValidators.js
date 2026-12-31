import { z } from 'zod';
import { ROLES } from '../constants.js';
import { config } from '../config/env.js';

const password = z.string().min(8).max(128);
const semester = z.coerce.number().int().min(1).max(20).optional();

export const studentRegistrationSchema = z.object({
  name: z.string().trim().min(2).max(120),
  enrollmentNumber: z.string().trim().toUpperCase().regex(config.enrollmentRegex, 'Invalid university enrollment number'),
  password,
  department: z.string().trim().min(2).max(120),
  course: z.string().trim().min(2).max(120),
  semester,
}).strict();

export const studentLoginSchema = z.object({
  enrollmentNumber: z.string().trim().toUpperCase().min(1),
  password,
}).strict();

export const staffLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password,
}).strict();

export const provisionUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().optional(),
  enrollmentNumber: z.string().trim().toUpperCase().regex(config.enrollmentRegex).optional(),
  password,
  role: z.enum([ROLES.STAFF, ROLES.ADMIN]),
  department: z.string().trim().max(120).optional(),
  course: z.string().trim().max(120).optional(),
  semester,
  isVerified: z.boolean().optional(),
}).strict().superRefine((value, context) => {
  if (value.role === ROLES.STAFF && !value.email) context.addIssue({ code: 'custom', path: ['email'], message: 'Staff email is required' });
  if (value.role === ROLES.ADMIN && !value.email) context.addIssue({ code: 'custom', path: ['email'], message: 'Administrator email is required' });
});
