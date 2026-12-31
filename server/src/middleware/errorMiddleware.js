import mongoose from 'mongoose';
import multer from 'multer';
import { ZodError } from 'zod';
import ApiError from '../utils/ApiError.js';
import { sendError } from '../utils/ApiResponse.js';
import { config } from '../config/env.js';

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(error, _req, res, _next) {
  let statusCode = error.statusCode || 500;
  let message = error.message || 'Internal server error';
  let errors = error.errors || [];

  if (error instanceof ZodError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = error.issues;
  } else if (error instanceof multer.MulterError) {
    statusCode = 400;
    message = error.code === 'LIMIT_FILE_SIZE' ? 'Image exceeds the configured file-size limit' : error.message;
  } else if (error instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Database validation failed';
    errors = Object.values(error.errors).map((entry) => ({ field: entry.path, message: entry.message }));
  } else if (error?.code === 11000) {
    statusCode = 409;
    message = 'A record with one of these unique fields already exists';
    errors = Object.keys(error.keyPattern || error.keyValue || {}).map((field) => ({ field, message: `${field} already exists` }));
  } else if (error instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = 'Invalid identifier';
  }

  if (statusCode >= 500 && config.nodeEnv === 'production') {
    message = 'Internal server error';
    errors = [];
  }

  if (statusCode >= 500 && config.nodeEnv !== 'production') {
    errors = [{ detail: error.stack }];
  }
  return sendError(res, statusCode, message, errors);
}
