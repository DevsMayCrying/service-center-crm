import { OrderStatus, Role } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../lib/async-handler';
import { validate } from '../lib/validation';
import { authenticate, requireRole } from '../middleware/auth';
import { createOrder, getOrder, listOrders, updateOrder } from '../services/order.service';

export const ordersRouter = Router();
const statusSchema = z.enum(['new', 'diagnostics', 'repair', 'ready', 'issued', 'cancelled']).transform((value) => value.toUpperCase() as OrderStatus);
const idParams = z.object({ params: z.object({ id: z.string().min(1) }) });
const listSchema = z.object({ query: z.object({ status: z.enum(['new', 'diagnostics', 'repair', 'ready', 'issued', 'cancelled']).optional(), search: z.string().optional(), page: z.coerce.number().int().positive().default(1), limit: z.coerce.number().int().positive().max(100).default(20) }) });
const createSchema = z.object({ body: z.object({ customerName: z.string().min(1).max(120), phone: z.string().min(5).max(32), device: z.string().min(1).max(120), issue: z.string().min(1).max(2000), amount: z.number().int().nonnegative().optional(), notes: z.string().max(2000).optional() }) });
const updateSchema = z.object({ params: z.object({ id: z.string().min(1) }), body: z.object({ status: statusSchema.optional(), comment: z.string().max(1000).optional(), amount: z.number().int().nonnegative().optional(), notes: z.string().max(2000).nullable().optional() }).refine((body) => Object.keys(body).length > 0, 'At least one field is required') });

ordersRouter.use(authenticate);
ordersRouter.get('/', validate(listSchema), asyncHandler(async (req, res) => {
  const query = req.query as unknown as { status?: string; search?: string; page: number; limit: number };
  res.json(await listOrders(req.user!, query));
}));
ordersRouter.post('/', requireRole(Role.ADMIN, Role.TECHNICIAN), validate(createSchema), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await createOrder(req.body, req.user!) });
}));
ordersRouter.get('/:id', validate(idParams), asyncHandler(async (req, res) => { res.json({ data: await getOrder(String(req.params.id), req.user!) }); }));
ordersRouter.patch('/:id', requireRole(Role.ADMIN, Role.TECHNICIAN), validate(updateSchema), asyncHandler(async (req, res) => { res.json({ data: await updateOrder(String(req.params.id), req.body, req.user!) }); }));
ordersRouter.patch('/:id/status', requireRole(Role.ADMIN, Role.TECHNICIAN), validate(updateSchema), asyncHandler(async (req, res) => { res.json({ data: await updateOrder(String(req.params.id), req.body, req.user!) }); }));
