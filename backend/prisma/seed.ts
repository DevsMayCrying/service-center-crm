import { Role } from '@prisma/client';
import { prisma } from '../src/lib/prisma';

async function main() {
  const telegramId = process.env.SEED_ADMIN_TELEGRAM_ID;
  if (!telegramId) {
    console.info('SEED_ADMIN_TELEGRAM_ID not set; no admin user seeded.');
    return;
  }
  await prisma.user.upsert({
    where: { telegramId },
    create: { telegramId, name: process.env.SEED_ADMIN_NAME ?? 'Administrator', role: Role.ADMIN },
    update: { role: Role.ADMIN },
  });
  console.info(`Admin user ${telegramId} is ready.`);
}

main().catch((error: unknown) => { console.error(error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
