import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../src/app';
import { config } from '../src/lib/config';
import { prisma } from '../src/lib/prisma';

vi.mock('../src/lib/prisma', () => ({ prisma: {
  $transaction: vi.fn(),
  repairOrder: { findUnique: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
  statusHistory: { create: vi.fn() },
} }));

const authenticated = () => `Bearer ${jwt.sign({ id: 'staff-1', role: 'TECHNICIAN' }, config.JWT_SECRET)}`;

describe('API', () => {
  beforeEach(() => vi.clearAllMocks());

  it('serves a health check without touching the database', async () => {
    const response = await request(app).get('/healthz');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('requires authentication for order routes', async () => {
    const response = await request(app).get('/api/orders');
    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Authentication required');
  });

  it('validates public lookup inputs before querying the database', async () => {
    const response = await request(app).get('/api/public/orders/123');
    expect(response.status).toBe(400);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('returns a public status only for the matching order number and phone', async () => {
    vi.mocked(prisma.repairOrder.findFirst).mockResolvedValue({
      number: 42, device: 'Phone', status: 'REPAIR', createdAt: new Date('2026-01-01T00:00:00Z'), updatedAt: new Date('2026-01-02T00:00:00Z'),
      history: [{ toStatus: 'REPAIR', createdAt: new Date('2026-01-02T00:00:00Z'), comment: null }],
    } as any);
    const response = await request(app).get('/api/public/orders/42?phone=%2B79990000000');
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ number: 42, device: 'Phone', status: 'repair' });
    expect(prisma.repairOrder.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { number: 42, phone: '+79990000000' } }));
  });

  it('rejects invalid order status transitions', async () => {
    vi.mocked(prisma.$transaction).mockImplementation(async (arg: any) => {
      if (typeof arg === 'function') {
        return arg({
          repairOrder: { findUnique: vi.fn().mockResolvedValue({ id: 'order-1', status: 'ISSUED' }) },
          statusHistory: { create: vi.fn() },
          repairOrderUpdate: vi.fn(),
        } as any);
      }
      return [] as any;
    });
    const response = await request(app).patch('/api/orders/order-1/status').set('Authorization', authenticated()).send({ status: 'repair' });
    expect(response.status).toBe(409);
    expect(response.body.error).toContain('Cannot change status');
  });
});
