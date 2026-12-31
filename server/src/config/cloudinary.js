import { v2 as cloudinary } from 'cloudinary';
import { config } from './env.js';

if (config.cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: config.cloudinaryCloudName,
    api_key: config.cloudinaryApiKey,
    api_secret: config.cloudinaryApiSecret,
    secure: true,
  });
}

export function isCloudinaryConfigured() {
  return config.cloudinaryConfigured;
}

export function uploadBuffer(buffer, options = {}) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      resolve(result);
    });
    stream.end(buffer);
  });
}

export async function deleteImage(publicId) {
  if (!config.cloudinaryConfigured || !publicId) return null;
  return cloudinary.uploader.destroy(publicId);
}
