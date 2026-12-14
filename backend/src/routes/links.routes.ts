import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../lib/async-handler';
import { validate } from '../lib/validation';
import { authenticate, requireRole } from '../middleware/auth';
import { Role } from '../lib/domain';
import { consumeLinkToken, createLinkToken } from '../services/link.service';

export const linksRouter = Router();
linksRouter.use(authenticate);
linksRouter.post('/', requireRole(Role.CUSTOMER), validate(z.object({ body: z.object({ orderNumber: z.number().int().positive(), phone: z.string().min(5).max(32) }) })), asyncHandler(async (req, res) => {
  res.status(201).json(await createLinkToken(req.user!.id, req.body.orderNumber as number, req.body.phone as string));
}));
linksRouter.post('/consume', requireRole(Role.CUSTOMER), validate(z.object({ body: z.object({ token: z.string().min(16) }) })), asyncHandler(async (req, res) => {
  res.json(await consumeLinkToken(req.body.token as string, req.user!.id));
}));
