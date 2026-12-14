import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '../lib/prisma';
import { HttpError } from '../lib/errors';

export async function createLinkToken(userId: string, orderNumber: number, phone: string) {
  const order = await prisma.repairOrder.findFirst({ where: { number: orderNumber, phone }, select: { id: true } });
  if (!order) throw new HttpError(404, 'Order not found');
  const rawToken = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(rawToken).digest('hex');
  await prisma.accountLinkToken.create({ data: { tokenHash, userId, orderId: order.id, expiresAt: new Date(Date.now() + 10 * 60 * 1000) } });
  return { token: rawToken, expiresIn: 600 };
}

export async function consumeLinkToken(rawToken: string, userId: string) {
  const tokenHash = createHash('sha256').update(rawToken).digest('hex');
  return prisma.$transaction(async (tx) => {
    const link = await tx.accountLinkToken.findUnique({ where: { tokenHash }, include: { order: true } });
    if (!link || link.usedAt || link.expiresAt <= new Date()) throw new HttpError(400, 'Link token is invalid or expired');
    if (link.userId !== userId) throw new HttpError(403, 'Link token belongs to another account');
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) throw new HttpError(404, 'User not found');
    if (user.phone && user.phone !== link.order.phone) throw new HttpError(409, 'Account phone does not match the order phone');
    if (link.order.customerId && link.order.customerId !== user.id) throw new HttpError(409, 'Order is already linked to another account');
    if (!user.phone) await tx.user.update({ where: { id: user.id }, data: { phone: link.order.phone } });
    await tx.repairOrder.update({ where: { id: link.orderId }, data: { customerId: user.id } });
    await tx.accountLinkToken.update({ where: { id: link.id }, data: { usedAt: new Date() } });
    return { linked: true, orderId: link.orderId, phone: link.order.phone };
  });
}
