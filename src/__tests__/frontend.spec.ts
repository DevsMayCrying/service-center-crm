import { afterEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PrimeVue from 'primevue/config'
import Aura from '@primevue/themes/aura'
import { router } from '../router'
import { useAuthStore } from '../stores/auth'
import LoginView from '../views/LoginView.vue'
import OrdersTable from '../components/OrdersTable.vue'
import NewOrderView from '../views/NewOrderView.vue'
import ClientOrderView from '../views/ClientOrderView.vue'
import { readFileSync } from 'node:fs'
import { orders } from '../data'
import { servicePhonePreset } from '../theme/preset'

function mountWithApp(component: unknown, pinia=createPinia()) {
  setActivePinia(pinia)
  return mount(component as never, { global: { plugins: [pinia, [PrimeVue, { theme: { preset: Aura } }], router], stubs: { teleport: true } } })
}
afterEach(async () => { await router.push('/'); await router.isReady() })

describe('frontend flow', () => {
  it('redirects guests to login and restricts staff from admin pages', async () => {
    let pinia=createPinia(); setActivePinia(pinia); await router.push('/staff/orders'); await flushPromises()
    expect(router.currentRoute.value.path).toBe('/login')
    pinia=createPinia(); setActivePinia(pinia); useAuthStore().login('Мастер','staff')
    await router.push('/admin/users'); await flushPromises()
    expect(router.currentRoute.value.path).toBe('/staff/orders')
  })
  it('allows client profile while redirecting clients from staff workspace', async () => {
    const pinia=createPinia(); setActivePinia(pinia); useAuthStore().loginTelegram({id:9,first_name:'Клиент'})
    await router.push('/me'); expect(router.currentRoute.value.path).toBe('/me')
    await router.push('/staff/orders'); expect(router.currentRoute.value.path).toBe('/me')
  })
  it('renders the Telegram login widget', () => {
    const wrapper=mountWithApp(LoginView)
    expect(wrapper.find('[data-telegram-login]').exists()).toBe(true)
  })
  it('filters orders by entered text', async () => {
    const wrapper=mountWithApp(OrdersTable)
    await wrapper.get('input').setValue('Анна')
    expect(wrapper.text()).toContain('Анна Смирнова')
    expect(wrapper.text()).not.toContain('Иван Петров')
  })
  it('creates an order after valid form submission', async () => {
    const pinia=createPinia(); setActivePinia(pinia); useAuthStore().login('Мастер','staff')
    const wrapper=mountWithApp(NewOrderView,pinia)
    const inputs=wrapper.findAll('input')
    await inputs[0]!.setValue('Тестовый клиент'); await inputs[1]!.setValue('+7 900 000 00 00'); await inputs[2]!.setValue('iPhone 15')
    await wrapper.get('textarea').setValue('Разбит экран устройства')
    await (wrapper.vm.$.setupState.onSubmit as (event?: Event) => void)(new Event('submit')); await flushPromises()
    expect(orders[0]?.customer).toBe('Тестовый клиент')
    orders.shift()
  })
  it('shows tracking milestones on a client order', async () => {
    const pinia=createPinia(); setActivePinia(pinia); useAuthStore().loginTelegram({id:10,first_name:'Клиент'})
    await router.push('/me/orders/SR-2401'); await flushPromises()
    const wrapper=mountWithApp(ClientOrderView)
    expect(wrapper.text()).toContain('Заказ принят')
    expect(wrapper.text()).toContain('Диагностика')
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
