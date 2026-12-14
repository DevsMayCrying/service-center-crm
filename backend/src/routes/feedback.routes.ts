import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../lib/async-handler';
import { Role } from '../lib/domain';
import { validate } from '../lib/validation';
import { authenticate, requireRole } from '../middleware/auth';
import { createFeedback, listFeedback } from '../services/feedback.service';

export const feedbackRouter = Router();
feedbackRouter.use(authenticate);
feedbackRouter.get('/', asyncHandler(async (req, res) => { res.json({ data: await listFeedback(req.user!) }); }));
feedbackRouter.post('/', requireRole(Role.CUSTOMER), validate(z.object({ body: z.object({ orderId: z.string().min(1), rating: z.number().int().min(1).max(5), comment: z.string().max(2000).optional() }) })), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await createFeedback(req.body, req.user!) });
}));
