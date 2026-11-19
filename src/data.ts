import type { ServiceOrder } from './types'
export const orders: ServiceOrder[] = [
  { id: 'SR-2401', customer: 'Иван Петров', device: 'iPhone 13', issue: 'Замена дисплея', status: 'В работе', date: '2026-11-18', price: 12500 },
  { id: 'SR-2400', customer: 'Анна Смирнова', device: 'Samsung Galaxy S22', issue: 'Не держит заряд', status: 'Ожидает запчасть', date: '2026-11-17', price: 6800 },
  { id: 'SR-2399', customer: 'Михаил Орлов', device: 'Xiaomi Redmi Note 12', issue: 'Диагностика', status: 'Готов', date: '2026-11-16', price: 3200 },
]
export const clients = [
  { id: 'c1', name: 'Иван Петров', phone: '+7 900 123-45-67', orders: 4 },
  { id: 'c2', name: 'Анна Смирнова', phone: '+7 901 234-56-78', orders: 2 },
  { id: 'c3', name: 'Михаил Орлов', phone: '+7 902 345-67-89', orders: 1 },
]
