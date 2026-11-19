import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../lib/async-handler';
import { validate } from '../lib/validation';
import { authenticate } from '../middleware/auth';
import { consumeLinkToken, createLinkToken } from '../services/link.service';
import { prisma } from '../lib/prisma';

export const linksRouter = Router();
linksRouter.use(authenticate);
linksRouter.post('/', validate(z.object({ body: z.object({ orderNumber: z.number().int().positive(), phone: z.string().min(5).max(32) }) })), asyncHandler(async (req, res) => {
  res.status(201).json(await createLinkToken(req.user!.id, req.body.orderNumber as number, req.body.phone as string));
}));
linksRouter.post('/consume', validate(z.object({ body: z.object({ token: z.string().min(16) }) })), asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { telegramId: true } });
  if (!user?.telegramId) { res.status(409).json({ error: 'Telegram account is required' }); return; }
  res.json(await consumeLinkToken(req.body.token as string, user.telegramId));
}));
