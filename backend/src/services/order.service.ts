import { OrderStatus, Role } from '@prisma/client';
import { HttpError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import type { AuthUser } from '../middleware/auth';

const transitions: Record<OrderStatus, OrderStatus[]> = {
  NEW: [OrderStatus.DIAGNOSTICS, OrderStatus.CANCELLED],
  DIAGNOSTICS: [OrderStatus.REPAIR, OrderStatus.READY, OrderStatus.CANCELLED],
  REPAIR: [OrderStatus.READY, OrderStatus.CANCELLED],
  READY: [OrderStatus.REPAIR, OrderStatus.ISSUED],
  ISSUED: [],
  CANCELLED: [],
};

const orderInclude = { history: { orderBy: { createdAt: 'asc' as const } }, feedback: true };

export function orderDto(order: any) {
  return {
    id: order.id,
    number: order.number,
    customer: order.customerName,
    customerName: order.customerName,
    phone: order.phone,
    device: order.device,
    issue: order.issue,
    status: order.status.toLowerCase(),
    amount: order.amount,
    notes: order.notes,
    date: order.createdAt,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    history: (order.history ?? []).map((entry: any) => ({ id: entry.id, from: entry.fromStatus?.toLowerCase() ?? null, to: entry.toStatus.toLowerCase(), comment: entry.comment, createdAt: entry.createdAt })),
    feedback: order.feedback ?? null,
  };
}

function accessFilter(user: AuthUser) {
  return user.role === Role.CUSTOMER ? { customerId: user.id } : {};
}

export async function listOrders(user: AuthUser, query: { status?: string; search?: string; page: number; limit: number }) {
  const where: Record<string, unknown> = { ...accessFilter(user) };
  if (query.status) where.status = query.status.toUpperCase() as OrderStatus;
  if (query.search) {
    const searchConditions = [{ customerName: { contains: query.search, mode: 'insensitive' } }, { phone: { contains: query.search } }, { device: { contains: query.search, mode: 'insensitive' } }, { number: Number.isNaN(Number(query.search)) ? -1 : Number(query.search) }];
    where.AND = [...(Array.isArray(where.AND) ? where.AND : []), { OR: searchConditions }];
  }
  const [rows, total] = await prisma.$transaction([
    prisma.repairOrder.findMany({ where, include: orderInclude, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.limit, take: query.limit }),
    prisma.repairOrder.count({ where }),
  ]);
  return { data: rows.map(orderDto), pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) } };
}

export async function getOrder(id: string, user: AuthUser) {
  const order = await prisma.repairOrder.findFirst({ where: { id, ...accessFilter(user) }, include: orderInclude });
  if (!order) throw new HttpError(404, 'Order not found');
  return orderDto(order);
}

export async function createOrder(input: { customerName: string; phone: string; device: string; issue: string; amount?: number; notes?: string }, actor: AuthUser) {
  const linkedUser = await prisma.user.findFirst({ where: { phone: input.phone }, select: { id: true } });
  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.repairOrder.create({ data: { ...input, customerId: linkedUser?.id }, include: orderInclude });
    await tx.statusHistory.create({ data: { orderId: created.id, toStatus: OrderStatus.NEW, actorId: actor.id, comment: 'Order created' } });
    return tx.repairOrder.findUniqueOrThrow({ where: { id: created.id }, include: orderInclude });
  });
  return orderDto(order);
}

export async function updateOrder(id: string, input: { status?: OrderStatus; comment?: string; amount?: number; notes?: string }, actor: AuthUser) {
  return prisma.$transaction(async (tx) => {
    const current = await tx.repairOrder.findUnique({ where: { id } });
    if (!current) throw new HttpError(404, 'Order not found');
    if (input.status && input.status !== current.status && !transitions[current.status].includes(input.status)) throw new HttpError(409, `Cannot change status from ${current.status.toLowerCase()} to ${input.status.toLowerCase()}`);
    const data = { ...(input.status ? { status: input.status } : {}), ...(input.amount !== undefined ? { amount: input.amount } : {}), ...(input.notes !== undefined ? { notes: input.notes } : {}) };
    if (input.status && input.status !== current.status) {
      const changed = await tx.repairOrder.updateMany({ where: { id, status: current.status }, data });
      if (changed.count !== 1) throw new HttpError(409, 'Order status changed concurrently; reload and retry');
      await tx.statusHistory.create({ data: { orderId: id, fromStatus: current.status, toStatus: input.status, comment: input.comment, actorId: actor.id } });
    } else {
      await tx.repairOrder.update({ where: { id }, data });
    }
    return orderDto(await tx.repairOrder.findUniqueOrThrow({ where: { id }, include: orderInclude }));
  });
}

export async function publicOrderStatus(number: number, phone: string) {
  const order = await prisma.repairOrder.findFirst({ where: { number, phone }, select: { number: true, device: true, status: true, createdAt: true, updatedAt: true, history: { select: { toStatus: true, createdAt: true, comment: true }, orderBy: { createdAt: 'asc' } } } });
  if (!order) throw new HttpError(404, 'Order not found');
  return { number: order.number, device: order.device, status: order.status.toLowerCase(), createdAt: order.createdAt, updatedAt: order.updatedAt, history: order.history.map((entry) => ({ status: entry.toStatus.toLowerCase(), date: entry.createdAt, comment: entry.comment })) };
}
