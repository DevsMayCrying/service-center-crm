import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../lib/async-handler';
import { HttpError } from '../lib/errors';
import { validate } from '../lib/validation';
import { authenticate, requireRole } from '../middleware/auth';
import { Role } from '../lib/domain';
import { hashPassword } from '../lib/password';
import { prisma } from '../lib/prisma';

export const usersRouter = Router();
usersRouter.use(authenticate, requireRole(Role.ADMIN));

const presenceWindowMs = 90_000;

function toUserSummary(user: {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string | null;
  createdAt: Date;
  isOnVacation: boolean;
  lastSeenAt: Date | null;
}) {
  let status: 'ACTIVE' | 'INACTIVE' | 'VACATION' | null = null;
  if (user.role !== Role.CUSTOMER) {
    const presenceAge = user.lastSeenAt ? Date.now() - user.lastSeenAt.getTime() : Number.POSITIVE_INFINITY;
    status = user.isOnVacation ? 'VACATION' : presenceAge >= 0 && presenceAge <= presenceWindowMs ? 'ACTIVE' : 'INACTIVE';
  }
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    createdAt: user.createdAt,
    status,
  };
}

usersRouter.get('/', asyncHandler(async (_req, res) => {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'asc' },
    select: { id: true, name: true, email: true, role: true, phone: true, createdAt: true, isOnVacation: true, lastSeenAt: true },
  });
  res.json({ data: users.map(toUserSummary) });
}));

usersRouter.post('/', validate(z.object({ body: z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  phone: z.string().trim().max(32).optional(),
  role: z.enum(['ADMIN', 'TECHNICIAN', 'CUSTOMER']).default('CUSTOMER'),
  password: z.string().min(8).max(128).optional(),
}) })), asyncHandler(async (req, res) => {
  const passwordHash = await hashPassword(req.body.password ?? 'Service12345');
  const user = await prisma.user.create({
    data: {
      name: req.body.name,
      email: req.body.email,
      phone: req.body.phone,
      role: req.body.role,
      passwordHash,
    },
    select: { id: true, name: true, email: true, role: true, phone: true, createdAt: true, isOnVacation: true, lastSeenAt: true },
  });
  res.status(201).json({ data: toUserSummary(user) });
}));

usersRouter.patch('/:id/status', validate(z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({ status: z.enum(['VACATION', 'AUTO']) }),
})), asyncHandler(async (req, res) => {
  const id = String(req.params.id);
  const existingUser = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  if (!existingUser) throw new HttpError(404, 'User not found');
  if (existingUser.role === Role.CUSTOMER) throw new HttpError(400, 'Customer status cannot be changed');

  const user = await prisma.user.update({
    where: { id },
    data: { isOnVacation: req.body.status === 'VACATION' },
    select: { id: true, name: true, email: true, role: true, phone: true, createdAt: true, isOnVacation: true, lastSeenAt: true },
  });
  res.json({ data: toUserSummary(user) });
}));

usersRouter.patch('/:id', validate(z.object({ params: z.object({ id: z.string().min(1) }), body: z.object({
  name: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().max(32).nullable().optional(),
  role: z.enum(['ADMIN', 'TECHNICIAN', 'CUSTOMER']).optional(),
}).refine((body) => Object.keys(body).length > 0) })), asyncHandler(async (req, res) => {
  const user = await prisma.user.update({
    where: { id: String(req.params.id) },
    data: req.body,
    select: { id: true, name: true, email: true, role: true, phone: true, createdAt: true, isOnVacation: true, lastSeenAt: true },
  });
  res.json({ data: toUserSummary(user) });
}));

usersRouter.delete('/:id', validate(z.object({ params: z.object({ id: z.string().min(1) }) })), asyncHandler(async (req, res) => {
  const id = String(req.params.id);
  if (req.user?.id === id) throw new HttpError(400, 'You cannot delete your own account');

  await prisma.$transaction(async (transaction) => {
    const user = await transaction.user.findUnique({ where: { id }, select: { id: true, role: true } });
    if (!user) throw new HttpError(404, 'User not found');
    if (user.role === Role.ADMIN) {
      const administratorCount = await transaction.user.count({ where: { role: Role.ADMIN } });
      if (administratorCount <= 1) throw new HttpError(409, 'Cannot delete the last administrator');
    }
    await transaction.user.delete({ where: { id } });
  });
  res.status(204).end();
}));
