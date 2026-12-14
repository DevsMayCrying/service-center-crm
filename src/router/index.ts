import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { APP_NAME } from '../config'
import { useAuthStore } from '../stores/auth'
const LandingPage = () => import('../pages/LandingPage.vue')
const LoginView = () => import('../views/LoginView.vue')
const StatusView = () => import('../views/StatusView.vue')
const StaffShell = () => import('../layouts/StaffShell.vue')
const DashboardView = () => import('../views/DashboardView.vue')
const OrdersView = () => import('../views/OrdersView.vue')
const NewOrderView = () => import('../views/NewOrderView.vue')
const OrderDetailView = () => import('../views/OrderDetailView.vue')
const ReceiptView = () => import('../views/ReceiptView.vue')
const ClientsView = () => import('../views/ClientsView.vue')
const ClientDetailView = () => import('../views/ClientDetailView.vue')
const CatalogsView = () => import('../views/CatalogsView.vue')
const MeView = () => import('../views/MeView.vue')
const ClientOrderView = () => import('../views/ClientOrderView.vue')
const ClientFeedbackView = () => import('../views/ClientFeedbackView.vue')
const ClientOrderLinkView = () => import('../views/ClientOrderLinkView.vue')
const AdminUsersView = () => import('../views/AdminUsersView.vue')
const AdminReportsView = () => import('../views/AdminReportsView.vue')

const staff = ['staff', 'admin'] as const
const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: LandingPage, meta: { title: APP_NAME } },
  { path: '/status', name: 'status', component: StatusView, meta: { title: 'Проверка заказа' } },
  { path: '/login', name: 'login', component: LoginView, meta: { title: 'Вход' } },
  { path: '/register', name: 'register', component: LoginView, meta: { title: 'Регистрация' } },
  { path: '/dashboard', redirect: '/staff/orders' },
  { path: '/me', component: MeView, meta: { requiresAuth: true, roles: ['client'], title: 'Мои заказы' } },
  { path: '/me/orders/link', component: ClientOrderLinkView, meta: { requiresAuth: true, roles: ['client'], title: 'Привязать заказ' } },
  { path: '/me/orders/:id', component: ClientOrderView, meta: { requiresAuth: true, roles: ['client'], title: 'Статус ремонта' } },
  { path: '/me/orders/:id/link', redirect: '/me/orders/link' },
  { path: '/me/orders/:id/feedback', component: ClientFeedbackView, meta: { requiresAuth: true, roles: ['client'], title: 'Отзыв' } },
  { path: '/staff', component: StaffShell, meta: { requiresAuth: true, roles: staff }, children: [
    { path: '', redirect: '/staff/orders' },
    { path: 'overview', component: DashboardView, meta: { title: 'Обзор' } },
    { path: 'orders', component: OrdersView, meta: { title: 'Заказы' } },
    { path: 'orders/new', component: NewOrderView, meta: { title: 'Новый заказ' } },
    { path: 'orders/:id', component: OrderDetailView, meta: { title: 'Детали заказа' } },
    { path: 'orders/:id/receipt', component: ReceiptView, meta: { title: 'Квитанция' } },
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
  if ((to.name === 'login' || to.name === 'register') && auth.isAuthenticated) return auth.role === 'client' ? '/me' : auth.role === 'admin' ? '/admin/users' : '/staff/orders'
  return true
})
export default router
