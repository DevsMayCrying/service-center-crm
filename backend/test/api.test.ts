import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../src/app';
import { config } from '../src/lib/config';
import { hashPassword } from '../src/lib/password';
import { prisma } from '../src/lib/prisma';

vi.mock('../src/lib/prisma', () => ({ prisma: {
  $transaction: vi.fn(),
  repairOrder: { findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
  orderTask: { findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
  statusHistory: { create: vi.fn() },
  feedback: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn() },
  accountLinkToken: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
  user: {
    create: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), update: vi.fn(),
    updateMany: vi.fn(), count: vi.fn(), delete: vi.fn(), upsert: vi.fn(),
  },
} }));

const authenticated = (id = 'staff-1', role = 'TECHNICIAN') => `Bearer ${jwt.sign({ id, role }, config.JWT_SECRET)}`;

describe('API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.user.findUnique).mockImplementation(async (args: any) => (
      args.where.id === 'staff-1' ? { id: 'staff-1', role: 'TECHNICIAN' } as never : null as never
    ));
  });

  it('serves a health check without touching the database', async () => {
    const response = await request(app).get('/healthz');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('does not force HTTPS for local HTTP requests', async () => {
    const response = await request(app).get('/healthz');
    expect(response.headers['content-security-policy']).not.toContain('upgrade-insecure-requests');
    expect(response.headers['strict-transport-security']).toBeUndefined();
  });

  it('registers a customer with a normalized email and never returns their password hash', async () => {
    vi.mocked(prisma.user.create).mockResolvedValue({
      id: 'customer-1', email: 'new@example.com', name: 'New Customer', phone: null, role: 'CUSTOMER', createdAt: new Date(),
    } as never);
    const response = await request(app).post('/api/auth/register').send({
      email: ' New@Example.com ', name: 'New Customer', password: 'secure-password-1', role: 'ADMIN',
    });
    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({ email: 'new@example.com', role: 'CUSTOMER' });
    expect(response.body.user.passwordHash).toBeUndefined();
    expect(response.body.token).toEqual(expect.any(String));
    expect(prisma.user.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ email: 'new@example.com', role: 'CUSTOMER', passwordHash: expect.any(String) }),
    }));
  });

  it('authenticates with a password hash and returns the signed token', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: 'customer-1', email: 'client@example.com', name: 'Client', phone: null, role: 'CUSTOMER',
      passwordHash: await hashPassword('secure-password-1'), createdAt: new Date(), updatedAt: new Date(),
    } as never);
    const response = await request(app).post('/api/auth/login').send({
      email: 'CLIENT@example.com', password: 'secure-password-1',
    });
    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe('client@example.com');
    expect(response.body.user.passwordHash).toBeUndefined();
    expect(response.body.token).toEqual(expect.any(String));
  });

  it('marks a technician present on login', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: 'technician-1', email: 'tech@example.com', name: 'Technician', phone: null, role: 'TECHNICIAN',
      passwordHash: await hashPassword('secure-password-1'), createdAt: new Date(), updatedAt: new Date(),
    } as never);
    const response = await request(app).post('/api/auth/login').send({
      email: 'tech@example.com', password: 'secure-password-1',
    });
    expect(response.status).toBe(200);
    expect(prisma.user.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'technician-1', role: { in: ['ADMIN', 'TECHNICIAN'] } },
      data: { lastSeenAt: expect.any(Date) },
    }));
  });

  it('rejects invalid credentials without distinguishing an unknown email', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
    const response = await request(app).post('/api/auth/login').send({
      email: 'missing@example.com', password: 'secure-password-1',
    });
    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Неверный email или пароль');
  });

  it('rejects a wrong password for an existing account', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: 'customer-1', email: 'client@example.com', name: 'Client', phone: null, role: 'CUSTOMER',
      passwordHash: await hashPassword('correct-password'), createdAt: new Date(), updatedAt: new Date(),
    } as never);
    const response = await request(app).post('/api/auth/login').send({
      email: 'client@example.com', password: 'incorrect-password',
    });
    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Неверный email или пароль');
  });

  it('requires authentication for order routes', async () => {
    const response = await request(app).get('/api/orders');
    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Authentication required');
  });

  it('lists only admin and technician staff for authenticated staff', async () => {
    vi.mocked(prisma.user.findMany).mockResolvedValue([
      { id: 'tech-1', name: 'Technician', role: 'TECHNICIAN' },
    ] as never);
    const response = await request(app).get('/api/staff').set('Authorization', authenticated());
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [{ id: 'tech-1', name: 'Technician', role: 'TECHNICIAN' }] });
    expect(prisma.user.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { role: { in: ['ADMIN', 'TECHNICIAN'] } },
      select: { id: true, name: true, role: true },
    }));
  });

  it('prevents customers from listing staff', async () => {
    const customerToken = jwt.sign({ id: 'customer-1', role: 'CUSTOMER' }, config.JWT_SECRET);
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ id: 'customer-1', role: 'CUSTOMER' } as never);
    const response = await request(app).get('/api/staff').set('Authorization', `Bearer ${customerToken}`);
    expect(response.status).toBe(403);
    expect(prisma.user.findMany).not.toHaveBeenCalled();
  });

  it('creates checklist tasks and rejects non-staff assignees', async () => {
    vi.mocked(prisma.repairOrder.findUnique).mockResolvedValue({ id: 'order-1' } as never);
    vi.mocked(prisma.user.findUnique).mockImplementation(async ({ where }: any) => (
      where.id === 'staff-1' ? { id: 'staff-1', role: 'TECHNICIAN' } as never : { id: 'customer-1', role: 'CUSTOMER' } as never
    ));
    const invalidAssignee = await request(app).post('/api/orders/order-1/tasks')
      .set('Authorization', authenticated()).send({ title: 'Inspect device', assignedToId: 'customer-1' });
    expect(invalidAssignee.status).toBe(400);

    vi.mocked(prisma.orderTask.create).mockResolvedValue({
      id: 'task-1', title: 'Inspect device', completed: false, assignedToId: null, assignedTo: null,
    } as never);
    const response = await request(app).post('/api/orders/order-1/tasks')
      .set('Authorization', authenticated()).send({ title: 'Inspect device' });
    expect(response.status).toBe(201);
    expect(response.body.data).toEqual({
      id: 'task-1', title: 'Inspect device', completed: false, assignedToId: null, assignee: null,
    });
    expect(prisma.orderTask.create).toHaveBeenCalledWith(expect.objectContaining({
      data: { orderId: 'order-1', title: 'Inspect device', completed: false, assignedToId: null },
    }));
  });

  it('updates and deletes only tasks belonging to the addressed order', async () => {
    vi.mocked(prisma.orderTask.findFirst).mockResolvedValue({ id: 'task-1' } as never);
    vi.mocked(prisma.user.findUnique).mockImplementation(async ({ where }: any) => (
      where.id === 'staff-1' ? { id: 'staff-1', role: 'TECHNICIAN' } as never : { id: 'staff-2', role: 'ADMIN' } as never
    ));
    vi.mocked(prisma.orderTask.update).mockResolvedValue({
      id: 'task-1', title: 'Run diagnostics', completed: true, assignedToId: 'staff-2',
      assignedTo: { id: 'staff-2', name: 'Manager', role: 'ADMIN' },
    } as never);
    const updated = await request(app).patch('/api/orders/order-1/tasks/task-1')
      .set('Authorization', authenticated())
      .send({ title: 'Run diagnostics', completed: true, assignedToId: 'staff-2' });
    expect(updated.status).toBe(200);
    expect(updated.body.data).toMatchObject({
      id: 'task-1', title: 'Run diagnostics', completed: true, assignedToId: 'staff-2',
      assignee: { id: 'staff-2', name: 'Manager', role: 'ADMIN' },
    });
    expect(prisma.orderTask.findFirst).toHaveBeenCalledWith({
      where: { id: 'task-1', orderId: 'order-1' }, select: { id: true },
    });

    vi.mocked(prisma.orderTask.delete).mockResolvedValue({ id: 'task-1' } as never);
    const deleted = await request(app).delete('/api/orders/order-1/tasks/task-1')
      .set('Authorization', authenticated());
    expect(deleted.status).toBe(200);
    expect(deleted.body.data).toEqual({ id: 'task-1' });
  });

  it('validates public lookup inputs before querying the database', async () => {
    const response = await request(app).get('/api/public/orders/123');
    expect(response.status).toBe(400);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('creates a new order from a valid VK public lead', async () => {
    vi.mocked(prisma.user.findFirst).mockResolvedValue(null);
    const tx = {
      repairOrder: {
        findFirst: vi.fn().mockResolvedValue({ number: 1002 }),
        create: vi.fn().mockResolvedValue({ id: 'lead-order-1', number: 1003 }),
      },
      statusHistory: { create: vi.fn().mockResolvedValue({}) },
    };
    vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => callback(tx));

    const response = await request(app).post('/api/public/leads').send({
      name: 'Local Demo Customer',
      phone: '+7 900 000-00-09',
      messenger: 'VK',
      username: '@vkdemo',
      device: 'iPhone 14',
      problem: 'Broken screen',
      privacy: true,
    });

    expect(response.status).toBe(201);
    expect(response.body.data).toEqual({ id: 'lead-order-1', number: 1003, status: 'new' });
    expect(tx.repairOrder.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        number: 1003,
        customerName: 'Local Demo Customer',
        status: 'NEW',
        notes: expect.stringContaining('VK: @vkdemo'),
      }),
    }));
    expect(tx.statusHistory.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ toStatus: 'NEW', comment: 'Заявка принята с сайта' }),
    }));
  });

  it('rejects public leads without privacy consent or a Telegram contact', async () => {
    const withoutConsent = await request(app).post('/api/public/leads').send({
      name: 'Customer', phone: '+7 900 000-00-09', messenger: 'WhatsApp', device: 'Phone', privacy: false,
    });
    const withoutTelegram = await request(app).post('/api/public/leads').send({
      name: 'Customer', phone: '+7 900 000-00-09', messenger: 'Telegram', device: 'Phone', privacy: true,
    });
    expect(withoutConsent.status).toBe(400);
    expect(withoutTelegram.status).toBe(400);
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

  it('lets a customer leave one feedback entry for their issued order', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ id: 'customer-1', role: 'CUSTOMER' } as never);
    vi.mocked(prisma.repairOrder.findUnique).mockResolvedValue({
      id: 'order-1', customerId: 'customer-1', phone: '+7 900 000-00-01', status: 'ISSUED',
    } as never);
    vi.mocked(prisma.feedback.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.feedback.create).mockResolvedValue({
      id: 'feedback-1', orderId: 'order-1', userId: 'customer-1', rating: 5, comment: 'Отлично', createdAt: new Date(),
    } as never);

    const response = await request(app).post('/api/feedback')
      .set('Authorization', authenticated('customer-1', 'CUSTOMER'))
      .send({ orderId: 'order-1', rating: 5, comment: 'Отлично' });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({ orderId: 'order-1', rating: 5, comment: 'Отлично' });
    expect(prisma.feedback.create).toHaveBeenCalledWith({
      data: { orderId: 'order-1', rating: 5, comment: 'Отлично', userId: 'customer-1' },
    });
  });

  it('prevents another account from consuming an order-link token', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ id: 'customer-1', role: 'CUSTOMER' } as never);
    const transaction = {
      accountLinkToken: {
        findUnique: vi.fn().mockResolvedValue({
          userId: 'customer-2', usedAt: null, expiresAt: new Date(Date.now() + 60_000),
          order: { id: 'order-1', phone: '+7 900 000-00-01', customerId: null },
        }),
        update: vi.fn(),
      },
      user: { findUnique: vi.fn() },
      repairOrder: { update: vi.fn() },
    };
    vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => callback(transaction));

    const response = await request(app).post('/api/links/consume')
      .set('Authorization', authenticated('customer-1', 'CUSTOMER'))
      .send({ token: '0123456789abcdef' });

    expect(response.status).toBe(403);
    expect(transaction.user.findUnique).not.toHaveBeenCalled();
    expect(transaction.repairOrder.update).not.toHaveBeenCalled();
  });

  it('saves the verified order phone on an account that has no phone yet', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ id: 'customer-1', role: 'CUSTOMER' } as never);
    const transaction = {
      accountLinkToken: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'link-1', userId: 'customer-1', orderId: 'order-1', usedAt: null,
          expiresAt: new Date(Date.now() + 60_000),
          order: { id: 'order-1', phone: '+7 900 000-00-01', customerId: null },
        }),
        update: vi.fn(),
      },
      user: {
        findUnique: vi.fn().mockResolvedValue({ id: 'customer-1', phone: null }),
        update: vi.fn(),
      },
      repairOrder: { update: vi.fn() },
    };
    vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => callback(transaction));

    const response = await request(app).post('/api/links/consume')
      .set('Authorization', authenticated('customer-1', 'CUSTOMER'))
      .send({ token: '0123456789abcdef' });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ linked: true, orderId: 'order-1', phone: '+7 900 000-00-01' });
    expect(transaction.user.update).toHaveBeenCalledWith({
      where: { id: 'customer-1' }, data: { phone: '+7 900 000-00-01' },
    });
    expect(transaction.repairOrder.update).toHaveBeenCalledWith({
      where: { id: 'order-1' }, data: { customerId: 'customer-1' },
    });
  });

  it('reports staff presence and marks staff offline at logout', async () => {
    const heartbeat = await request(app).post('/api/auth/presence').set('Authorization', authenticated());
    expect(heartbeat.status).toBe(204);
    expect(prisma.user.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'staff-1', role: { in: ['ADMIN', 'TECHNICIAN'] } },
      data: { lastSeenAt: expect.any(Date) },
    }));

    vi.mocked(prisma.user.updateMany).mockClear();
    const logout = await request(app).post('/api/auth/logout').set('Authorization', authenticated());
    expect(logout.status).toBe(204);
    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: { id: 'staff-1', role: { in: ['ADMIN', 'TECHNICIAN'] } },
      data: { lastSeenAt: null },
    });
  });

  it('returns computed staff status and customer rows without staff presence', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ id: 'admin-1', role: 'ADMIN' } as never);
    vi.mocked(prisma.user.findMany).mockResolvedValue([
      { id: 'active', name: 'Active', email: 'active@example.com', role: 'TECHNICIAN', phone: null, createdAt: new Date(), isOnVacation: false, lastSeenAt: new Date() },
      { id: 'inactive', name: 'Inactive', email: 'inactive@example.com', role: 'TECHNICIAN', phone: null, createdAt: new Date(), isOnVacation: false, lastSeenAt: new Date(Date.now() - 120_000) },
      { id: 'vacation', name: 'Vacation', email: 'vacation@example.com', role: 'ADMIN', phone: null, createdAt: new Date(), isOnVacation: true, lastSeenAt: new Date() },
      { id: 'customer', name: 'Customer', email: 'customer@example.com', role: 'CUSTOMER', phone: null, createdAt: new Date(), isOnVacation: false, lastSeenAt: null },
    ] as never);

    const response = await request(app).get('/api/users').set('Authorization', authenticated('admin-1', 'ADMIN'));
    expect(response.status).toBe(200);
    expect(response.body.data.map((user: { status: string | null }) => user.status)).toEqual([
      'ACTIVE', 'INACTIVE', 'VACATION', null,
    ]);
  });

  it('updates vacation status and protects the current and last administrator from deletion', async () => {
    vi.mocked(prisma.user.findUnique).mockImplementation(async ({ where }: any) => (
      where.id === 'admin-1' ? { id: 'admin-1', role: 'ADMIN' } as never : { id: where.id, role: 'TECHNICIAN' } as never
    ));
    vi.mocked(prisma.user.update).mockResolvedValue({
      id: 'tech-1', name: 'Technician', email: 'tech@example.com', role: 'TECHNICIAN', phone: null,
      createdAt: new Date(), isOnVacation: true, lastSeenAt: null,
    } as never);

    const vacation = await request(app).patch('/api/users/tech-1/status')
      .set('Authorization', authenticated('admin-1', 'ADMIN')).send({ status: 'VACATION' });
    expect(vacation.status).toBe(200);
    expect(vacation.body.data.status).toBe('VACATION');
    expect(prisma.user.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'tech-1' }, data: { isOnVacation: true },
    }));

    const selfDelete = await request(app).delete('/api/users/admin-1').set('Authorization', authenticated('admin-1', 'ADMIN'));
    expect(selfDelete.status).toBe(400);

    const transactionUser = {
      findUnique: vi.fn().mockResolvedValue({ id: 'admin-2', role: 'ADMIN' }),
      count: vi.fn().mockResolvedValue(1),
      delete: vi.fn(),
    };
    vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => callback({ user: transactionUser }));
    const lastAdminDelete = await request(app).delete('/api/users/admin-2').set('Authorization', authenticated('admin-1', 'ADMIN'));
    expect(lastAdminDelete.status).toBe(409);
    expect(transactionUser.delete).not.toHaveBeenCalled();
  });

  it('deletes a selected user after confirmation is handled by the client', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ id: 'admin-1', role: 'ADMIN' } as never);
    const transactionUser = {
      findUnique: vi.fn().mockResolvedValue({ id: 'tech-1', role: 'TECHNICIAN' }),
      count: vi.fn(),
      delete: vi.fn().mockResolvedValue({ id: 'tech-1' }),
    };
    vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => callback({ user: transactionUser }));

    const response = await request(app).delete('/api/users/tech-1').set('Authorization', authenticated('admin-1', 'ADMIN'));
    expect(response.status).toBe(204);
    expect(transactionUser.delete).toHaveBeenCalledWith({ where: { id: 'tech-1' } });
  });

  it('rejects a protected request when its account was deleted', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
    const response = await request(app).get('/api/orders').set('Authorization', authenticated());
    expect(response.status).toBe(401);
  });
});
