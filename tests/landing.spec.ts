import { describe,it,expect,beforeEach,vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia,setActivePinia } from 'pinia'
import { api } from '../src/api/client'
import LandingPage from '../src/pages/LandingPage.vue'
import { APP_NAME } from '../src/config'
import { readFileSync } from 'node:fs'

vi.mock('../src/api/client', () => ({ api: { post: vi.fn() } }))
function mountLanding(){const pinia=createPinia();setActivePinia(pinia);return mount(LandingPage,{attachTo:document.body,global:{plugins:[pinia],stubs:{teleport:true}}})}
beforeEach(()=>{vi.mocked(api.post).mockReset();localStorage.clear();document.documentElement.classList.add('dark');HTMLElement.prototype.scrollIntoView=vi.fn()})

describe('Сфера ремонта landing',()=>{
 it('renders all landing sections',()=>{const w=mountLanding();const ids=['header','categories','concept','advantages','pricing','process','photo-report','data-safety','reviews','faq','lead-form','contacts','footer'];ids.forEach(id=>expect(w.find(`[data-testid="${id}"]`).exists()).toBe(true))})
 it('header is sticky and keeps the primary actions clear',()=>{const w=mountLanding();expect(w.find('.site-header').classes()).toContain('site-header');expect(w.find('.booking-cta').text()).toBe('Записаться');expect(w.find('a[href="/login"]').text()).toBe('Войти');expect(w.find('a[href="/register"]').text()).toBe('Регистрация');expect(w.findAll('.desktop-nav a')).toHaveLength(4)})
 it('uses the configured app name in the header and footer',()=>{const w=mountLanding();expect(w.find('.site-header .brand').text()).toBe(APP_NAME);expect(w.find('.footer .brand').text()).toBe(APP_NAME)})
 it('renders exact hero heading',()=>{const w=mountLanding();expect(w.get('h1').text()).toBe('Ремонт Apple с гарантией 1 год и фотоотчётом каждого этапа')})
 it('renders a supplied device image for every category',()=>{const w=mountLanding();expect(w.findAll('.category-card')).toHaveLength(6);expect(w.findAll('.category-image').map(image=>image.attributes('src'))).toEqual(expect.arrayContaining(['/img/iphone.webp','/img/apple-watch.webp','/img/ipad.webp','/img/macbook.webp','/img/imac.webp','/img/other.webp']))})
 it('loads every landing image from local project assets',()=>{const w=mountLanding();const sources=w.findAll('img').map(image=>image.attributes('src'));expect(sources.filter(src=>!src?.startsWith('/img/')&&!src?.startsWith('data:image/svg+xml'))).toEqual([])})
 it('uses the white local badge as the guarantee icon',()=>{const w=mountLanding();expect(w.get('.guarantee-icon').attributes('src')).toMatch(/^\/img\/guarantee\.svg$|^data:image\/svg\+xml,/);expect(readFileSync('public/img/guarantee.svg','utf8')).toContain('fill="#FFFFFF"')})
 it('uses the white camera as the photo report icon',()=>{const w=mountLanding();expect(w.get('.photo-report-icon').attributes('src')).toMatch(/^\/img\/photo-report\.svg$|^data:image\/svg\+xml,/);expect(readFileSync('public/img/photo-report.svg','utf8')).toContain('fill="#FFFFFF"')})
 it('shows the iPhone repair components as a vertical local vector stack',()=>{const w=mountLanding();expect(w.findAll('.hero-part').map(image=>image.attributes('src'))).toEqual(['/img/iphone-parts/display.svg','/img/iphone-parts/battery.svg','/img/iphone-parts/board.svg','/img/iphone-parts/body.svg'])})
 it('category click scrolls to pricing',async()=>{const w=mountLanding();const scroll=vi.fn();const original= document.querySelector.bind(document);vi.spyOn(document,'querySelector').mockImplementation((selector:string)=>selector===' #pricing'||selector==='#pricing'?({scrollIntoView:scroll} as unknown as Element):original(selector));await w.find('.category-card').trigger('click');expect(scroll).toHaveBeenCalled()})
 it('filters pricing to the selected device and can clear the filter',async()=>{const w=mountLanding();await w.find('.category-card').trigger('click');expect(w.findAll('.price-card h3').map(item=>item.text())).toEqual(['Замена дисплейного модуля iPhone','Замена аккумулятора iPhone','Замена заднего стекла iPhone']);await w.get('.active-filter button').trigger('click');expect(w.findAll('.price-card')).toHaveLength(6)})
 it('switches pricing tabs',async()=>{const w=mountLanding();expect(w.text()).toContain('Замена дисплейного модуля iPhone');await w.findAll('.tabs button')[1]!.trigger('click');expect(w.text()).toContain('Замена матрицы MacBook')})
 it('opens only one FAQ item',async()=>{const w=mountLanding();const buttons=w.findAll('.faq-item button');await buttons[1]!.trigger('click');expect(buttons[1]!.attributes('aria-expanded')).toBe('true');expect(buttons[0]!.attributes('aria-expanded')).toBe('false')})
 it('shows validation errors and does not submit empty form',async()=>{const w=mountLanding();await w.get('#lead form').trigger('submit');await flushPromises();expect(w.text()).toContain('Укажите ваше имя');expect(w.text()).toContain('Укажите username Макс');expect(api.post).not.toHaveBeenCalled()})
 it('requires a phone number for all contact methods',async()=>{const w=mountLanding();await w.find('input[placeholder="@username"]').setValue('@ivan');await w.find('input[name="name"]').setValue('Иван');await w.find('#lead select').setValue('iPhone');await w.find('.check input').setValue(true);await w.get('#lead form').trigger('submit');await flushPromises();expect(w.text()).toContain('Укажите номер телефона');expect(api.post).not.toHaveBeenCalled()})
 it('submits the phone number for call contact',async()=>{vi.mocked(api.post).mockResolvedValue({data:{ok:true}});const w=mountLanding();await w.find('input[type="radio"][value="Звонок"]').setValue(true);await w.find('input[name="name"]').setValue('Иван');await w.find('input[type="tel"]').setValue('+7 900 000-00-00');await w.find('#lead select').setValue('iPhone');await w.find('.check input').setValue(true);await w.get('#lead form').trigger('submit');await flushPromises();expect(vi.mocked(api.post).mock.calls.at(-1)?.[1]).toMatchObject({messenger:'Звонок',phone:'+7 900 000-00-00',name:'Иван'});expect(w.text()).toContain('Заявка отправлена')})
 it('submits a valid lead immediately and shows success',async()=>{vi.mocked(api.post).mockResolvedValue({data:{ok:true}});const w=mountLanding();await w.find('input[placeholder="@username"]').setValue('@ivan');await w.find('input[name="name"]').setValue('Иван');await w.find('input[type="tel"]').setValue('+7 900 000-00-00');await w.find('#lead select').setValue('iPhone');await w.find('.check input').setValue(true);await w.get('#lead form').trigger('submit');await flushPromises();expect(api.post).toHaveBeenCalledWith('/public/leads',expect.objectContaining({phone:'+7 900 000-00-00'}));expect(w.text()).toContain('Заявка отправлена')})
 it('shows and submits a VK username field', async () => {
   vi.mocked(api.post).mockResolvedValue({ data: { ok: true } })
   const w = mountLanding()
   expect(w.text()).toContain('Макс имя пользователя')
   await w.find('input[type="radio"][value="VK"]').setValue(true)
   expect(w.text()).toContain('VK username')
   await w.get('#lead form').trigger('submit')
   await flushPromises()
   expect(w.text()).toContain('Укажите username VK')
   expect(api.post).not.toHaveBeenCalled()
   await w.find('input[placeholder="@username"]').setValue('@vkuser')
   await w.find('input[name="name"]').setValue('Иван')
   await w.find('input[type="tel"]').setValue('+7 900 000-00-00')
   await w.find('#lead select').setValue('iPhone')
   await w.find('.check input').setValue(true)
   await w.get('#lead form').trigger('submit')
   await flushPromises()
   expect(vi.mocked(api.post).mock.calls.at(-1)?.[1]).toMatchObject({
     messenger: 'VK',
     username: '@vkuser',
   })
   expect(w.text()).toContain('Заявка отправлена')
 })
 it('offers an email fallback when the lead endpoint fails',async()=>{vi.mocked(api.post).mockRejectedValue(new Error('Not found'));const w=mountLanding();await w.find('input[placeholder="@username"]').setValue('@ivan');await w.find('input[name="name"]').setValue('Иван');await w.find('input[type="tel"]').setValue('+7 900 000-00-00');await w.find('#lead select').setValue('iPhone');await w.find('.check input').setValue(true);await w.get('#lead form').trigger('submit');await flushPromises();expect(w.get('.field-error a[href^="mailto:"]').attributes('href')).toContain('body=');expect(w.text()).toContain('Отправить заявку по электронной почте')})
 it('persists city selection',async()=>{const w=mountLanding();await w.find('.city-select select').setValue('spb');expect(localStorage.getItem('landing-city')).toBe('spb')})
 it('accepts cookies and hides banner',async()=>{const w=mountLanding();await w.get('.cookie-banner .primary').trigger('click');expect(localStorage.getItem('landing-cookie-consent')).toBe('accepted');expect(w.find('.cookie-banner').exists()).toBe(false)})
 it('contains no placeholder links',()=>{const w=mountLanding();expect(w.findAll('a[href="#"]')).toHaveLength(0);expect(w.find('.cookie-banner .ghost').exists()).toBe(false)})
})
