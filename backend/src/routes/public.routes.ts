import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../lib/async-handler';
import { validate } from '../lib/validation';
import { publicOrderStatus } from '../services/order.service';

export const publicRouter = Router();
const lookupSchema = z.object({ params: z.object({ number: z.coerce.number().int().positive() }), query: z.object({ phone: z.string().min(5).max(32) }) });
const bodySchema = z.object({ body: z.object({ number: z.coerce.number().int().positive(), phone: z.string().min(5).max(32) }) });
publicRouter.get('/orders/:number', validate(lookupSchema), asyncHandler(async (req, res) => { res.json({ data: await publicOrderStatus(Number(req.params.number), String(req.query.phone)) }); }));
publicRouter.post('/status', validate(bodySchema), asyncHandler(async (req, res) => { res.json({ data: await publicOrderStatus(req.body.number, req.body.phone) }); }));
