import { Role } from '../lib/domain';
import { prisma } from '../lib/prisma';

export async function listStaff() {
  const staff = await prisma.user.findMany({
    where: { role: { in: [Role.ADMIN, Role.TECHNICIAN] } },
    select: { id: true, name: true, role: true },
    orderBy: { name: 'asc' },
  });
  return staff;
}
