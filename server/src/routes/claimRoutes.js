import express from 'express';
import authenticate from '../middleware/authMiddleware.js';
import validate from '../middleware/validate.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createClaimSchema, claimIdSchema, disputeClaimSchema, reviewClaimSchema } from '../validators/claimValidators.js';
import { dispute, getClaim, getMyClaims, review, submitClaim } from '../controllers/claimController.js';

const router = express.Router();
router.use(authenticate);
router.post('/', validate(createClaimSchema), asyncHandler(submitClaim));
router.get('/my', asyncHandler(getMyClaims));
router.post('/:id/dispute', validate(disputeClaimSchema), validate(claimIdSchema, 'params'), asyncHandler(dispute));
router.get('/:id', validate(claimIdSchema, 'params'), asyncHandler(getClaim));
router.patch('/:id/review', validate(reviewClaimSchema), validate(claimIdSchema, 'params'), asyncHandler(review));

export default router;
