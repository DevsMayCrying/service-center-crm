import { createHmac, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { adminTelegramIds, config } from '../lib/config';
import { HttpError } from '../lib/errors';
import { prisma } from '../lib/prisma';

interface TelegramUser { id: number; first_name: string; last_name?: string; username?: string; photo_url?: string; }

export function verifyTelegramPayload(payload: TelegramUser & { auth_date: number; hash: string }): TelegramUser {
  if (!config.TELEGRAM_BOT_TOKEN) throw new HttpError(503, 'Telegram authentication is not configured');
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(payload.auth_date) || payload.auth_date > now + 30 || now - payload.auth_date > 86400) {
    throw new HttpError(401, 'Telegram authentication data expired');
  }
  const fields = ['id', 'first_name', 'last_name', 'username', 'photo_url', 'auth_date'] as const;
  const dataCheckString = fields
    .filter((key) => payload[key] !== undefined)
    .sort()
    .map((key) => `${key}=${payload[key]}`)
    .join('\n');
  const secret = createHmac('sha256', config.TELEGRAM_BOT_TOKEN).digest();
  const expected = createHmac('sha256', secret).update(dataCheckString).digest('hex');
  const actual = Buffer.from(payload.hash, 'hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  if (actual.length !== expectedBuffer.length || !timingSafeEqual(actual, expectedBuffer)) throw new HttpError(401, 'Invalid Telegram authentication data');
  return payload;
}

export function verifyTelegramInitData(initData: string): TelegramUser {
  if (!config.TELEGRAM_BOT_TOKEN) throw new HttpError(503, 'Telegram authentication is not configured');
  const params = new URLSearchParams(initData);
  const receivedHash = params.get('hash');
  const authDate = Number(params.get('auth_date'));
  if (!receivedHash || !Number.isFinite(authDate)) throw new HttpError(401, 'Invalid Telegram authentication data');
  const now = Math.floor(Date.now() / 1000);
  if (authDate > now + 30 || now - authDate > 86400) throw new HttpError(401, 'Telegram authentication data expired');
  params.delete('hash');
  const dataCheckString = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}=${value}`).join('\n');
  const secretKey = createHmac('sha256', 'WebAppData').update(config.TELEGRAM_BOT_TOKEN).digest();
  const expected = createHmac('sha256', secretKey).update(dataCheckString).digest();
  let actual: Buffer;
  try { actual = Buffer.from(receivedHash, 'hex'); } catch { throw new HttpError(401, 'Invalid Telegram authentication data'); }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new HttpError(401, 'Invalid Telegram authentication data');
  let user: TelegramUser;
  try { user = JSON.parse(params.get('user') ?? '') as TelegramUser; } catch { throw new HttpError(401, 'Invalid Telegram user data'); }
  if (!Number.isSafeInteger(user.id) || !user.first_name) throw new HttpError(401, 'Invalid Telegram user data');
  return user;
}

export async function loginWithTelegram(initData: string) {
  const telegram = verifyTelegramInitData(initData);
  const telegramId = String(telegram.id);
  const name = [telegram.first_name, telegram.last_name].filter(Boolean).join(' ');
  const role = adminTelegramIds.has(telegramId) ? Role.ADMIN : undefined;
  const user = await prisma.user.upsert({
    where: { telegramId },
    create: { telegramId, name, username: telegram.username, ...(role ? { role } : {}) },
    update: { name, username: telegram.username, ...(role ? { role } : {}) },
    select: { id: true, telegramId: true, name: true, username: true, phone: true, role: true, createdAt: true },
  });
  const token = jwt.sign({ id: user.id, role: user.role, telegramId }, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] });
  return { user, token };
}

export async function loginTelegramPayload(payload: TelegramUser & { auth_date: number; hash: string }) {
  const telegram = verifyTelegramPayload(payload);
  return loginTelegramUser(telegram);
}

async function loginTelegramUser(telegram: TelegramUser) {
  const telegramId = String(telegram.id);
  const name = [telegram.first_name, telegram.last_name].filter(Boolean).join(' ');
  const role = adminTelegramIds.has(telegramId) ? Role.ADMIN : undefined;
  const user = await prisma.user.upsert({
    where: { telegramId },
    create: { telegramId, name, username: telegram.username, ...(role ? { role } : {}) },
    update: { name, username: telegram.username, ...(role ? { role } : {}) },
    select: { id: true, telegramId: true, name: true, username: true, phone: true, role: true, createdAt: true },
  });
  const token = jwt.sign({ id: user.id, role: user.role, telegramId }, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] });
  return { user, token };
}

export async function getCurrentUser(id: string) {
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, telegramId: true, name: true, username: true, phone: true, role: true, createdAt: true } });
  if (!user) throw new HttpError(401, 'User no longer exists');
  return user;
}
