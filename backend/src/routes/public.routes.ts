import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../lib/async-handler';
import { validate } from '../lib/validation';
import { publicOrderStatus } from '../services/order.service';
import { createPublicLead } from '../services/lead.service';

export const publicRouter = Router();
const lookupSchema = z.object({ params: z.object({ number: z.coerce.number().int().positive() }), query: z.object({ phone: z.string().min(5).max(32) }) });
const bodySchema = z.object({ body: z.object({ number: z.coerce.number().int().positive(), phone: z.string().min(5).max(32) }) });
const leadSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(120),
    phone: z.string().trim().min(5).max(32),
    messenger: z.enum(['Telegram', 'VK', 'WhatsApp', 'Звонок']),
    username: z.string().trim().max(64).optional(),
    device: z.string().trim().min(1).max(120),
    problem: z.string().max(2000).optional(),
    preferredTime: z.string().max(120).optional(),
    privacy: z.literal(true),
    marketing: z.boolean().optional(),
  }).refine((body) => !['Telegram', 'VK'].includes(body.messenger) || Boolean(body.username?.trim()), {
    message: 'Username is required for messenger contact',
    path: ['username'],
  }),
});
publicRouter.post('/leads', validate(leadSchema), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await createPublicLead(req.body) });
}));
publicRouter.get('/orders/:number', validate(lookupSchema), asyncHandler(async (req, res) => { res.json({ data: await publicOrderStatus(Number(req.params.number), String(req.query.phone)) }); }));
publicRouter.post('/status', validate(bodySchema), asyncHandler(async (req, res) => { res.json({ data: await publicOrderStatus(req.body.number, req.body.phone) }); }));
