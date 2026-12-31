import 'dotenv/config';

const asBoolean = (value, fallback = false) => {
  if (value === undefined) return fallback;
  return ['true', '1', 'yes', 'on'].includes(String(value).toLowerCase());
};

const asCsv = (value, fallback = []) => {
  if (!value) return fallback;
  return String(value).split(',').map((entry) => entry.trim()).filter(Boolean);
};

const asJson = (value, fallback) => {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const enrollmentPattern = process.env.ENROLLMENT_REGEX || '^RU\\d{10,12}$';

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campusrecover',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  jwtCookieMaxAgeMs: Number(process.env.JWT_COOKIE_MAX_AGE_MS || 24 * 60 * 60 * 1000),
  jwtCookieName: process.env.JWT_COOKIE_NAME || 'campusrecover_token',
  cookieSecure: asBoolean(process.env.COOKIE_SECURE, false),
  cookieSameSite: process.env.COOKIE_SAME_SITE || 'lax',
  cookieDomain: process.env.COOKIE_DOMAIN || undefined,
  allowedOrigins: asCsv(process.env.ALLOWED_ORIGINS, ['http://localhost:5173']),
  trustProxy: asBoolean(process.env.TRUST_PROXY, false),
  enrollmentRegex: new RegExp(enrollmentPattern, 'i'),
  staffEmailDomains: asCsv(process.env.STAFF_EMAIL_DOMAINS),
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 12),
  maxImageSizeBytes: Number(process.env.MAX_IMAGE_SIZE_BYTES || 5 * 1024 * 1024),
  maxImageCount: Number(process.env.MAX_IMAGE_COUNT || 5),
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  cloudinaryFolder: process.env.CLOUDINARY_FOLDER || 'campusrecover',
  cloudinaryConfigured: Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  ),
  matchingWindowDays: Number(process.env.MATCHING_WINDOW_DAYS || 7),
  highValueThreshold: Number(process.env.HIGH_VALUE_THRESHOLD || 5000),
  unclaimedDays: Number(process.env.UNCLAIMED_DAYS || 30),
  nearbyLocationGroups: asJson(process.env.NEARBY_LOCATION_GROUPS, []),
  authRateLimitWindowMs: Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
  authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX || 20),
};

export function assertRuntimeConfig() {
  if (!config.jwtSecret) {
    throw new Error('JWT_SECRET is required to start CampusRecover');
  }
}
