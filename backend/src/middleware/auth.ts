import type { Request, Response, NextFunction, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { Role, type Role as UserRole } from '../lib/domain';
import { config } from '../lib/config';
import { HttpError } from '../lib/errors';
import { prisma } from '../lib/prisma';

export interface AuthUser {
  id: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request { user?: AuthUser }
  }
}

export const authenticate: RequestHandler = (req: Request, _res: Response, next: NextFunction) => {
  const bearer = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : undefined;
  const token = req.cookies?.access_token ?? bearer;
  if (!token) return next(new HttpError(401, 'Authentication required'));
  try {
    const decoded = jwt.verify(token, config.JWT_SECRET);
    if (typeof decoded !== 'object' || typeof decoded.id !== 'string' || !isRole(decoded.role)) {
      return next(new HttpError(401, 'Invalid or expired token'));
    }
    void prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, role: true },
    }).then((user) => {
      if (!user || !isRole(user.role) || user.role !== decoded.role) {
        next(new HttpError(401, 'Invalid or expired token'));
        return;
      }
      req.user = { id: user.id, role: user.role };
      next();
    }).catch(next);
  } catch {
    next(new HttpError(401, 'Invalid or expired token'));
  }
};

export const authenticateOptional: RequestHandler = (req: Request, _res: Response, next: NextFunction) => {
  const bearer = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : undefined;
  const token = req.cookies?.access_token ?? bearer;
  if (!token) {
    next();
    return;
  }
  try {
    const decoded = jwt.verify(token, config.JWT_SECRET);
    if (typeof decoded === 'object' && typeof decoded.id === 'string' && isRole(decoded.role)) {
      req.user = { id: decoded.id, role: decoded.role };
    }
  } catch (error) {
    if (!(error instanceof jwt.JsonWebTokenError)) {
      next(error);
      return;
    }
  }
  next();
};

function isRole(value: unknown): value is UserRole {
  return value === Role.ADMIN || value === Role.TECHNICIAN || value === Role.CUSTOMER;
}

export const requireRole = (...roles: UserRole[]): RequestHandler => (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, 'Authentication required'));
  if (!roles.includes(req.user.role)) return next(new HttpError(403, 'Insufficient permissions'));
  next();
};
