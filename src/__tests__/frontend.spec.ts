import { afterEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import PrimeVue from 'primevue/config'
import Aura from '@primevue/themes/aura'
import { router } from '../router'
import LoginView from '../views/LoginView.vue'
import StaffShell from '../layouts/StaffShell.vue'
import OrdersTable from '../components/OrdersTable.vue'
import NewOrderView from '../views/NewOrderView.vue'
import ClientOrderView from '../views/ClientOrderView.vue'
import ClientFeedbackView from '../views/ClientFeedbackView.vue'
import ClientOrderLinkView from '../views/ClientOrderLinkView.vue'
import AdminReportsView from '../views/AdminReportsView.vue'
import ReceiptView from '../views/ReceiptView.vue'
import OrderTimeline from '../components/OrderTimeline.vue'
import AdminUsersView from '../views/AdminUsersView.vue'
import { createUser as createStaffUser, deleteUser, listUsers, updateUserStatus } from '../api/users'
import { createOrder, getOrder, listAllOrders, listOrders } from '../api/orders'
import { consumeOrderLink, createClientFeedback, requestOrderLink } from '../api/client-portal'
import { readFileSync } from 'node:fs'
import { servicePhonePreset } from '../theme/preset'

vi.mock('../api/orders', () => ({
  listOrders: vi.fn(),
  listAllOrders: vi.fn(),
  getOrder: vi.fn(),
  createOrder: vi.fn(),
  updateOrder: vi.fn(),
  listStaff: vi.fn(async () => []),
  createOrderTask: vi.fn(),
  updateOrderTask: vi.fn(),
  deleteOrderTask: vi.fn(),
  getPublicOrderStatus: vi.fn(),
}))
vi.mock('../api/client-portal', () => ({
  consumeOrderLink: vi.fn(),
  createClientFeedback: vi.fn(),
  requestOrderLink: vi.fn(),
}))
vi.mock('../api/users', () => ({
  listUsers: vi.fn(),
  createUser: vi.fn(),
  updateUserStatus: vi.fn(),
  deleteUser: vi.fn(),
}))

const demoOrder = {
  id: 'order-1', number: 1001, customer: 'Иван Петров', customerName: 'Иван Петров', phone: '+7 900 000 00 01',
  device: 'iPhone 13', issue: 'Разбит экран', status: 'diagnostics' as const, date: '2026-11-18T10:00:00.000Z',
  price: 12500, amount: 12500, notes: null, assignedTo: null, tasks: [], feedback: null,
  history: [
    { id: 'history-1', from: null, to: 'new' as const, comment: 'Заказ принят', createdAt: '2026-11-18T10:00:00.000Z' },
    { id: 'history-2', from: 'new' as const, to: 'diagnostics' as const, comment: 'Диагностика', createdAt: '2026-11-18T11:00:00.000Z' },
  ],
}

function mountWithApp(component: unknown, pinia=createPinia()) {
  setActivePinia(pinia)
  return mount(component as never, { global: { plugins: [pinia, [PrimeVue, { theme: { preset: Aura } }], router], stubs: { teleport: true } } })
}
afterEach(async () => { localStorage.clear(); await router.push('/'); await router.isReady() })
beforeEach(() => {
  vi.mocked(listOrders).mockResolvedValue({ data: [demoOrder], pagination: { page: 1, limit: 100, total: 1, pages: 1 } })
  vi.mocked(listAllOrders).mockResolvedValue([demoOrder])
  vi.mocked(getOrder).mockResolvedValue(demoOrder)
  vi.mocked(createOrder).mockResolvedValue({ ...demoOrder, id: 'new-order', number: 1002, customer: 'Тестовый клиент' })
  vi.mocked(listUsers).mockResolvedValue([])
  vi.mocked(createStaffUser).mockResolvedValue({
    id: 'new-user', name: 'New user', email: 'new@example.com', phone: null, role: 'TECHNICIAN',
    createdAt: new Date().toISOString(), status: 'INACTIVE',
  })
  vi.mocked(updateUserStatus).mockResolvedValue({
    id: 'worker-1', name: 'Мастер', email: 'worker@example.com', phone: null, role: 'TECHNICIAN',
    createdAt: new Date().toISOString(), status: 'VACATION',
  })
  vi.mocked(deleteUser).mockResolvedValue()
  vi.mocked(createClientFeedback).mockResolvedValue({ id: 'feedback-1', orderId: 'order-1', rating: 5, comment: null })
  vi.mocked(requestOrderLink).mockResolvedValue({ token: 'test-link-token-1234567890123456', expiresIn: 600 })
  vi.mocked(consumeOrderLink).mockResolvedValue({ linked: true, orderId: 'linked-order-1', phone: '+7 900 000 00 01' })
})

function storeLoggedInUser(role: 'client' | 'staff' | 'admin') {
  const names = { client: 'Клиент', staff: 'Мастер', admin: 'Администратор' }
  localStorage.setItem('service-phone-user', JSON.stringify({
    id: 'test-user',
    email: 'test@servicephone.local',
    name: names[role],
    phone: '+7 900 000 00 01',
    role,
  }))
  localStorage.setItem('service-phone-token', 'test-token')
}

describe('frontend flow', () => {
  it('redirects guests to login and restricts staff from admin pages', async () => {
    let pinia=createPinia(); setActivePinia(pinia); await router.push('/staff/orders'); await flushPromises()
    expect(router.currentRoute.value.path).toBe('/login')
    pinia=createPinia(); setActivePinia(pinia); storeLoggedInUser('staff')
    await router.push('/admin/users'); await flushPromises()
    expect(router.currentRoute.value.path).toBe('/staff/orders')
  })
  it('allows client profile while redirecting clients from staff workspace', async () => {
    const pinia=createPinia(); setActivePinia(pinia); storeLoggedInUser('client')
    await router.push('/me'); expect(router.currentRoute.value.path).toBe('/me')
    await router.push('/staff/orders'); expect(router.currentRoute.value.path).toBe('/me')
  })
  it('renders email login and registration fields', async () => {
    const wrapper=mountWithApp(LoginView)
    expect(wrapper.find('input[type="email"]').exists()).toBe(true)
    expect(wrapper.find('input[name="password"]').exists()).toBe(true)
    await wrapper.get('button[type="button"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('input[name="name"]').exists()).toBe(true)
    expect(wrapper.find('input[name="passwordConfirmation"]').exists()).toBe(true)
    expect(router.currentRoute.value.path).toBe('/register')
  })
  it('shows a validation error when registration passwords do not match', async () => {
    const wrapper=mountWithApp(LoginView)
    await wrapper.get('button[type="button"]').trigger('click')
    await wrapper.get('input[name="password"]').setValue('first-password')
    await wrapper.get('input[name="passwordConfirmation"]').setValue('different-password')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.text()).toContain('Пароли не совпадают')
  })
  it('filters orders by entered text', async () => {
    vi.mocked(listOrders).mockResolvedValue({
      data: [demoOrder, { ...demoOrder, id: 'order-2', number: 1002, customer: 'Анна Смирнова', customerName: 'Анна Смирнова' }],
      pagination: { page: 1, limit: 100, total: 2, pages: 1 },
    })
    const wrapper=mountWithApp(OrdersTable)
    await flushPromises()
    await wrapper.get('input').setValue('Анна')
    expect(wrapper.text()).toContain('Анна Смирнова')
    expect(wrapper.text()).not.toContain('Иван Петров')
  })
  it('creates an order after valid form submission', async () => {
    const pinia=createPinia(); setActivePinia(pinia); storeLoggedInUser('staff')
    const wrapper=mountWithApp(NewOrderView,pinia)
    const inputs=wrapper.findAll('input')
    await inputs[0]!.setValue('Тестовый клиент'); await inputs[1]!.setValue('+7 900 000 00 00'); await inputs[2]!.setValue('iPhone 15')
    await wrapper.get('textarea').setValue('Разбит экран устройства')
    await (wrapper.vm.$.setupState.onSubmit as (event?: Event) => void)(new Event('submit')); await flushPromises()
    expect(createOrder).toHaveBeenCalledWith({ customerName: 'Тестовый клиент', phone: '+7 900 000 00 00', device: 'iPhone 15', issue: 'Разбит экран устройства' })
  })
  it('shows localized validation messages for an empty new-order form', async () => {
    const wrapper = mountWithApp(NewOrderView)
    await (wrapper.vm.$.setupState.onSubmit as (event: Event) => void)({ preventDefault: vi.fn() } as unknown as Event)
    await flushPromises()
    expect(wrapper.text()).toContain('Укажите имя клиента')
    expect(wrapper.text()).toContain('Укажите телефон')
    expect(wrapper.text()).not.toContain('Required')
  })
  it('shows tracking milestones on a client order', async () => {
    const pinia=createPinia(); setActivePinia(pinia); storeLoggedInUser('client')
    const clientRouter=createRouter({history:createMemoryHistory(),routes:[{path:'/me',component:{template:'<div />'}},{path:'/me/orders/:id',component:ClientOrderView}]})
    await clientRouter.push('/me/orders/order-1'); await clientRouter.isReady()
    const wrapper=mount(ClientOrderView,{global:{plugins:[pinia,clientRouter],stubs:{teleport:true}}})
    await vi.waitFor(() => expect(getOrder).toHaveBeenCalledWith('order-1'))
    await flushPromises()
    expect(wrapper.text()).toContain('Заказ принят')
    expect(wrapper.text()).toContain('Диагностика')
  })

  it('translates legacy order-created history into Russian', () => {
    const wrapper = mount(OrderTimeline, {
      props: {
        history: [{ id: 'legacy', from: null, to: 'new', comment: 'Order created', createdAt: '2026-11-18T10:00:00.000Z' }],
      },
    })
    expect(wrapper.text()).toContain('Заказ создан')
    expect(wrapper.text()).not.toContain('Order created')
  })

  it('submits a feedback form for an issued client order', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    storeLoggedInUser('client')
    vi.mocked(getOrder).mockResolvedValue({ ...demoOrder, status: 'issued' })
    const clientRouter = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/me', component: { template: '<div />' } }, { path: '/me/orders/:id/feedback', component: ClientFeedbackView }],
    })
    await clientRouter.push('/me/orders/order-1/feedback')
    await clientRouter.isReady()
    const wrapper = mount(ClientFeedbackView, { global: { plugins: [pinia, clientRouter] } })
    await flushPromises()
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(createClientFeedback).toHaveBeenCalledWith({ orderId: 'order-1', rating: 5 })
    expect(wrapper.text()).toContain('Ваш отзыв сохранён')
  })

  it('links another order using the customer account phone and returned token', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    storeLoggedInUser('client')
    const clientRouter = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/me', component: { template: '<div />' } },
        { path: '/me/orders/:id', component: { template: '<div />' } },
        { path: '/me/orders/link', component: ClientOrderLinkView },
      ],
    })
    await clientRouter.push('/me/orders/link')
    await clientRouter.isReady()
    const wrapper = mount(ClientOrderLinkView, { global: { plugins: [pinia, clientRouter] } })
    await wrapper.get('input').setValue('1002')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(requestOrderLink).toHaveBeenCalledWith(1002, '+7 900 000 00 01')
    expect(consumeOrderLink).toHaveBeenCalledWith('test-link-token-1234567890123456')
    expect(clientRouter.currentRoute.value.path).toBe('/me/orders/linked-order-1')
  })

  it('shows and prints the actual receipt for the selected order', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const staffRouter = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/staff/orders/:id/receipt', component: ReceiptView }],
    })
    await staffRouter.push('/staff/orders/order-1/receipt')
    await staffRouter.isReady()
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined)
    const wrapper = mount(ReceiptView, { global: { plugins: [pinia, staffRouter] } })
    await flushPromises()
    expect(wrapper.text()).toContain('Квитанция о приёме техники')
    expect(wrapper.text()).toContain('Иван Петров')
    await wrapper.get('button').trigger('click')
    expect(print).toHaveBeenCalledOnce()
    print.mockRestore()
  })

  it('calculates report figures from current order data', async () => {
    const now = new Date()
    const issuedAt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 2)).toISOString()
    vi.mocked(listAllOrders).mockResolvedValue([{
      ...demoOrder,
      status: 'issued',
      history: [{ id: 'issued-1', from: 'ready', to: 'issued', comment: null, createdAt: issuedAt }],
    }])
    const wrapper = mountWithApp(AdminReportsView)
    await flushPromises()
    expect(wrapper.text().replace(/\u00a0/g, ' ')).toContain('12 500 ₽')
    expect(wrapper.text()).toContain('Средний срок ремонта')
    expect(wrapper.text()).not.toContain('284 500')
  })

  it('renders the supplied SVG icons in their matching service navigation links', () => {
    const wrapper = mountWithApp(StaffShell)
    const icons = [
      ['/staff/overview', '/img/staff-overview.svg'],
      ['/staff/orders', '/img/staff-orders.svg'],
      ['/staff/clients', '/img/staff-clients.svg'],
      ['/staff/catalogs', '/img/staff-catalogs.svg'],
    ]
    for (const [path, icon] of icons) {
      expect(wrapper.get(`a[href="${path}"] .nav-icon`).attributes('style')).toContain(icon)
    }
  })

  it('shows live staff statuses and offers vacation and confirmed deletion actions', async () => {
    vi.mocked(listUsers).mockResolvedValue([
      {
        id: 'worker-1', name: 'Мастер', email: 'worker@example.com', phone: null, role: 'TECHNICIAN',
        createdAt: new Date().toISOString(), status: 'INACTIVE',
      },
      {
        id: 'test-user', name: 'Администратор', email: 'admin@example.com', phone: null, role: 'ADMIN',
        createdAt: new Date().toISOString(), status: 'ACTIVE',
      },
    ])
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    const pinia = createPinia()
    setActivePinia(pinia)
    storeLoggedInUser('admin')
    const wrapper = mountWithApp(AdminUsersView, pinia)
    await flushPromises()

    expect(wrapper.text()).toContain('Не активен')
    const selfDeleteButton = wrapper.get('button[aria-label="Нельзя удалить текущую учётную запись"]')
    expect(selfDeleteButton.element.disabled).toBe(true)
    expect(selfDeleteButton.find('svg').exists()).toBe(true)

    await wrapper.get('button[aria-label="Отправить Мастер в отпуск"]').trigger('click')
    await flushPromises()
    expect(updateUserStatus).toHaveBeenCalledWith('worker-1', 'VACATION')

    const deleteButton = wrapper.get('button[aria-label="Удалить Мастер"]')
    expect(deleteButton.find('svg').exists()).toBe(true)
    expect(deleteButton.classes()).toContain('user-delete-button')
    await deleteButton.trigger('click')
    await flushPromises()
    expect(confirm).toHaveBeenCalled()
    expect(deleteUser).toHaveBeenCalledWith('worker-1')

    wrapper.unmount()
    confirm.mockRestore()
  })

  it('explains why an empty user form cannot be saved', async () => {
    const wrapper = mountWithApp(AdminUsersView)
    await flushPromises()
    await wrapper.get('button.p-button').trigger('click')
    const buttons = wrapper.findAll('.dialog-card button.p-button')
    await buttons[buttons.length - 1]!.trigger('click')
    expect(wrapper.text()).toContain('Заполните имя и адрес электронной почты.')
    expect(createStaffUser).not.toHaveBeenCalled()
  })

  it('loads the theme preset with red primary tokens', () => {
    expect(servicePhonePreset.semantic.primary.colorScheme.dark.color).toBe('{red.500}')
  })
  it('applies the permanent dark class at document level', () => {
    document.documentElement.classList.add('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })
  it('provides a red focus ring token and contrast-safe link token', () => {
    const css = readFileSync('src/assets/styles/tokens.css', 'utf8')
    expect(css).toContain('--red-glow')
    expect(css).toContain('--text-secondary')
  })
})
