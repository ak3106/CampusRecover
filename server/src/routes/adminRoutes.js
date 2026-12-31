import express from 'express';
import authenticate from '../middleware/authMiddleware.js';
import authorize from '../middleware/roleMiddleware.js';
import validate from '../middleware/validate.js';
import asyncHandler from '../utils/asyncHandler.js';
import { provisionUserSchema } from '../validators/authValidators.js';
import { moderateItemSchema, userIdSchema, userStatusSchema } from '../validators/adminValidators.js';
import { auditLogs, analytics, custody, dashboard, listItems, listUsers, moderateItem, provisionUser, reviewQueue, setUserStatus, unclaimed } from '../controllers/adminController.js';
import { review } from '../controllers/claimController.js';
import { claimIdSchema, reviewClaimSchema } from '../validators/claimValidators.js';

const router = express.Router();
router.use(authenticate, authorize('ADMIN'));
router.get('/dashboard', asyncHandler(dashboard));
router.post('/users/provision', validate(provisionUserSchema), asyncHandler(provisionUser));
router.get('/users', asyncHandler(listUsers));
router.patch('/users/:id/status', validate(userStatusSchema), validate(userIdSchema, 'params'), asyncHandler(setUserStatus));
router.get('/items', asyncHandler(listItems));
router.patch('/items/:id/moderate', validate(moderateItemSchema), validate(userIdSchema, 'params'), asyncHandler(moderateItem));
router.get('/claims', asyncHandler(reviewQueue));
router.patch('/claims/:id/review', validate(reviewClaimSchema), validate(claimIdSchema, 'params'), asyncHandler(review));
router.get('/custody', asyncHandler(custody));
router.get('/unclaimed', asyncHandler(unclaimed));
router.get('/analytics/recovery', asyncHandler(analytics));
router.get('/audit-logs', asyncHandler(auditLogs));

export default router;
