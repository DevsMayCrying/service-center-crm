import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  HOST: z.string().default('127.0.0.1'),
  DATABASE_URL: z.string().default('file:../data/servicephone.db'),
  JWT_SECRET: z.string().min(32).default('development-secret-change-this-before-production-12345'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  COOKIE_SECURE: z.string().default('false'),
  SERVE_FRONTEND: z.string().default('false'),
  DEMO_ADMIN_EMAIL: z.string().email().default('admin@servicephone.local'),
  DEMO_ADMIN_PASSWORD: z.string().min(8).default('Admin12345'),
  DEMO_TECHNICIAN_EMAIL: z.string().email().default('master@servicephone.local'),
  DEMO_TECHNICIAN_PASSWORD: z.string().min(8).default('Master12345'),
  DEMO_CUSTOMER_EMAIL: z.string().email().default('client@servicephone.local'),
  DEMO_CUSTOMER_PASSWORD: z.string().min(8).default('Client12345'),
});

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}

export const config = envSchema.parse(process.env);
