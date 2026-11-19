import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import LandingPage from '../pages/LandingPage.vue'
import LoginView from '../views/LoginView.vue'
import StatusView from '../views/StatusView.vue'
import StaffShell from '../layouts/StaffShell.vue'
import DashboardView from '../views/DashboardView.vue'
import OrdersView from '../views/OrdersView.vue'
import NewOrderView from '../views/NewOrderView.vue'
import OrderDetailView from '../views/OrderDetailView.vue'
import ClientsView from '../views/ClientsView.vue'
import ClientDetailView from '../views/ClientDetailView.vue'
import CatalogsView from '../views/CatalogsView.vue'
import MeView from '../views/MeView.vue'
import ClientOrderView from '../views/ClientOrderView.vue'
import AdminUsersView from '../views/AdminUsersView.vue'
import AdminReportsView from '../views/AdminReportsView.vue'

const staff = ['staff', 'admin'] as const
const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: LandingPage, meta: { title: 'Сфера ремонта' } },
  { path: '/status', name: 'status', component: StatusView, meta: { title: 'Статус системы' } },
  { path: '/login', name: 'login', component: LoginView, meta: { title: 'Вход' } },
  { path: '/dashboard', redirect: '/staff/orders' },
  { path: '/me', component: MeView, meta: { requiresAuth: true, roles: ['client'], title: 'Мои заказы' } },
  { path: '/me/orders/:id', component: ClientOrderView, meta: { requiresAuth: true, roles: ['client'], title: 'Статус ремонта' } },
  { path: '/me/orders/:id/link', component: ClientOrderView, meta: { requiresAuth: true, roles: ['client'], title: 'Ссылка на заказ' } },
  { path: '/me/orders/:id/feedback', component: ClientOrderView, meta: { requiresAuth: true, roles: ['client'], title: 'Отзыв' } },
  { path: '/staff', component: StaffShell, meta: { requiresAuth: true, roles: staff }, children: [
    { path: '', redirect: '/staff/orders' },
    { path: 'overview', component: DashboardView, meta: { title: 'Обзор' } },
    { path: 'orders', component: OrdersView, meta: { title: 'Заказы' } },
    { path: 'orders/new', component: NewOrderView, meta: { title: 'Новый заказ' } },
    { path: 'orders/:id', component: OrderDetailView, meta: { title: 'Детали заказа' } },
    { path: 'orders/:id/receipt', component: OrderDetailView, meta: { title: 'Квитанция' } },
    { path: 'orders/:id/link', component: OrderDetailView, meta: { title: 'Ссылка на заказ' } },
    { path: 'clients', component: ClientsView, meta: { title: 'Клиенты' } },
    { path: 'clients/:id', component: ClientDetailView, meta: { title: 'Карточка клиента' } },
    { path: 'catalogs', component: CatalogsView, meta: { title: 'Справочники' } },
  ] },
  { path: '/admin', component: StaffShell, meta: { requiresAuth: true, roles: ['admin'], title: 'Администрирование' }, children: [
    { path: '', redirect: '/admin/users' },
    { path: 'users', component: AdminUsersView, meta: { title: 'Пользователи' } },
    { path: 'reports', component: AdminReportsView, meta: { title: 'Отчёты' } },
  ] },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

export const router = createRouter({ history: createWebHistory(), routes })
router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isAuthenticated) return { name: 'login', query: { redirect: to.fullPath } }
  const roles = to.meta.roles as readonly string[] | undefined
  if (roles && auth.role && !roles.includes(auth.role)) {
    if (auth.role === 'client') return '/me'
    if (auth.role === 'staff') return '/staff/orders'
  }
  if (to.name === 'login' && auth.isAuthenticated) return auth.role === 'client' ? '/me' : auth.role === 'admin' ? '/admin/users' : '/staff/orders'
  return true
})
export default router
