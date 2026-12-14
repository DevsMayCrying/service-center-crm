import express from 'express';
import { resolve } from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import pinoHttp from 'pino-http';
import { config } from './lib/config';
import { logger } from './lib/logger';
import { errorHandler } from './lib/errors';
import { mutationLog } from './middleware/mutation-log';
import { authRouter } from './routes/auth.routes';
import { ordersRouter } from './routes/orders.routes';
import { stockRouter } from './routes/stock.routes';
import { feedbackRouter } from './routes/feedback.routes';
import { linksRouter } from './routes/links.routes';
import { publicRouter } from './routes/public.routes';
import { catalogsRouter } from './routes/catalogs.routes';
import { usersRouter } from './routes/users.routes';
import { staffRouter } from './routes/staff.routes';

export const app = express();
const origins = config.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean);
app.disable('x-powered-by');
app.use(helmet({
  strictTransportSecurity: config.NODE_ENV === 'production' ? undefined : false,
  contentSecurityPolicy: {
    directives: {
      upgradeInsecureRequests: config.NODE_ENV === 'production' ? [] : null,
    },
  },
}));
app.use(cors({ origin: origins, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(pinoHttp({ logger, serializers: { req: (req) => ({ method: req.method, url: req.url?.split('?')[0], remoteAddress: req.remoteAddress }) }, autoLogging: { ignore: (req) => req.url === '/healthz' } }));
app.use(mutationLog);
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }));
app.get(['/healthz', '/api/health'], (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/staff', staffRouter);
app.use('/api/stock', stockRouter);
app.use('/api/feedback', feedbackRouter);
app.use('/api/links', linksRouter);
app.use('/api/public', publicRouter);
app.use('/api/catalogs', catalogsRouter);
app.use('/api/users', usersRouter);
if (config.SERVE_FRONTEND === 'true') {
  const frontendDirectory = resolve(process.cwd(), '../dist');
  app.use(express.static(frontendDirectory));
  app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(resolve(frontendDirectory, 'index.html')));
}
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
app.use(errorHandler);
