import express from 'express';
import authenticate from '../middleware/authMiddleware.js';
import validate from '../middleware/validate.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createHandoverSchema, handoverIdSchema } from '../validators/handoverValidators.js';
import { complete, create, getOne } from '../controllers/handoverController.js';

const router = express.Router();
router.use(authenticate);
router.post('/', validate(createHandoverSchema), asyncHandler(create));
router.get('/:id', validate(handoverIdSchema, 'params'), asyncHandler(getOne));
router.patch('/:id/complete', validate(handoverIdSchema, 'params'), asyncHandler(complete));

export default router;
