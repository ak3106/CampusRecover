import express from 'express';
import authenticate from '../middleware/authMiddleware.js';
import validate from '../middleware/validate.js';
import asyncHandler from '../utils/asyncHandler.js';
import { uploadItemImages } from '../middleware/uploadMiddleware.js';
import { createItemSchema, itemIdSchema, itemQuerySchema, updateItemSchema } from '../validators/itemValidators.js';
import { closeItem, createItem, getItem, getItems, getMatches, updateItem } from '../controllers/itemController.js';

const router = express.Router();
router.use(authenticate);

function setType(type) {
  return (req, _res, next) => { req.params.type = type; next(); };
}

const createRoute = (type) => [setType(type), uploadItemImages, validate(createItemSchema), asyncHandler(createItem)];
router.post('/lost', ...createRoute('LOST'));
router.post('/found', ...createRoute('FOUND'));
router.get('/', validate(itemQuerySchema, 'query'), asyncHandler(getItems));
router.get('/:id/matches', validate(itemIdSchema, 'params'), asyncHandler(getMatches));
router.get('/:id', validate(itemIdSchema, 'params'), asyncHandler(getItem));
router.patch('/:id', uploadItemImages, validate(updateItemSchema), validate(itemIdSchema, 'params'), asyncHandler(updateItem));
router.patch('/:id/close', validate(itemIdSchema, 'params'), asyncHandler(closeItem));

export default router;
