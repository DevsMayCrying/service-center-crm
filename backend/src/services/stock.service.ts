import { StockTransactionType, type StockTransactionType as TransactionType } from '../lib/domain';
import { HttpError } from '../lib/errors';
import { prisma } from '../lib/prisma';

export async function listStock() {
  const items = await prisma.inventoryItem.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { transactions: true } } } });
  return items.map(({ _count, ...item }) => ({ ...item, lowStock: item.quantity <= item.minQuantity, transactionCount: _count.transactions }));
}

export async function createStockItem(input: { name: string; sku?: string; description?: string; quantity?: number; minQuantity?: number; unit?: string; price?: number }, actorId: string) {
  return prisma.$transaction(async (tx) => {
    const item = await tx.inventoryItem.create({ data: input });
    if (item.quantity > 0) await tx.stockTransaction.create({ data: { itemId: item.id, type: StockTransactionType.IN, quantity: item.quantity, note: 'Initial stock', actorId } });
    return { ...item, lowStock: item.quantity <= item.minQuantity };
  });
}

export async function updateStockItem(id: string, input: { name?: string; sku?: string | null; description?: string | null; minQuantity?: number; unit?: string; price?: number }) {
  return prisma.inventoryItem.update({ where: { id }, data: input });
}

export async function listTransactions(itemId: string) {
  const item = await prisma.inventoryItem.findUnique({ where: { id: itemId }, select: { id: true } });
  if (!item) throw new HttpError(404, 'Stock item not found');
  return prisma.stockTransaction.findMany({ where: { itemId }, orderBy: { createdAt: 'desc' } });
}

export async function recordStockTransaction(itemId: string, input: { type: TransactionType; quantity: number; note?: string }, actorId: string) {
  return prisma.$transaction(async (tx) => {
    const item = await tx.inventoryItem.findUnique({ where: { id: itemId } });
    if (!item) throw new HttpError(404, 'Stock item not found');
    const delta = input.type === StockTransactionType.IN ? input.quantity : input.type === StockTransactionType.OUT ? -input.quantity : input.quantity;
    const changed = await tx.inventoryItem.updateMany({
      where: { id: itemId, ...(delta < 0 ? { quantity: { gte: Math.abs(delta) } } : {}) },
      data: { quantity: delta < 0 ? { decrement: Math.abs(delta) } : { increment: delta } },
    });
    if (changed.count !== 1) throw new HttpError(409, 'Insufficient stock');
    const updated = await tx.inventoryItem.findUniqueOrThrow({ where: { id: itemId } });
    const transaction = await tx.stockTransaction.create({ data: { itemId, type: input.type, quantity: input.quantity, note: input.note, actorId } });
    return { item: { ...updated, lowStock: updated.quantity <= updated.minQuantity }, transaction };
  });
}
