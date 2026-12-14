import { OrderStatus, Role } from '../lib/domain';
import { prisma } from '../lib/prisma';

export interface PublicLeadInput {
  name: string;
  phone: string;
  messenger: 'Telegram' | 'VK' | 'WhatsApp' | 'Звонок';
  username?: string;
  device: string;
  problem?: string;
  preferredTime?: string;
}

export async function createPublicLead(input: PublicLeadInput) {
  const customer = await prisma.user.findFirst({
    where: { phone: input.phone, role: Role.CUSTOMER },
    select: { id: true },
  });
  const notes = [
    `Способ связи: ${input.messenger}`,
    input.username ? `${input.messenger === 'Telegram' ? 'Макс' : input.messenger}: ${input.username}` : '',
    input.preferredTime ? `Удобное время: ${input.preferredTime}` : '',
  ].filter(Boolean).join('\n');

  const order = await prisma.$transaction(async (tx) => {
    const latestOrder = await tx.repairOrder.findFirst({
      orderBy: { number: 'desc' },
      select: { number: true },
    });
    const created = await tx.repairOrder.create({
      data: {
        number: (latestOrder?.number ?? 1000) + 1,
        customerId: customer?.id,
        customerName: input.name,
        phone: input.phone,
        device: input.device,
        issue: input.problem || 'Неисправность не указана',
        notes: notes || null,
        status: OrderStatus.NEW,
      },
      select: { id: true, number: true },
    });
    await tx.statusHistory.create({
      data: {
        orderId: created.id,
        toStatus: OrderStatus.NEW,
        comment: 'Заявка принята с сайта',
      },
    });
    return created;
  });

  return { id: order.id, number: order.number, status: 'new' as const };
}
