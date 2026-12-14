import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '../api/client'
import type { AppUser, UserRole } from '../types'

const USER_STORAGE_KEY = 'service-phone-user'
const TOKEN_STORAGE_KEY = 'service-phone-token'

interface ApiUser {
  id: string
  email: string
  name: string
  phone: string | null
  role: 'ADMIN' | 'TECHNICIAN' | 'CUSTOMER'
}

interface AuthResponse {
  user: ApiUser
  token: string
}

function mapUser(user: ApiUser): AppUser {
  const roles: Record<ApiUser['role'], UserRole> = { ADMIN: 'admin', TECHNICIAN: 'staff', CUSTOMER: 'client' }
  return { id: user.id, email: user.email, name: user.name, phone: user.phone, role: roles[user.role] }
}

function isAppUser(value: unknown): value is AppUser {
  if (typeof value !== 'object' || value === null) return false
  if (!('id' in value) || typeof value.id !== 'string') return false
  if (!('email' in value) || typeof value.email !== 'string') return false
  if (!('name' in value) || typeof value.name !== 'string') return false
  return 'role' in value && (value.role === 'client' || value.role === 'staff' || value.role === 'admin')
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AppUser | null>(readUser())
  const logoutError = ref('')
  const isAuthenticated = computed(() => user.value !== null)
  const role = computed(() => user.value?.role ?? null)

  function readUser(): AppUser | null {
    if (!localStorage.getItem(TOKEN_STORAGE_KEY)) {
      localStorage.removeItem(USER_STORAGE_KEY)
      return null
    }
    try {
      const savedUser: unknown = JSON.parse(localStorage.getItem(USER_STORAGE_KEY) ?? 'null')
      if (isAppUser(savedUser)) return savedUser
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
    localStorage.removeItem(USER_STORAGE_KEY)
    return null
  }

  function saveSession(response: AuthResponse) {
    user.value = mapUser(response.user)
    logoutError.value = ''
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user.value))
    localStorage.setItem(TOKEN_STORAGE_KEY, response.token)
    return user.value
  }

  function updatePhone(phone: string) {
    if (!user.value) return
    user.value.phone = phone
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user.value))
  }

  async function login(email: string, password: string) {
    const { data } = await api.post<AuthResponse>('/auth/login', { email, password })
    return saveSession(data)
  }

  async function register(input: { email: string; password: string; name: string; phone?: string }) {
    const { data } = await api.post<AuthResponse>('/auth/register', input)
    return saveSession(data)
  }

  async function logout() {
    user.value = null
    localStorage.removeItem(USER_STORAGE_KEY)
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    logoutError.value = ''
    try {
      await api.post('/auth/logout')
    } catch {
      logoutError.value = 'Не удалось завершить серверный сеанс. Закройте браузер после выхода.'
    }
  }

  return { user, role, isAuthenticated, logoutError, login, register, logout, updatePhone }
})
