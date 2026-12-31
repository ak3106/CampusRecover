import multer from 'multer';
import { config } from '../config/env.js';

const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

const uploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxImageSizeBytes, files: config.maxImageCount },
  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      return callback(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'Only JPEG, PNG, WEBP and GIF images are allowed'));
    }
    return callback(null, true);
  },
});

export const uploadItemImages = uploader.array('images', config.maxImageCount);
