import { Router } from 'express';
import { z } from 'zod';
import { config } from '../lib/config';
import { asyncHandler } from '../lib/async-handler';
import { HttpError } from '../lib/errors';
import { validate } from '../lib/validation';
import { authenticate, authenticateOptional } from '../middleware/auth';
import { Role } from '../lib/domain';
import { prisma } from '../lib/prisma';
import { getCurrentUser, loginWithEmail, registerWithEmail } from '../services/auth.service';

export const authRouter = Router();
const cookieOptions = () => ({ httpOnly: true, secure: config.COOKIE_SECURE === 'true' || config.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/', maxAge: 7 * 24 * 60 * 60 * 1000 });
const credentialsSchema = z.object({
  body: z.object({
    email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
    password: z.string().min(8).max(128),
  }),
});
const registrationSchema = z.object({
  body: z.object({
    email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
    password: z.string().min(8).max(128),
    name: z.string().trim().min(1).max(120),
    phone: z.string().trim().min(5).max(32).optional(),
  }),
});

authRouter.post('/register', validate(registrationSchema), asyncHandler(async (req, res) => {
  const { user, token } = await registerWithEmail(req.body);
  res.cookie('access_token', token, cookieOptions()).status(201).json({ user, token });
}));
authRouter.post('/login', validate(credentialsSchema), asyncHandler(async (req, res) => {
  const { user, token } = await loginWithEmail(req.body.email, req.body.password);
  res.cookie('access_token', token, cookieOptions()).json({ user, token });
}));
authRouter.post('/logout', authenticateOptional, asyncHandler(async (req, res) => {
  if (req.user && req.user.role !== Role.CUSTOMER) {
    await prisma.user.updateMany({
      where: { id: req.user.id, role: { in: [Role.ADMIN, Role.TECHNICIAN] } },
      data: { lastSeenAt: null },
    });
  }
  res.clearCookie('access_token', cookieOptions()).status(204).end();
}));
authRouter.post('/presence', authenticate, asyncHandler(async (req, res) => {
  if (req.user && req.user.role !== Role.CUSTOMER) {
    await prisma.user.updateMany({
      where: { id: req.user.id, role: { in: [Role.ADMIN, Role.TECHNICIAN] } },
      data: { lastSeenAt: new Date() },
    });
  }
  res.status(204).end();
}));
authRouter.get('/me', authenticate, asyncHandler(async (req, res) => { if (!req.user) throw new HttpError(401, 'Authentication required'); res.json({ user: await getCurrentUser(req.user.id) }); }));
