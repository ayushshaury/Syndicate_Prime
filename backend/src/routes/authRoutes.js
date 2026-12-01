import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { User } from '../models/User.js';
import { validateBody } from '../middleware/validate.js';
import { signupSchema, loginSchema } from '../validators/schemas.js';
import { setAuthCookies, clearAuthCookies, requireAuth } from '../middleware/auth.js';
import { authenticateEnvAdmin } from '../services/adminAuthService.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});

router.post('/auth/signup', authLimiter, validateBody(signupSchema), async (req, res, next) => {
  try {
    const { email, password, displayName } = req.validatedBody;
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      email: email.toLowerCase(),
      passwordHash,
      displayName,
      role: 'public',
    });

    setAuthCookies(res, user);
    return res.status(201).json({ user: user.toSafeJSON() });
  } catch (error) {
    next(error);
  }
});

router.post('/auth/login', authLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.validatedBody;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (user.isBanned) {
      return res.status(403).json({ error: 'This account has been suspended.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    setAuthCookies(res, user);
    return res.json({ user: user.toSafeJSON() });
  } catch (error) {
    next(error);
  }
});

router.post('/admin/auth/login', authLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.validatedBody;
    const envAdmin = await authenticateEnvAdmin(email, password);
    if (envAdmin) {
      setAuthCookies(res, envAdmin);
      return res.json({ user: envAdmin.toSafeJSON() });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || user.role !== 'admin' || user.isBanned) {
      return res.status(401).json({ error: 'Invalid admin credentials.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid admin credentials.' });
    }

    setAuthCookies(res, user);
    return res.json({ user: user.toSafeJSON() });
  } catch (error) {
    next(error);
  }
});

router.post('/auth/logout', (_req, res) => {
  clearAuthCookies(res);
  res.json({ ok: true });
});

router.get('/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

export default router;
