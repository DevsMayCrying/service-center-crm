import type { OrderStatus } from '../types'

export const orderStatuses: Array<{ value: OrderStatus; label: string }> = [
  { value: 'new', label: 'Новый' },
  { value: 'diagnostics', label: 'Диагностика' },
  { value: 'repair', label: 'В ремонте' },
  { value: 'ready', label: 'Готов к выдаче' },
  { value: 'issued', label: 'Выдан' },
  { value: 'cancelled', label: 'Отменён' },
]

const nextStatuses: Record<OrderStatus, OrderStatus[]> = {
  new: ['diagnostics', 'cancelled'],
  diagnostics: ['repair', 'ready', 'cancelled'],
  repair: ['ready', 'cancelled'],
  ready: ['repair', 'issued'],
  issued: [],
  cancelled: [],
}

export function statusLabel(status: OrderStatus) {
  return orderStatuses.find((item) => item.value === status)?.label ?? status
}

export function allowedNextStatuses(status: OrderStatus) {
  return nextStatuses[status]
}

export function initialAndCurrentStatuses(status: OrderStatus) {
  return [status, ...allowedNextStatuses(status)]
}
