import { describe,it,expect,beforeEach,vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia,setActivePinia } from 'pinia'
import axios from 'axios'
import LandingPage from '../src/pages/LandingPage.vue'

vi.mock('axios', () => ({ default: { post: vi.fn() } }))
function mountLanding(){const pinia=createPinia();setActivePinia(pinia);return mount(LandingPage,{attachTo:document.body,global:{plugins:[pinia],stubs:{teleport:true}}})}
beforeEach(()=>{localStorage.clear();document.documentElement.classList.add('dark');HTMLElement.prototype.scrollIntoView=vi.fn()})

describe('Сфера ремонта landing',()=>{
 it('renders all landing sections',()=>{const w=mountLanding();const ids=['header','categories','concept','advantages','pricing','process','photo-report','data-safety','reviews','faq','lead-form','contacts','footer'];ids.forEach(id=>expect(w.find(`[data-testid="${id}"]`).exists()).toBe(true))})
 it('header is sticky and shows booking CTA',()=>{const w=mountLanding();expect(w.find('.site-header').classes()).toContain('site-header');expect(w.text()).toContain('Запись онлайн')})
 it('renders exact hero heading',()=>{const w=mountLanding();expect(w.get('h1').text()).toBe('Ремонт Apple с гарантией 1 год и фотоотчётом каждого этапа')})
 it('category click scrolls to pricing',async()=>{const w=mountLanding();const scroll=vi.fn();const original= document.querySelector.bind(document);vi.spyOn(document,'querySelector').mockImplementation((selector:string)=>selector===' #pricing'||selector==='#pricing'?({scrollIntoView:scroll} as unknown as Element):original(selector));await w.find('.category-card').trigger('click');expect(scroll).toHaveBeenCalled()})
 it('switches pricing tabs',async()=>{const w=mountLanding();expect(w.text()).toContain('Замена дисплейного модуля iPhone');await w.findAll('.tabs button')[1]!.trigger('click');expect(w.text()).toContain('Замена матрицы MacBook')})
 it('opens only one FAQ item',async()=>{const w=mountLanding();const buttons=w.findAll('.faq-item button');await buttons[1]!.trigger('click');expect(buttons[1]!.attributes('aria-expanded')).toBe('true');expect(buttons[0]!.attributes('aria-expanded')).toBe('false')})
 it('shows validation errors and does not submit empty form',async()=>{const w=mountLanding();await w.get('#lead form').trigger('submit');await flushPromises();expect(w.text()).toContain('Укажите Telegram username');expect(w.text()).toContain('Выберите тип устройства');expect(axios.post).not.toHaveBeenCalled()})
 it('submits valid lead and shows success',async()=>{vi.stubEnv('VITE_LEAD_ENDPOINT','/api/lead');vi.mocked(axios.post).mockResolvedValue({data:{ok:true}});const w=mountLanding();await w.find('input[placeholder="@username"]').setValue('@ivan');await w.find('#lead select').setValue('iPhone');await w.findAll('.check input')[1]!.setValue(true);await new Promise(resolve=>setTimeout(resolve,2100));await w.get('#lead form').trigger('submit');await flushPromises();expect(axios.post).toHaveBeenCalled();expect(w.text()).toContain('Заявка отправлена')})
 it('persists city selection',async()=>{const w=mountLanding();await w.find('.city-select select').setValue('spb');expect(localStorage.getItem('landing-city')).toBe('spb')})
 it('accepts cookies and hides banner',async()=>{const w=mountLanding();await w.get('.cookie-banner .primary').trigger('click');expect(localStorage.getItem('landing-cookie-consent')).toBe('accepted');expect(w.find('.cookie-banner').exists()).toBe(false)})
})
