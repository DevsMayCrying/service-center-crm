import { OrderStatus, Role, type OrderStatus as RepairOrderStatus } from '../lib/domain';
import { HttpError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import type { AuthUser } from '../middleware/auth';

const transitions: Record<RepairOrderStatus, RepairOrderStatus[]> = {
  NEW: [OrderStatus.DIAGNOSTICS, OrderStatus.CANCELLED],
  DIAGNOSTICS: [OrderStatus.REPAIR, OrderStatus.READY, OrderStatus.CANCELLED],
  REPAIR: [OrderStatus.READY, OrderStatus.CANCELLED],
  READY: [OrderStatus.REPAIR, OrderStatus.ISSUED],
  ISSUED: [],
  CANCELLED: [],
};

const orderInclude = { history: { orderBy: { createdAt: 'asc' as const } }, feedback: true };
const orderDetailsInclude = {
  ...orderInclude,
  assignedTo: { select: { id: true, name: true, role: true } },
  tasks: {
    orderBy: { createdAt: 'asc' as const },
    include: { assignedTo: { select: { id: true, name: true, role: true } } },
  },
};

function taskDto(task: any) {
  return {
    id: task.id,
    title: task.title,
    completed: task.completed,
    assignedToId: task.assignedToId,
    assignee: task.assignedTo ?? null,
  };
}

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
    assignedTo: order.assignedTo ?? null,
    tasks: (order.tasks ?? []).map(taskDto),
  };
}

function accessFilter(user: AuthUser) {
  return user.role === Role.CUSTOMER ? { customerId: user.id } : {};
}

export async function listOrders(user: AuthUser, query: { status?: string; search?: string; page: number; limit: number }) {
  const where: Record<string, unknown> = { ...accessFilter(user) };
  if (query.status) where.status = query.status.toUpperCase() as RepairOrderStatus;
  if (query.search) {
    const searchConditions = [{ customerName: { contains: query.search, mode: 'insensitive' } }, { phone: { contains: query.search } }, { device: { contains: query.search, mode: 'insensitive' } }, { number: Number.isNaN(Number(query.search)) ? -1 : Number(query.search) }];
    where.AND = [...(Array.isArray(where.AND) ? where.AND : []), { OR: searchConditions }];
  }
  const [rows, total] = await prisma.$transaction([
    prisma.repairOrder.findMany({ where, include: orderDetailsInclude, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.limit, take: query.limit }),
    prisma.repairOrder.count({ where }),
  ]);
  return { data: rows.map(orderDto), pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) } };
}

export async function getOrder(id: string, user: AuthUser) {
  const order = await prisma.repairOrder.findFirst({ where: { id, ...accessFilter(user) }, include: orderDetailsInclude });
  if (!order) throw new HttpError(404, 'Order not found');
  return orderDto(order);
}

export async function createOrder(input: { customerName: string; phone: string; device: string; issue: string; amount?: number; notes?: string }, actor: AuthUser) {
  const linkedUser = await prisma.user.findFirst({ where: { phone: input.phone }, select: { id: true } });
  const order = await prisma.$transaction(async (tx) => {
    const latestOrder = await tx.repairOrder.findFirst({ orderBy: { number: 'desc' }, select: { number: true } });
    const created = await tx.repairOrder.create({
      data: { ...input, number: (latestOrder?.number ?? 1000) + 1, customerId: linkedUser?.id },
      include: orderInclude,
    });
    await tx.statusHistory.create({ data: { orderId: created.id, toStatus: OrderStatus.NEW, actorId: actor.id, comment: 'Заказ создан' } });
    return tx.repairOrder.findUniqueOrThrow({ where: { id: created.id }, include: orderInclude });
  });
  return orderDto(order);
}

