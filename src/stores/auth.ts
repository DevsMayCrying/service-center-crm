import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { AppUser, UserRole } from '../types'

const STORAGE_KEY = 'service-phone-user'
export const useAuthStore = defineStore('auth', () => {
  const user = ref<AppUser | null>(readUser())
  const isAuthenticated = computed(() => user.value !== null)
  const role = computed(() => user.value?.role ?? null)
  function readUser(): AppUser | null {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as AppUser | null } catch { return null }
  }
  function login(name: string, role: UserRole = 'staff') {
    user.value = { id: 'demo-user', name: name.trim() || 'Денис', role }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user.value))
  }
  function loginTelegram(profile: { id: number; first_name: string; username?: string }) {
    user.value = { id: String(profile.id), name: profile.first_name, telegram: profile.username, role: 'client' }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user.value))
  }
  function logout() { user.value = null; localStorage.removeItem(STORAGE_KEY) }
  return { user, role, isAuthenticated, login, loginTelegram, logout }
})
