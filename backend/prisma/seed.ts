import { config } from '../src/lib/config';
import { OrderStatus, Role, StockTransactionType } from '../src/lib/domain';
import { hashPassword } from '../src/lib/password';
import { prisma } from '../src/lib/prisma';

async function seedDemoUser(input: { email: string; password: string; name: string; role: string; phone?: string }) {
  const passwordHash = await hashPassword(input.password);
  return prisma.user.upsert({
    where: { email: input.email },
    create: { email: input.email, passwordHash, name: input.name, role: input.role, phone: input.phone },
    update: {},
    select: { id: true, email: true, name: true, phone: true, role: true },
  });
}

async function seedOrder(input: { number: number; customerId: string; customerName: string; phone: string; device: string; issue: string; status: string; amount: number }) {
  const order = await prisma.repairOrder.upsert({
    where: { number: input.number },
    create: input,
    update: {},
  });
  const historyCount = await prisma.statusHistory.count({ where: { orderId: order.id } });
  if (historyCount === 0) {
    await prisma.statusHistory.create({ data: { orderId: order.id, toStatus: OrderStatus.NEW, comment: 'Заявка принята' } });
    if (input.status !== OrderStatus.NEW) {
      await prisma.statusHistory.create({ data: { orderId: order.id, fromStatus: OrderStatus.NEW, toStatus: input.status, comment: 'Обновлён статус заявки' } });
    }
  }
  return order;
}

