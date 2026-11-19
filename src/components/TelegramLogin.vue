<script setup lang="ts">
import { onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import { useAuthStore } from '../stores/auth'

declare global {
  interface Window { servicePhoneTelegramAuth?: (profile: { id: number; first_name: string; username?: string }) => void }
}
const auth = useAuthStore()
const router = useRouter()
const botName = import.meta.env.VITE_TELEGRAM_BOT_NAME as string | undefined
function acceptTelegramProfile(profile: { id: number; first_name: string; username?: string }) {
  auth.loginTelegram(profile)
  router.push('/me')
}
function demoTelegramLogin() { acceptTelegramProfile({ id: 10001, first_name: 'Гость', username: 'service_guest' }) }
onMounted(() => {
  if (!botName) return
  window.servicePhoneTelegramAuth = acceptTelegramProfile
  const script = document.createElement('script')
  script.src = 'https://telegram.org/js/telegram-widget.js?22'
  script.async = true
  script.setAttribute('data-telegram-login', botName)
  script.setAttribute('data-size', 'large')
  script.setAttribute('data-userpic', 'false')
  script.setAttribute('data-request-access', 'write')
  script.setAttribute('data-onauth', 'servicePhoneTelegramAuth(user)')
  document.getElementById('telegram-login-widget')?.append(script)
})
onBeforeUnmount(() => { delete window.servicePhoneTelegramAuth })
</script>
<template>
  <div class="telegram-login">
    <div id="telegram-login-widget" data-telegram-login="configured-bot" />
    <Button v-if="!botName" label="Войти через Telegram" icon="pi pi-send" severity="secondary" outlined @click="demoTelegramLogin" />
    <small v-if="!botName">Для настоящего входа настройте VITE_TELEGRAM_BOT_NAME.</small>
  </div>
</template>
<style scoped>
.telegram-login { display: grid; gap: 12px; padding: 12px; background: var(--bg-elevated); border: 1px solid var(--border-default); border-radius: 10px; }
.telegram-login::after { content: ''; width: 48px; height: 2px; background: var(--red-500); }
.telegram-login small { color: var(--text-muted); font-size: 12px; }
</style>
