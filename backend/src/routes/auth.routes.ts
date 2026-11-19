import { Router } from 'express';
import { z } from 'zod';
import { config } from '../lib/config';
import { asyncHandler } from '../lib/async-handler';
import { HttpError } from '../lib/errors';
import { validate } from '../lib/validation';
import { authenticate } from '../middleware/auth';
import { getCurrentUser, loginTelegramPayload, loginWithTelegram } from '../services/auth.service';

export const authRouter = Router();
const loginSchema = z.object({ body: z.union([
  z.object({ initData: z.string().min(1) }),
  z.object({ id: z.number().int().positive(), first_name: z.string().min(1), last_name: z.string().optional(), username: z.string().optional(), photo_url: z.string().optional(), auth_date: z.number().int(), hash: z.string().min(1) }),
]) });

const cookieOptions = () => ({ httpOnly: true, secure: config.COOKIE_SECURE === 'true' || config.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/', maxAge: 7 * 24 * 60 * 60 * 1000 });
authRouter.post('/telegram', validate(loginSchema), asyncHandler(async (req, res) => {
  const result = 'initData' in req.body
    ? await loginWithTelegram(req.body.initData)
    : await loginTelegramPayload(req.body);
  const { user, token } = result;
  res.cookie('access_token', token, cookieOptions()).json({ user });
}));
authRouter.post('/logout', (_req, res) => { res.clearCookie('access_token', { httpOnly: true, sameSite: 'lax', path: '/' }).status(204).end(); });
authRouter.get('/me', authenticate, asyncHandler(async (req, res) => { if (!req.user) throw new HttpError(401, 'Authentication required'); res.json({ user: await getCurrentUser(req.user.id) }); }));