async function main() {
  const admin = await seedDemoUser({ email: config.DEMO_ADMIN_EMAIL, password: config.DEMO_ADMIN_PASSWORD, name: 'Администратор', role: Role.ADMIN });
  const technician = await seedDemoUser({ email: config.DEMO_TECHNICIAN_EMAIL, password: config.DEMO_TECHNICIAN_PASSWORD, name: 'Алексей Иванов', role: Role.TECHNICIAN });
  const customerPhone = '+7 900 000 00 01';
  const customer = await seedDemoUser({ email: config.DEMO_CUSTOMER_EMAIL, password: config.DEMO_CUSTOMER_PASSWORD, name: 'Анна Смирнова', role: Role.CUSTOMER, phone: customerPhone });

  const firstOrder = await seedOrder({ number: 1001, customerId: customer.id, customerName: customer.name, phone: customerPhone, device: 'iPhone 13', issue: 'Разбит экран', status: OrderStatus.DIAGNOSTICS, amount: 12500 });
  const secondOrder = await seedOrder({ number: 1002, customerId: customer.id, customerName: customer.name, phone: customerPhone, device: 'MacBook Air M1', issue: 'Не заряжается', status: OrderStatus.REPAIR, amount: 8900 });
  await prisma.repairOrder.updateMany({ where: { id: firstOrder.id, assignedToId: null }, data: { assignedToId: technician.id } });
  await prisma.repairOrder.updateMany({ where: { id: secondOrder.id, assignedToId: null }, data: { assignedToId: technician.id } });

  const demoTasks = [
    { orderId: firstOrder.id, title: 'Согласовать стоимость с клиентом', completed: true },
    { orderId: firstOrder.id, title: 'Проверить дисплейный модуль', completed: false },
    { orderId: secondOrder.id, title: 'Провести диагностику цепи питания', completed: true },
    { orderId: secondOrder.id, title: 'Заказать разъём питания', completed: false },
  ];
  for (const task of demoTasks) {
    if (!(await prisma.orderTask.findFirst({ where: { orderId: task.orderId, title: task.title }, select: { id: true } }))) {
      await prisma.orderTask.create({ data: { ...task, assignedToId: technician.id } });
    }
  }

  const deviceTypes = [
    { name: 'Смартфоны', category: 'Мобильные устройства', sortOrder: 10 },
    { name: 'Планшеты', category: 'Мобильные устройства', sortOrder: 20 },
    { name: 'Apple Watch', category: 'Носимые устройства', sortOrder: 30 },
    { name: 'Ноутбуки', category: 'Компьютеры', sortOrder: 40 },
    { name: 'Компьютеры', category: 'Компьютеры', sortOrder: 50 },
  ];
  for (const deviceType of deviceTypes) {
    await prisma.deviceType.upsert({ where: { name: deviceType.name }, create: deviceType, update: deviceType });
  }

  const smartphone = await prisma.deviceType.findUnique({ where: { name: 'Смартфоны' } });
  const laptop = await prisma.deviceType.findUnique({ where: { name: 'Ноутбуки' } });
  const tablet = await prisma.deviceType.findUnique({ where: { name: 'Планшеты' } });
  const watch = await prisma.deviceType.findUnique({ where: { name: 'Apple Watch' } });

  const repairServices = [
    { name: 'Замена дисплейного модуля', description: 'Замена разбитого экрана с диагностикой датчиков и камер', price: 8500, duration: 120, deviceTypeId: smartphone?.id ?? null },
    { name: 'Замена аккумулятора', description: 'Диагностика и замена аккумулятора с проверкой циклов', price: 3900, duration: 90, deviceTypeId: smartphone?.id ?? null },
    { name: 'Ремонт разъёма питания', description: 'Чистка или замена разъёма зарядки', price: 4500, duration: 180, deviceTypeId: laptop?.id ?? null },
    { name: 'Замена матрицы', description: 'Установка совместимой матрицы и проверка подсветки', price: 12500, duration: 240, deviceTypeId: laptop?.id ?? null },
    { name: 'Замена стекла планшета', description: 'Разделение стекла и дисплейного модуля с сохранением функциональных узлов', price: 9800, duration: 240, deviceTypeId: tablet?.id ?? null },
    { name: 'Замена аккумулятора Apple Watch', description: 'Замена аккумулятора с тестом датчиков здоровья', price: 6900, duration: 150, deviceTypeId: watch?.id ?? null },
    { name: 'Диагностика неисправности', description: 'Комплексная проверка питания, цепей и программной части', price: 0, duration: 60, deviceTypeId: null },
  ];
  for (const service of repairServices) {
    const existing = await prisma.repairService.findFirst({ where: { name: service.name, ...(service.deviceTypeId ? { deviceTypeId: service.deviceTypeId } : { deviceTypeId: null }) } });
    if (!existing) await prisma.repairService.create({ data: service });
  }

  const suppliers = [
    { name: 'ElectroParts', phone: '+7 495 100-20-30', email: 'sales@electroparts.local', address: 'Москва, складской терминал №1' },
    { name: 'МобилСвязь', phone: '+7 812 200-30-40', email: 'zakup@mobilsvyaz.local', address: 'Санкт-Петербург, пр. Энергетиков, 18' },
    { name: 'TechCom Distribution', phone: '+7 831 300-40-50', email: 'info@techcom.local', address: 'Нижний Новгород, ул. Родионова, 192' },
  ];
  for (const supplier of suppliers) {
    await prisma.supplier.upsert({ where: { name: supplier.name }, create: supplier, update: supplier });
  }

  const electroParts = await prisma.supplier.findUnique({ where: { name: 'ElectroParts' } });
  const mobilSvyaz = await prisma.supplier.findUnique({ where: { name: 'МобилСвязь' } });
  const parts = [
    { sku: 'DSP-IP13-ORG', name: 'Дисплей iPhone 13', description: 'Оригинальный дисплейный модуль', unit: 'шт.', price: 8500, supplierId: electroParts?.id ?? null },
    { sku: 'BAT-IP13-HC', name: 'Аккумулятор iPhone 13', description: 'Аккумулятор повышенной ёмкости', unit: 'шт.', price: 3200, supplierId: mobilSvyaz?.id ?? null },
    { sku: 'CAM-IP13-MAIN', name: 'Основная камера iPhone 13', description: '12 Мп модуль основной камеры', unit: 'шт.', price: 4700, supplierId: electroParts?.id ?? null },
    { sku: 'CN-MBA-M1', name: 'Разъём питания MacBook Air M1', description: 'DC-in / разъём на плату', unit: 'шт.', price: 3600, supplierId: mobilSvyaz?.id ?? null },
    { sku: 'LCD-MBP-A2338', name: 'Матрица MacBook Pro 13 A2338', description: 'Retina 2560×1600', unit: 'шт.', price: 17500, supplierId: electroParts?.id ?? null },
  ];
  for (const part of parts) {
    await prisma.sparePart.upsert({ where: { sku: part.sku }, create: part, update: part });
  }

  await prisma.inventoryItem.upsert({
    where: { sku: 'DEMO-DISPLAY-01' },
    create: { sku: 'DEMO-DISPLAY-01', name: 'Дисплей iPhone 13', quantity: 4, minQuantity: 2, price: 8500 },
    update: { name: 'Дисплей iPhone 13', minQuantity: 2, price: 8500 },
  });
  await prisma.inventoryItem.upsert({
    where: { sku: 'DEMO-BATTERY-01' },
    create: { sku: 'DEMO-BATTERY-01', name: 'Аккумулятор универсальный', quantity: 1, minQuantity: 3, price: 3200 },
    update: { name: 'Аккумулятор универсальный', minQuantity: 3, price: 3200 },
  });
  const items = await prisma.inventoryItem.findMany({ where: { sku: { in: ['DEMO-DISPLAY-01', 'DEMO-BATTERY-01'] } } });
  for (const item of items) {
    if (await prisma.stockTransaction.count({ where: { itemId: item.id } }) === 0 && item.quantity > 0) {
      await prisma.stockTransaction.create({ data: { itemId: item.id, type: StockTransactionType.IN, quantity: item.quantity, note: 'Начальный остаток' } });
    }
  }

  console.info('Demo accounts are ready:');
  console.info(`Admin: ${admin.email}`);
  console.info(`Technician: ${technician.email}`);
  console.info(`Customer: ${customer.email}`);
}

main().catch((error: unknown) => { console.error(error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
