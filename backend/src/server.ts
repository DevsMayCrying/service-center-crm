import { app } from './app';
import { config } from './lib/config';
import { logger } from './lib/logger';
import { prisma } from './lib/prisma';

const server = app.listen(config.PORT, config.HOST, () => logger.info({ host: config.HOST, port: config.PORT }, 'ServicePhone API listening'));

const shutdown = (signal: string) => {
  logger.info({ signal }, 'Shutting down');
  server.close(() => { void prisma.$disconnect().finally(() => process.exit(0)); });
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
