import { api } from './client'

export interface StaffUser {
  id: string
  name: string
  email: string
  phone: string | null
  role: 'ADMIN' | 'TECHNICIAN' | 'CUSTOMER'
  createdAt: string
  status: 'ACTIVE' | 'INACTIVE' | 'VACATION' | null
}

export async function listUsers() {
  const { data } = await api.get<{ data: StaffUser[] }>('/users')
  return data.data
}

export async function createUser(input: { name: string; email: string; phone?: string; role: 'ADMIN' | 'TECHNICIAN' | 'CUSTOMER'; password?: string }) {
  const { data } = await api.post<{ data: StaffUser }>('/users', input)
  return data.data
}

export async function updateUserStatus(id: string, status: 'VACATION' | 'AUTO') {
  const { data } = await api.patch<{ data: StaffUser }>(`/users/${id}/status`, { status })
  return data.data
}

export async function deleteUser(id: string) {
  await api.delete(`/users/${id}`)
}
