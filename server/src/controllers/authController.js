import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { config } from '../config/env.js';
import { ROLES } from '../constants.js';
import { serializeUser } from '../utils/serialize.js';

function issueToken(user) {
  if (!config.jwtSecret) throw new ApiError(500, 'Authentication is not configured');
  return jwt.sign({ sub: user._id.toString(), role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

function setAuthCookie(res, token) {
  res.cookie(config.jwtCookieName, token, {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    domain: config.cookieDomain,
    maxAge: config.jwtCookieMaxAgeMs,
  });
}

function clearAuthCookie(res) {
  res.clearCookie(config.jwtCookieName, { httpOnly: true, secure: config.cookieSecure, sameSite: config.cookieSameSite, domain: config.cookieDomain });
}

function checkStaffDomain(email) {
  if (!config.staffEmailDomains.length) return true;
  const domain = email.split('@')[1]?.toLowerCase();
  return config.staffEmailDomains.some((allowed) => domain === allowed.replace(/^@/, '').toLowerCase());
}

export async function registerStudent(req, res) {
  const data = req.validatedBody;
  const password = await bcrypt.hash(data.password, config.bcryptRounds);
  const user = await User.create({ ...data, password, role: ROLES.STUDENT, isVerified: false, isActive: true });
  setAuthCookie(res, issueToken(user));
  return sendSuccess(res, 201, 'Student registered successfully', { user: serializeUser(user) });
}

async function loginUser(res, user, password) {
  const matches = await bcrypt.compare(password, user.password);
  if (!matches || !user.isActive) throw new ApiError(401, 'Invalid credentials');
  setAuthCookie(res, issueToken(user));
  return sendSuccess(res, 200, 'Login successful', { user: serializeUser(user) });
}

export async function loginStudent(req, res) {
  const { enrollmentNumber, password } = req.validatedBody;
  const user = await User.findOne({ enrollmentNumber, role: ROLES.STUDENT }).select('+password');
  if (!user) throw new ApiError(401, 'Invalid credentials');
  return loginUser(res, user, password);
}

export async function loginStaff(req, res) {
  const { email, password } = req.validatedBody;
  if (!checkStaffDomain(email)) throw new ApiError(401, 'Invalid credentials');
  const user = await User.findOne({ email, role: { $in: [ROLES.STAFF, ROLES.ADMIN] } }).select('+password');
  if (!user) throw new ApiError(401, 'Invalid credentials');
  return loginUser(res, user, password);
}

export function getCurrentUser(req, res) {
  return sendSuccess(res, 200, 'Current user fetched successfully', { user: serializeUser(req.user) });
}

export function logout(_req, res) {
  clearAuthCookie(res);
  return sendSuccess(res, 200, 'Logged out successfully');
}
