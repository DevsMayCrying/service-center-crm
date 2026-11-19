import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().default('postgresql://servicephone:servicephone@localhost:5432/servicephone?schema=public'),
  JWT_SECRET: z.string().min(32).default('development-secret-change-this-before-production-12345'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  TELEGRAM_BOT_TOKEN: z.string().optional().default(''),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  COOKIE_SECURE: z.string().default('false'),
  ADMIN_TELEGRAM_IDS: z.string().default(''),
});

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}

export const config = envSchema.parse(process.env);
export const adminTelegramIds = new Set(config.ADMIN_TELEGRAM_IDS.split(',').map((id) => id.trim()).filter(Boolean));
