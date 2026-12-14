import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../lib/async-handler';
import { validate } from '../lib/validation';
import { authenticate, requireRole } from '../middleware/auth';
import { Role } from '../lib/domain';
import { prisma } from '../lib/prisma';

export const catalogsRouter = Router();
catalogsRouter.use(authenticate, requireRole(Role.ADMIN, Role.TECHNICIAN));

const idParams = z.object({ params: z.object({ id: z.string().min(1) }) });

catalogsRouter.get('/device-types', asyncHandler(async (_req, res) => {
  res.json({ data: await prisma.deviceType.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }) });
}));

catalogsRouter.post('/device-types', validate(z.object({ body: z.object({ name: z.string().trim().min(1).max(120), category: z.string().trim().min(1).max(80), sortOrder: z.number().int().nonnegative().optional(), active: z.boolean().optional() }) })), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await prisma.deviceType.create({ data: req.body }) });
}));

catalogsRouter.patch('/device-types/:id', validate(z.object({ params: z.object({ id: z.string().min(1) }), body: z.object({ name: z.string().trim().min(1).max(120).optional(), category: z.string().trim().min(1).max(80).optional(), sortOrder: z.number().int().nonnegative().optional(), active: z.boolean().optional() }).refine((body) => Object.keys(body).length > 0) })), asyncHandler(async (req, res) => {
  res.json({ data: await prisma.deviceType.update({ where: { id: String(req.params.id) }, data: req.body }) });
}));

catalogsRouter.delete('/device-types/:id', validate(idParams), asyncHandler(async (req, res) => {
  await prisma.deviceType.delete({ where: { id: String(req.params.id) } });
  res.status(204).end();
}));

catalogsRouter.get('/services', asyncHandler(async (_req, res) => {
  res.json({ data: await prisma.repairService.findMany({ include: { deviceType: { select: { id: true, name: true } } }, orderBy: [{ active: 'desc' }, { name: 'asc' }] }) });
}));

catalogsRouter.post('/services', validate(z.object({ body: z.object({ name: z.string().trim().min(1).max(160), description: z.string().trim().max(1000).optional(), price: z.number().int().nonnegative(), duration: z.number().int().positive().optional(), active: z.boolean().optional(), deviceTypeId: z.string().min(1).nullable().optional() }) })), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await prisma.repairService.create({ data: req.body, include: { deviceType: { select: { id: true, name: true } } } }) });
}));

catalogsRouter.patch('/services/:id', validate(z.object({ params: z.object({ id: z.string().min(1) }), body: z.object({ name: z.string().trim().min(1).max(160).optional(), description: z.string().trim().max(1000).nullable().optional(), price: z.number().int().nonnegative().optional(), duration: z.number().int().positive().optional(), active: z.boolean().optional(), deviceTypeId: z.string().min(1).nullable().optional() }).refine((body) => Object.keys(body).length > 0) })), asyncHandler(async (req, res) => {
  res.json({ data: await prisma.repairService.update({ where: { id: String(req.params.id) }, data: req.body, include: { deviceType: { select: { id: true, name: true } } } }) });
}));

catalogsRouter.delete('/services/:id', validate(idParams), asyncHandler(async (req, res) => {
  await prisma.repairService.delete({ where: { id: String(req.params.id) } });
  res.status(204).end();
}));

catalogsRouter.get('/suppliers', asyncHandler(async (_req, res) => {
  res.json({ data: await prisma.supplier.findMany({ include: { _count: { select: { parts: true } } }, orderBy: { name: 'asc' } }) });
}));

catalogsRouter.post('/suppliers', validate(z.object({ body: z.object({ name: z.string().trim().min(1).max(160), phone: z.string().trim().max(32).optional(), email: z.string().trim().email().max(254).optional(), address: z.string().trim().max(300).optional() }) })), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await prisma.supplier.create({ data: req.body }) });
}));

catalogsRouter.delete('/suppliers/:id', validate(idParams), asyncHandler(async (req, res) => {
  await prisma.supplier.delete({ where: { id: String(req.params.id) } });
  res.status(204).end();
}));

catalogsRouter.get('/parts', asyncHandler(async (_req, res) => {
  res.json({ data: await prisma.sparePart.findMany({ include: { supplier: { select: { id: true, name: true } } }, orderBy: [{ active: 'desc' }, { name: 'asc' }] }) });
}));

catalogsRouter.post('/parts', validate(z.object({ body: z.object({ name: z.string().trim().min(1).max(160), sku: z.string().trim().max(64).optional(), description: z.string().trim().max(1000).optional(), unit: z.string().trim().min(1).max(24).optional(), price: z.number().int().nonnegative(), active: z.boolean().optional(), supplierId: z.string().min(1).nullable().optional() }) })), asyncHandler(async (req, res) => {
  res.status(201).json({ data: await prisma.sparePart.create({ data: req.body, include: { supplier: { select: { id: true, name: true } } } }) });
}));

catalogsRouter.patch('/parts/:id', validate(z.object({ params: z.object({ id: z.string().min(1) }), body: z.object({ name: z.string().trim().min(1).max(160).optional(), sku: z.string().trim().max(64).nullable().optional(), description: z.string().trim().max(1000).nullable().optional(), unit: z.string().trim().min(1).max(24).optional(), price: z.number().int().nonnegative().optional(), active: z.boolean().optional(), supplierId: z.string().min(1).nullable().optional() }).refine((body) => Object.keys(body).length > 0) })), asyncHandler(async (req, res) => {
  res.json({ data: await prisma.sparePart.update({ where: { id: String(req.params.id) }, data: req.body, include: { supplier: { select: { id: true, name: true } } } }) });
}));

catalogsRouter.delete('/parts/:id', validate(idParams), asyncHandler(async (req, res) => {
  await prisma.sparePart.delete({ where: { id: String(req.params.id) } });
  res.status(204).end();
}));
