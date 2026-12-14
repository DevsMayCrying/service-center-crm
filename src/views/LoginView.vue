<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'
import Button from 'primevue/button'
import { APP_NAME } from '../config'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const mode = ref<'login' | 'register'>(route.path === '/register' ? 'register' : 'login')
const email = ref('')
const name = ref('')
const phone = ref('')
const password = ref('')
const passwordConfirmation = ref('')
const errorMessage = ref('')
const loading = ref(false)
const isRegistration = computed(() => mode.value === 'register')

watch(() => route.path, (path) => {
  mode.value = path === '/register' ? 'register' : 'login'
  errorMessage.value = ''
})

function destination(role: string) {
  const redirect = route.query.redirect
  if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) return redirect
  return role === 'client' ? '/me' : role === 'admin' ? '/admin/users' : '/staff/orders'
}

function switchMode() {
  const nextMode = isRegistration.value ? 'login' : 'register'
  mode.value = nextMode
  errorMessage.value = ''
  void router.replace({ path: nextMode === 'register' ? '/register' : '/login', query: route.query })
}

async function submit() {
  errorMessage.value = ''
  if (isRegistration.value && password.value !== passwordConfirmation.value) {
    errorMessage.value = 'Пароли не совпадают'
    return
  }

  loading.value = true
  try {
    const user = isRegistration.value
      ? await auth.register({ email: email.value, password: password.value, name: name.value, ...(phone.value ? { phone: phone.value } : {}) })
      : await auth.login(email.value, password.value)
    await router.replace(destination(user.role))
  } catch (error: unknown) {
    const responseMessage = axios.isAxiosError<{ error?: string }>(error) ? error.response?.data?.error : undefined
    errorMessage.value = responseMessage ?? 'Не удалось выполнить запрос. Проверьте соединение и попробуйте ещё раз.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="login-page">
    <router-link
      to="/"
      class="app-brand login-brand"
    >
      <span>{{ APP_NAME }}</span>
    </router-link>
    <section class="login-card">
      <p class="eyebrow">
        РАБОЧЕЕ ПРОСТРАНСТВО
      </p>
      <h1>{{ isRegistration ? 'Создать аккаунт' : 'Вход в систему' }}</h1>
      <p class="login-subtitle">
        {{ isRegistration ? 'Зарегистрируйтесь с помощью email и пароля' : 'Введите email и пароль для входа' }}
      </p>

      <p
        v-if="auth.logoutError"
        class="form-error"
        role="status"
      >
        {{ auth.logoutError }}
      </p>

      <form
        class="login-form"
        @submit.prevent="submit"
      >
        <label v-if="isRegistration">
          Имя
          <input
            v-model.trim="name"
            name="name"
            type="text"
            autocomplete="name"
            minlength="1"
            maxlength="120"
            required
          >
        </label>
        <label>
          Электронная почта
          <input
            v-model.trim="email"
            name="email"
            type="email"
            autocomplete="email"
            maxlength="254"
            required
          >
        </label>
        <label v-if="isRegistration">
          Телефон <span class="optional-label">необязательно</span>
          <input
            v-model.trim="phone"
            name="phone"
            type="tel"
            autocomplete="tel"
            minlength="5"
            maxlength="32"
          >
        </label>
        <label>
          Пароль
          <input
            v-model="password"
            name="password"
            type="password"
            :autocomplete="isRegistration ? 'new-password' : 'current-password'"
            minlength="8"
            maxlength="128"
            required
          >
        </label>
        <label v-if="isRegistration">
          Повторите пароль
          <input
            v-model="passwordConfirmation"
            name="passwordConfirmation"
            type="password"
            autocomplete="new-password"
            minlength="8"
            maxlength="128"
            required
          >
        </label>

        <p
          v-if="errorMessage"
          class="form-error"
          role="alert"
        >
          {{ errorMessage }}
        </p>
        <Button
          class="submit-button"
          type="submit"
          :label="loading ? 'Подождите…' : isRegistration ? 'Зарегистрироваться' : 'Войти'"
          :disabled="loading"
        />
      </form>

      <p class="mode-switch">
        {{ isRegistration ? 'Уже есть аккаунт?' : 'Впервые в системе?' }}
        <button
          type="button"
          @click="switchMode"
        >
          {{ isRegistration ? 'Войти' : 'Создать аккаунт' }}
        </button>
      </p>
      <p
        v-if="isRegistration"
        class="offline-note"
      >
        Аккаунт создаётся локально и доступен сразу — подтверждение по почте не требуется.
      </p>
      <router-link
        to="/"
        class="back-link"
      >← На главную</router-link>
    </section>
  </main>
</template>

<style scoped>
.login-page { min-height: 100vh; display: grid; place-items: center; padding: 32px 16px; background: var(--bg-page); color: var(--text-primary); }
.login-brand { position: absolute; top: 28px; left: max(24px, calc((100vw - 1120px) / 2)); text-decoration: none; }
.login-card { width: min(100%, 440px); padding: 32px; border: 1px solid var(--border-default); border-radius: 16px; background: var(--bg-surface); }
.login-card h1 { margin: 8px 0; font-size: 30px; }
.login-subtitle { margin: 0 0 24px; color: var(--text-secondary); }
.login-form { display: grid; gap: 16px; }
.login-form label { display: grid; gap: 7px; color: var(--text-secondary); font-size: 14px; }
.login-form input { width: 100%; padding: 12px 14px; border: 1px solid var(--border-default); border-radius: 8px; background: var(--bg-input); color: var(--text-primary); font: inherit; }
.login-form input:focus { outline: 2px solid var(--red-500); outline-offset: 1px; }
.optional-label { color: var(--text-muted); font-size: 12px; }
.submit-button { width: 100%; justify-content: center; }
.form-error { margin: 0; color: var(--red-400); font-size: 14px; }
.mode-switch { margin: 20px 0 0; color: var(--text-secondary); text-align: center; }
.mode-switch button, .back-link { color: var(--red-400); }
.mode-switch button { margin-left: 4px; padding: 0; border: 0; background: transparent; font: inherit; cursor: pointer; }
.offline-note { margin: 16px 0 0; color: var(--text-muted); font-size: 12px; text-align: center; }
.back-link { display: block; margin-top: 20px; text-align: center; text-decoration: none; }
@media (max-width: 520px) { .login-brand { position: static; margin-bottom: 20px; } .login-page { align-content: center; } .login-card { padding: 24px; } }
</style>
