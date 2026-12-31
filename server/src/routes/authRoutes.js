import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { config } from '../config/env.js';
import asyncHandler from '../utils/asyncHandler.js';
import validate from '../middleware/validate.js';
import authenticate from '../middleware/authMiddleware.js';
import { studentRegistrationSchema, studentLoginSchema, staffLoginSchema } from '../validators/authValidators.js';
import { getCurrentUser, loginStaff, loginStudent, logout, registerStudent } from '../controllers/authController.js';

const router = express.Router();
const authLimiter = rateLimit({ windowMs: config.authRateLimitWindowMs, limit: config.authRateLimitMax, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, message: 'Too many authentication attempts', errors: [] } });

router.post('/register/student', authLimiter, validate(studentRegistrationSchema), asyncHandler(registerStudent));
router.post('/login/student', authLimiter, validate(studentLoginSchema), asyncHandler(loginStudent));
router.post('/login/staff', authLimiter, validate(staffLoginSchema), asyncHandler(loginStaff));
router.post('/logout', asyncHandler(logout));
router.get('/me', authenticate, asyncHandler(getCurrentUser));

export default router;
