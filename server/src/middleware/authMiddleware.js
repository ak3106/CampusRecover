import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { config } from '../config/env.js';

function readToken(req) {
  const cookieToken = req.cookies?.[config.jwtCookieName];
  if (cookieToken) return cookieToken;
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return null;
}

export async function authenticate(req, _res, next) {
  try {
    const token = readToken(req);
    if (!token || !config.jwtSecret) throw new ApiError(401, 'Authentication required');
    const payload = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) throw new ApiError(401, 'Authentication required');
    req.user = user;
    req.auth = payload;
    return next();
  } catch (error) {
    if (error instanceof ApiError) return next(error);
    return next(new ApiError(401, 'Invalid or expired authentication token'));
  }
}

export default authenticate;
