import jwt from 'jsonwebtoken';
import { config } from '../lib/config';
import { Role } from '../lib/domain';
import { HttpError } from '../lib/errors';
import { hashPassword, verifyPassword } from '../lib/password';
import { prisma } from '../lib/prisma';

const userFields = { id: true, email: true, name: true, phone: true, role: true, createdAt: true } as const;

function issueToken(user: { id: string; role: string }) {
  return jwt.sign({ id: user.id, role: user.role }, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export async function registerWithEmail(input: { email: string; password: string; name: string; phone?: string }) {
  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      name: input.name,
      phone: input.phone,
      role: Role.CUSTOMER,
    },
    select: userFields,
  });
  return { user, token: issueToken(user) };
}

export async function loginWithEmail(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new HttpError(401, 'Неверный email или пароль');
  }
  if (user.role === Role.ADMIN || user.role === Role.TECHNICIAN) {
    await prisma.user.updateMany({
      where: { id: user.id, role: { in: [Role.ADMIN, Role.TECHNICIAN] } },
      data: { lastSeenAt: new Date() },
    });
  }
  const safeUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
  };
  return { user: safeUser, token: issueToken(user) };
}

export async function getCurrentUser(id: string) {
  const user = await prisma.user.findUnique({ where: { id }, select: userFields });
  if (!user) throw new HttpError(401, 'User no longer exists');
  return user;
}
