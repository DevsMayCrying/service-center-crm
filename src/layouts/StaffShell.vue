<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Button from 'primevue/button'
import { useAuthStore } from '../stores/auth'
const route = useRoute(); const router = useRouter(); const auth = useAuthStore()
const title = computed(() => route.meta.title || 'Сервисный центр')
const groups = [
  { label: 'Работа', links: [{ name: 'Заказы', path: '/staff/orders', icon: '▤' }, { name: 'Клиенты', path: '/staff/clients', icon: '◉' }, { name: 'Справочники', path: '/staff/catalogs', icon: '⚙' }] },
  { label: 'Управление', links: [{ name: 'Сотрудники', path: '/admin/users', icon: '♙' }, { name: 'Отчёты', path: '/admin/reports', icon: '▥' }] },
]
function signOut() { auth.logout(); router.push('/login') }
</script>
<template>
  <div class="app-shell">
    <aside class="sidebar"><router-link to="/staff/orders" class="app-brand"><span class="brand-symbol">S</span><span>Сервис<span class="brand-light">Фон</span><small>Управление сервисом</small></span></router-link>
      <nav v-for="group in groups" :key="group.label" class="nav-group"><small>{{ group.label }}</small><router-link v-for="item in group.links" :key="item.path" :to="item.path" class="nav-link" active-class="active"><span>{{ item.icon }}</span>{{ item.name }}</router-link></nav>
      <div class="sidebar-bottom"><span class="online-dot"></span> Все системы работают <router-link to="/status">Статус системы</router-link></div>
    </aside>
    <section class="workspace"><header class="topbar-app"><div><span class="breadcrumb">Панель / </span>{{ title }}</div><div class="profile"><span class="avatar">{{ auth.user?.name?.slice(0,1) || 'С' }}</span><div><strong>{{ auth.user?.name || 'Сотрудник' }}</strong><small>{{ auth.role === 'admin' ? 'Администратор' : 'Мастер-приёмщик' }}</small></div><Button label="Выйти" text size="small" @click="signOut" /></div></header><main class="page-content"><router-view /></main></section>
  </div>
</template>
