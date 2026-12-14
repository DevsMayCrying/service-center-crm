import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import axios from 'axios'
import { createOrder, createOrderTask, deleteOrderTask, getOrder, listOrders, listStaff, updateOrder, updateOrderTask } from '../api/orders'
import type { OrderStatus, ServiceOrder, StaffMember } from '../types'

function messageFrom(error: unknown) {
  if (axios.isAxiosError<{ error?: string }>(error)) return error.response?.data?.error ?? 'Не удалось связаться с локальным сервером.'
  return 'Не удалось выполнить операцию.'
}

export const useOrdersStore = defineStore('orders', () => {
  const orders = ref<ServiceOrder[]>([])
  const staff = ref<StaffMember[]>([])
  const loading = ref(false)
  const error = ref('')
  const total = ref(0)
  const activeOrders = computed(() => orders.value.filter((order) => !['issued', 'cancelled'].includes(order.status)))

  async function fetchOrders(search?: string) {
    loading.value = true
    error.value = ''
    try {
      const response = await listOrders(search)
      orders.value = response.data
      total.value = response.pagination.total
    } catch (cause) {
      error.value = messageFrom(cause)
      throw cause
    } finally {
      loading.value = false
    }
  }

  async function fetchOrder(id: string) {
    error.value = ''
    try {
      const order = await getOrder(id)
      const index = orders.value.findIndex((item) => item.id === order.id)
      if (index === -1) orders.value.unshift(order)
      else orders.value[index] = order
      return order
    } catch (cause) {
      error.value = messageFrom(cause)
      throw cause
    }
  }

  async function fetchStaff() {
    try {
      staff.value = await listStaff()
    } catch (cause) {
      error.value = messageFrom(cause)
      throw cause
    }
  }

  async function addOrder(input: Parameters<typeof createOrder>[0]) {
    try {
      const order = await createOrder(input)
      orders.value.unshift(order)
      total.value += 1
      return order
    } catch (cause) {
      error.value = messageFrom(cause)
      throw cause
    }
  }

  async function changeStatus(order: ServiceOrder, status: OrderStatus) {
    const updated = await updateOrder(order.id, { status, comment: 'Статус изменён сотрудником сервиса' })
    replaceOrder(updated)
    return updated
  }

  async function assign(order: ServiceOrder, assignedToId: string | null) {
    const updated = await updateOrder(order.id, { assignedToId })
    replaceOrder(updated)
    return updated
  }

  async function addTask(order: ServiceOrder, title: string, assignedToId: string | null) {
    await createOrderTask(order.id, title, assignedToId)
    return fetchOrder(order.id)
  }

  async function changeTask(order: ServiceOrder, taskId: string, input: { completed?: boolean; assignedToId?: string | null }) {
    await updateOrderTask(order.id, taskId, input)
    return fetchOrder(order.id)
  }

  async function removeTask(order: ServiceOrder, taskId: string) {
    await deleteOrderTask(order.id, taskId)
    return fetchOrder(order.id)
  }

  function replaceOrder(updated: ServiceOrder) {
    const index = orders.value.findIndex((item) => item.id === updated.id)
    if (index === -1) orders.value.unshift(updated)
    else orders.value[index] = updated
  }

  return { orders, staff, loading, error, total, activeOrders, fetchOrders, fetchOrder, fetchStaff, addOrder, changeStatus, assign, addTask, changeTask, removeTask }
})
