import type { RequestHandler } from 'express';
import { logger } from '../lib/logger';

export const mutationLog: RequestHandler = (req, res, next) => {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  res.on('finish', () => logger.info({ event: 'mutation', method: req.method, path: req.path, statusCode: res.statusCode, userId: req.user?.id }, 'API mutation'));
  next();
};
