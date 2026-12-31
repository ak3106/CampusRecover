import express from 'express';
import authenticate from '../middleware/authMiddleware.js';
import asyncHandler from '../utils/asyncHandler.js';
import { list, markAllRead, markRead } from '../controllers/notificationController.js';

const router = express.Router();
router.use(authenticate);
router.get('/', asyncHandler(list));
router.patch('/read-all', asyncHandler(markAllRead));
router.patch('/:id/read', asyncHandler(markRead));

export default router;
