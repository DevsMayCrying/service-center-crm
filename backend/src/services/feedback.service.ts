import { Role } from '@prisma/client';
import { HttpError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import type { AuthUser } from '../middleware/auth';

export async function listFeedback(user: AuthUser) {
  const where = user.role === Role.CUSTOMER ? { userId: user.id } : {};
  return prisma.feedback.findMany({ where, orderBy: { createdAt: 'desc' }, include: { order: { select: { number: true, device: true, customerName: true } } } });
}

export async function createFeedback(input: { orderId: string; rating: number; comment?: string }, user: AuthUser) {
  const order = await prisma.repairOrder.findUnique({ where: { id: input.orderId }, select: { id: true, customerId: true, phone: true, status: true } });
  if (!order) throw new HttpError(404, 'Order not found');
  if (user.role === Role.CUSTOMER && order.customerId !== user.id) throw new HttpError(403, 'You can only review your own orders');
  if (order.status !== 'ISSUED') throw new HttpError(409, 'Feedback is available after order issuance');
  return prisma.feedback.create({ data: { ...input, userId: user.id } });
}
