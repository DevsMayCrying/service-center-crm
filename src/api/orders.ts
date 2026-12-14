import { api } from './client'
import type { OrderStatus, OrderTask, ServiceOrder, StaffMember } from '../types'

interface OrderListResponse {
  data: ServiceOrder[]
  pagination: { page: number; limit: number; total: number; pages: number }
}

export async function listOrders(search?: string, page = 1) {
  const { data } = await api.get<OrderListResponse>('/orders', { params: { limit: 100, page, search } })
  return data
}

export async function listAllOrders() {
  const firstPage = await listOrders(undefined, 1)
  const pages = await Promise.all(
    Array.from({ length: Math.max(0, firstPage.pagination.pages - 1) }, (_, index) => listOrders(undefined, index + 2)),
  )
  return [firstPage, ...pages].flatMap((page) => page.data)
}

export async function getOrder(id: string) {
  const { data } = await api.get<{ data: ServiceOrder }>(`/orders/${encodeURIComponent(id)}`)
  return data.data
}

export async function createOrder(input: { customerName: string; phone: string; device: string; issue: string; amount?: number; notes?: string }) {
  const { data } = await api.post<{ data: ServiceOrder }>('/orders', input)
  return data.data
}

export async function updateOrder(id: string, input: { status?: OrderStatus; comment?: string; amount?: number; notes?: string | null; assignedToId?: string | null }) {
  const { data } = await api.patch<{ data: ServiceOrder }>(`/orders/${encodeURIComponent(id)}`, input)
  return data.data
}

export async function listStaff() {
  const { data } = await api.get<{ data: StaffMember[] }>('/staff')
  return data.data
}

export async function createOrderTask(orderId: string, title: string, assignedToId?: string | null) {
  const { data } = await api.post<{ data: OrderTask }>(`/orders/${encodeURIComponent(orderId)}/tasks`, { title, assignedToId })
  return data.data
}

export async function updateOrderTask(orderId: string, taskId: string, input: Partial<Pick<OrderTask, 'title' | 'completed' | 'assignedToId'>>) {
  const { data } = await api.patch<{ data: OrderTask }>(`/orders/${encodeURIComponent(orderId)}/tasks/${encodeURIComponent(taskId)}`, input)
  return data.data
}

export async function deleteOrderTask(orderId: string, taskId: string) {
  await api.delete(`/orders/${encodeURIComponent(orderId)}/tasks/${encodeURIComponent(taskId)}`)
}

export async function getPublicOrderStatus(number: number, phone: string) {
  const { data } = await api.post<{ data: { number: number; device: string; status: OrderStatus; createdAt: string; updatedAt: string; history: Array<{ status: OrderStatus; date: string; comment: string | null }> } }>('/public/status', { number, phone })
  return data.data
}
