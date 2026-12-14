import { createApp } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import { APP_NAME } from './config'
import App from './App.vue'
import router from './router'
import './assets/styles/tokens.css'
import './assets/styles/base.css'
import './assets/styles/service-ui.css'
import { servicePhonePreset } from './theme/preset'
import './assets/main.css'

document.documentElement.classList.add('dark')
document.title = `${APP_NAME} — ремонт техники с гарантией 1 год`

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.use(PrimeVue, { theme: { preset: servicePhonePreset, options: { darkModeSelector: '.dark' } } })
app.mount('#app')
