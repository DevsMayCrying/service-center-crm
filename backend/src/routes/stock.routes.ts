import { Role, StockTransactionType } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../lib/async-handler';
import { validate } from '../lib/validation';
import { authenticate, requireRole } from '../middleware/auth';
import { createStockItem, listStock, listTransactions, recordStockTransaction, updateStockItem } from '../services/stock.service';

export const stockRouter = Router();
stockRouter.use(authenticate, requireRole(Role.ADMIN, Role.TECHNICIAN));
const idParams = z.object({ params: z.object({ id: z.string().min(1) }) });
const createSchema = z.object({ body: z.object({ name: z.string().min(1).max(120), sku: z.string().max(64).optional(), description: z.string().max(1000).optional(), quantity: z.number().int().nonnegative().default(0), minQuantity: z.number().int().nonnegative().default(0), unit: z.string().max(24).default('шт.'), price: z.number().int().nonnegative().default(0) }) });
const updateSchema = z.object({ params: z.object({ id: z.string() }), body: z.object({ name: z.string().min(1).max(120).optional(), sku: z.string().max(64).nullable().optional(), description: z.string().max(1000).nullable().optional(), minQuantity: z.number().int().nonnegative().optional(), unit: z.string().max(24).optional(), price: z.number().int().nonnegative().optional() }).refine((body) => Object.keys(body).length > 0) });
const transactionSchema = z.object({ params: z.object({ id: z.string() }), body: z.object({ type: z.nativeEnum(StockTransactionType), quantity: z.number().int(), note: z.string().max(500).optional() }).refine(({ type, quantity }) => type === StockTransactionType.ADJUSTMENT ? quantity !== 0 : quantity > 0, 'Quantity must be positive, except for signed adjustments') });

stockRouter.get('/', asyncHandler(async (_req, res) => { res.json({ data: await listStock() }); }));
stockRouter.post('/', validate(createSchema), asyncHandler(async (req, res) => { res.status(201).json({ data: await createStockItem(req.body, req.user!.id) }); }));
stockRouter.patch('/:id', validate(updateSchema), asyncHandler(async (req, res) => { res.json({ data: await updateStockItem(String(req.params.id), req.body) }); }));
stockRouter.get('/:id/transactions', validate(idParams), asyncHandler(async (req, res) => { res.json({ data: await listTransactions(String(req.params.id)) }); }));
stockRouter.post('/:id/transactions', validate(transactionSchema), asyncHandler(async (req, res) => { res.status(201).json({ data: await recordStockTransaction(String(req.params.id), req.body, req.user!.id) }); }));
