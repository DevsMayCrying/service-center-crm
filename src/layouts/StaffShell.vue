<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Button from 'primevue/button'
import { APP_NAME } from '../config'
import { api } from '../api/client'
import { useAuthStore } from '../stores/auth'
const route = useRoute(); const router = useRouter(); const auth = useAuthStore()
const title = computed(() => route.meta.title || 'Сервисный центр')
const groups = [
  { label: 'Работа', links: [{ name: 'Обзор', path: '/staff/overview', icon: '/img/staff-overview.svg' }, { name: 'Заказы', path: '/staff/orders', icon: '/img/staff-orders.svg' }, { name: 'Клиенты', path: '/staff/clients', icon: '/img/staff-clients.svg' }, { name: 'Справочники', path: '/staff/catalogs', icon: '/img/staff-catalogs.svg' }] },
  { label: 'Управление', links: [{ name: 'Сотрудники', path: '/admin/users', icon: '♙' }, { name: 'Отчёты', path: '/admin/reports', icon: '▥' }] },
]
let presenceTimer: ReturnType<typeof setInterval> | undefined
async function reportPresence() {
  try {
    await api.post('/auth/presence')
  } catch (error) {
    console.error('Unable to update staff presence', error)
  }
}
onMounted(() => {
  if (auth.role !== 'admin' && auth.role !== 'staff') return
  void reportPresence()
  presenceTimer = setInterval(() => { void reportPresence() }, 30_000)
})
onUnmounted(() => {
  if (presenceTimer) clearInterval(presenceTimer)
})
function signOut() { auth.logout(); router.push('/login') }
</script>
<template>
  <div class="app-shell">
    <aside class="sidebar">
      <router-link
        to="/staff/orders"
        class="app-brand"
      ><span>{{ APP_NAME }}<small>Управление сервисом</small></span></router-link>
      <nav
        v-for="group in groups.filter((item) => item.label !== 'Управление' || auth.role === 'admin')"
        :key="group.label"
        class="nav-group"
      >
        <small>{{ group.label }}</small><router-link
          v-for="item in group.links"
          :key="item.path"
          :to="item.path"
          class="nav-link"
          active-class="active"
        ><span
          class="nav-icon"
          :style="{ '--nav-icon': 'url(' + item.icon + ')' }"
          aria-hidden="true"
        ></span>{{ item.name }}</router-link>
      </nav>
      <div
        class="sidebar-bottom"
        hidden
      >
        <span class="online-dot"></span> Все системы работают <router-link to="/status">Статус системы</router-link>
      </div>
    </aside>
    <section class="workspace">
      <header class="topbar-app">
        <div><span class="breadcrumb">Панель / </span>{{ title }}</div><div class="profile">
          <span class="avatar">{{ auth.user?.name?.slice(0,1) || 'С' }}</span><div><strong>{{ auth.user?.name || 'Сотрудник' }}</strong><small>{{ auth.role === 'admin' ? 'Администратор' : 'Мастер-приёмщик' }}</small></div><Button
            label="Выйти"
            text
            size="small"
            @click="signOut"
          />
        </div>
      </header><main class="page-content">
        <router-view />
      </main>
    </section>
  </div>
</template>
