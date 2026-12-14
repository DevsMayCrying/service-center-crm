import { api } from './client'
import type { OrderFeedback } from '../types'

export async function createClientFeedback(input: { orderId: string; rating: number; comment?: string }) {
  const { data } = await api.post<{ data: OrderFeedback }>('/feedback', input)
  return data.data
}

export async function requestOrderLink(orderNumber: number, phone: string) {
  const { data } = await api.post<{ token: string; expiresIn: number }>('/links', { orderNumber, phone })
  return data
}

export async function consumeOrderLink(token: string) {
  const { data } = await api.post<{ linked: boolean; orderId: string; phone: string }>('/links/consume', { token })
  return data
}
