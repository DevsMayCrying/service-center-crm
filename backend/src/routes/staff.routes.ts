import { Router } from 'express';
import { asyncHandler } from '../lib/async-handler';
import { Role } from '../lib/domain';
import { authenticate, requireRole } from '../middleware/auth';
import { listStaff } from '../services/staff.service';

export const staffRouter = Router();

staffRouter.use(authenticate, requireRole(Role.ADMIN, Role.TECHNICIAN));
staffRouter.get('/', asyncHandler(async (_req, res) => {
  res.json({ data: await listStaff() });
}));
