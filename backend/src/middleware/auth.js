import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

const ACCESS_COOKIE = 'sp_access';
const REFRESH_COOKIE = 'sp_refresh';

export function signTokens(user) {
  const payload = { sub: user._id.toString(), role: user.role };
  const accessToken = jwt.sign(payload, env.jwtAccessSecret, { expiresIn: '12h' });
  const refreshToken = jwt.sign(payload, env.jwtRefreshSecret, { expiresIn: '7d' });
  return { accessToken, refreshToken };
}

export function setAuthCookies(res, user) {
  const { accessToken, refreshToken } = signTokens(user);
  const isProd = env.nodeEnv === 'production';
  const baseOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  };

  res.cookie(ACCESS_COOKIE, accessToken, {
    ...baseOptions,
    maxAge: 12 * 60 * 60 * 1000,
  });
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...baseOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return accessToken;
}

export function clearAuthCookies(res) {
  const isProd = env.nodeEnv === 'production';
  const baseOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  };
  res.clearCookie(ACCESS_COOKIE, baseOptions);
  res.clearCookie(REFRESH_COOKIE, baseOptions);
}

function extractBearerToken(req) {
  const authHeader = String(req.headers?.authorization || '');
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

async function resolveUserFromRequest(req) {
  const accessToken = req.cookies?.[ACCESS_COOKIE] || extractBearerToken(req);
  if (accessToken) {
    try {
      const decoded = jwt.verify(accessToken, env.jwtAccessSecret);
      const user = await User.findById(decoded.sub);
      if (user && !user.isBanned) return user;
    } catch {
      // Fall through to refresh token
    }
  }

  const refreshToken = req.cookies?.[REFRESH_COOKIE];
  if (refreshToken) {
    try {
      const decoded = jwt.verify(refreshToken, env.jwtRefreshSecret);
      const user = await User.findById(decoded.sub);
      if (user && !user.isBanned) {
        return user;
      }
    } catch {
      return null;
    }
  }

  return null;
}

export async function optionalAuth(req, _res, next) {
  try {
    req.user = await resolveUserFromRequest(req);
  } catch {
    req.user = null;
  }
  next();
}

export async function requireAuth(req, res, next) {
  try {
    const user = await resolveUserFromRequest(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}

export async function requireAdmin(req, res, next) {
  try {
    const user = await resolveUserFromRequest(req);
    if (!user) {
      return res.status(401).json({ error: 'Admin authentication required' });
    }
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired admin session' });
  }
}
