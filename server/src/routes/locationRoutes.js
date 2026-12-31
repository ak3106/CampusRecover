import express from 'express';
import authenticate from '../middleware/authMiddleware.js';
import authorize from '../middleware/roleMiddleware.js';
import validate from '../middleware/validate.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createLocationSchema, locationIdSchema, updateLocationSchema } from '../validators/locationValidators.js';
import { create, deactivate, list, update } from '../controllers/locationController.js';

const router = express.Router();
router.use(authenticate);
router.get('/', asyncHandler(list));
router.post('/', authorize('ADMIN'), validate(createLocationSchema), asyncHandler(create));
router.patch('/:id', authorize('ADMIN'), validate(updateLocationSchema), validate(locationIdSchema, 'params'), asyncHandler(update));
router.delete('/:id', authorize('ADMIN'), validate(locationIdSchema, 'params'), asyncHandler(deactivate));

export default router;