export async function updateOrder(id: string, input: { status?: RepairOrderStatus; comment?: string; amount?: number; notes?: string; assignedToId?: string | null }, actor: AuthUser) {
  if (input.assignedToId) {
    const technician = await prisma.user.findUnique({ where: { id: input.assignedToId }, select: { id: true, role: true } });
    if (!technician) throw new HttpError(404, 'Technician not found');
    if (technician.role !== Role.TECHNICIAN) throw new HttpError(400, 'Assigned user must be a technician');
  }
  return prisma.$transaction(async (tx) => {
    const current = await tx.repairOrder.findUnique({ where: { id } });
    if (!current) throw new HttpError(404, 'Order not found');
    const currentStatus = Object.values(OrderStatus).find((status) => status === current.status);
    if (!currentStatus) throw new HttpError(500, 'Order has an invalid stored status');
    if (input.status && input.status !== currentStatus && !transitions[currentStatus].includes(input.status)) throw new HttpError(409, `Cannot change status from ${currentStatus.toLowerCase()} to ${input.status.toLowerCase()}`);
    const data = { ...(input.status ? { status: input.status } : {}), ...(input.amount !== undefined ? { amount: input.amount } : {}), ...(input.notes !== undefined ? { notes: input.notes } : {}), ...(input.assignedToId !== undefined ? { assignedToId: input.assignedToId } : {}) };
    if (input.status && input.status !== currentStatus) {
      const changed = await tx.repairOrder.updateMany({ where: { id, status: currentStatus }, data });
      if (changed.count !== 1) throw new HttpError(409, 'Order status changed concurrently; reload and retry');
      await tx.statusHistory.create({ data: { orderId: id, fromStatus: currentStatus, toStatus: input.status, comment: input.comment, actorId: actor.id } });
    } else {
      await tx.repairOrder.update({ where: { id }, data });
    }
    return orderDto(await tx.repairOrder.findUniqueOrThrow({ where: { id }, include: orderDetailsInclude }));
  });
}

async function assertOrderExists(orderId: string) {
  const order = await prisma.repairOrder.findUnique({ where: { id: orderId }, select: { id: true } });
  if (!order) throw new HttpError(404, 'Order not found');
}

async function assertTaskAssignee(assignedToId: string | null | undefined) {
  if (!assignedToId) return;
  const assignee = await prisma.user.findUnique({ where: { id: assignedToId }, select: { id: true, role: true } });
  if (!assignee) throw new HttpError(404, 'Staff member not found');
  if (assignee.role !== Role.ADMIN && assignee.role !== Role.TECHNICIAN) throw new HttpError(400, 'Task assignee must be a staff member');
}

export async function listOrderTasks(orderId: string) {
  await assertOrderExists(orderId);
  const tasks = await prisma.orderTask.findMany({
    where: { orderId },
    orderBy: { createdAt: 'asc' },
    include: { assignedTo: { select: { id: true, name: true, role: true } } },
  });
  return tasks.map(taskDto);
}

export async function createOrderTask(orderId: string, input: { title: string; completed?: boolean; assignedToId?: string | null }) {
  await assertOrderExists(orderId);
  await assertTaskAssignee(input.assignedToId);
  const task = await prisma.orderTask.create({
    data: { orderId, title: input.title, completed: input.completed ?? false, assignedToId: input.assignedToId ?? null },
    include: { assignedTo: { select: { id: true, name: true, role: true } } },
  });
  return taskDto(task);
}

export async function updateOrderTask(orderId: string, taskId: string, input: { title?: string; completed?: boolean; assignedToId?: string | null }) {
  const current = await prisma.orderTask.findFirst({ where: { id: taskId, orderId }, select: { id: true } });
  if (!current) throw new HttpError(404, 'Task not found');
  if (input.assignedToId !== undefined) await assertTaskAssignee(input.assignedToId);
  const task = await prisma.orderTask.update({
    where: { id: taskId },
    data: input,
    include: { assignedTo: { select: { id: true, name: true, role: true } } },
  });
  return taskDto(task);
}

export async function deleteOrderTask(orderId: string, taskId: string) {
  const current = await prisma.orderTask.findFirst({ where: { id: taskId, orderId }, select: { id: true } });
  if (!current) throw new HttpError(404, 'Task not found');
  await prisma.orderTask.delete({ where: { id: taskId } });
  return { id: taskId };
}

export async function publicOrderStatus(number: number, phone: string) {
  const order = await prisma.repairOrder.findFirst({ where: { number, phone }, select: { number: true, device: true, status: true, createdAt: true, updatedAt: true, history: { select: { toStatus: true, createdAt: true, comment: true }, orderBy: { createdAt: 'asc' } } } });
  if (!order) throw new HttpError(404, 'Order not found');
  return { number: order.number, device: order.device, status: order.status.toLowerCase(), createdAt: order.createdAt, updatedAt: order.updatedAt, history: order.history.map((entry) => ({ status: entry.toStatus.toLowerCase(), date: entry.createdAt, comment: entry.comment })) };
}
