import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../lib/async-handler';
import { Role, type OrderStatus as RepairOrderStatus } from '../lib/domain';
import { validate } from '../lib/validation';
import { authenticate, requireRole } from '../middleware/auth';
import { createOrder, createOrderTask, deleteOrderTask, getOrder, listOrderTasks, listOrders, updateOrder, updateOrderTask } from '../services/order.service';

export const ordersRouter = Router();
const statusSchema = z.enum(['new', 'diagnostics', 'repair', 'ready', 'issued', 'cancelled']).transform((value) => value.toUpperCase() as RepairOrderStatus);
const idParams = z.object({ params: z.object({ id: z.string().trim().min(1).max(128) }) });
const taskParams = z.object({ params: z.object({ id: z.string().trim().min(1).max(128), taskId: z.string().trim().min(1).max(128) }) });
const listSchema = z.object({ query: z.object({ status: z.enum(['new', 'diagnostics', 'repair', 'ready', 'issued', 'cancelled']).optional(), search: z.string().optional(), page: z.coerce.number().int().positive().default(1), limit: z.coerce.number().int().positive().max(100).default(20) }) });
const createSchema = z.object({ body: z.object({ customerName: z.string().min(1).max(120), phone: z.string().min(5).max(32), device: z.string().min(1).max(120), issue: z.string().min(1).max(2000), amount: z.number().int().nonnegative().optional(), notes: z.string().max(2000).optional() }) });
const updateSchema = z.object({ params: z.object({ id: z.string().trim().min(1).max(128) }), body: z.object({ status: statusSchema.optional(), comment: z.string().max(1000).optional(), amount: z.number().int().nonnegative().optional(), notes: z.string().max(2000).nullable().optional(), assignedToId: z.string().trim().min(1).max(128).nullable().optional() }).refine((body) => Object.keys(body).length > 0, 'At least one field is required') });
const createTaskSchema = z.object({
  params: z.object({ id: z.string().trim().min(1).max(128) }),
  body: z.object({
    title: z.string().trim().min(1).max(200),
    completed: z.boolean().optional(),
    assignedToId: z.string().trim().min(1).max(128).nullable().optional(),
  }),
});
const updateTaskSchema = z.object({
  params: z.object({ id: z.string().trim().min(1).max(128), taskId: z.string().trim().min(1).max(128) }),
  body: z.object({
    title: z.string().trim().min(1).max(200).optional(),
    completed: z.boolean().optional(),
    assignedToId: z.string().trim().min(1).max(128).nullable().optional(),
  }).refine((body) => Object.keys(body).length > 0, 'At least one field is required'),
});

ordersRouter.use(authenticate);
ordersRouter.get('/', validate(listSchema), asyncHandler(async (req, res) => {
  const query = req.query as unknown as { status?: string; search?: string; page: number; limit: number };
  res.json(await listOrders(req.user!, query));
}));
ordersRouter.post('/', requireRole(Role.ADMIN, Role.TECHNICIAN), validate(createSchema), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await createOrder(req.body, req.user!) });
}));
ordersRouter.get('/:id/tasks', requireRole(Role.ADMIN, Role.TECHNICIAN), validate(idParams), asyncHandler(async (req, res) => {
  res.json({ data: await listOrderTasks(String(req.params.id)) });
}));
ordersRouter.post('/:id/tasks', requireRole(Role.ADMIN, Role.TECHNICIAN), validate(createTaskSchema), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await createOrderTask(String(req.params.id), req.body) });
}));
ordersRouter.patch('/:id/tasks/:taskId', requireRole(Role.ADMIN, Role.TECHNICIAN), validate(updateTaskSchema), asyncHandler(async (req, res) => {
  res.json({ data: await updateOrderTask(String(req.params.id), String(req.params.taskId), req.body) });
}));
ordersRouter.delete('/:id/tasks/:taskId', requireRole(Role.ADMIN, Role.TECHNICIAN), validate(taskParams), asyncHandler(async (req, res) => {
  res.json({ data: await deleteOrderTask(String(req.params.id), String(req.params.taskId)) });
}));
ordersRouter.get('/:id', validate(idParams), asyncHandler(async (req, res) => { res.json({ data: await getOrder(String(req.params.id), req.user!) }); }));
ordersRouter.patch('/:id', requireRole(Role.ADMIN, Role.TECHNICIAN), validate(updateSchema), asyncHandler(async (req, res) => { res.json({ data: await updateOrder(String(req.params.id), req.body, req.user!) }); }));
ordersRouter.patch('/:id/status', requireRole(Role.ADMIN, Role.TECHNICIAN), validate(updateSchema), asyncHandler(async (req, res) => { res.json({ data: await updateOrder(String(req.params.id), req.body, req.user!) }); }));
