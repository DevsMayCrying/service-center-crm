<script setup lang="ts">
import { ref } from 'vue'
import axios from 'axios'
import { useRouter } from 'vue-router'
import PageHeading from '../components/PageHeading.vue'
import { consumeOrderLink, requestOrderLink } from '../api/client-portal'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()
const orderNumber = ref('')
const phone = ref(auth.user?.phone ?? '')
const submitting = ref(false)
const error = ref('')

async function linkOrder() {
  error.value = ''
  const number = Number(orderNumber.value)
  if (!Number.isInteger(number) || number < 1) {
    error.value = 'Введите номер заказа из квитанции.'
    return
  }
  const normalizedPhone = phone.value.trim()
  if (normalizedPhone.length < 5) {
    error.value = 'Укажите телефон, на который был оформлен заказ.'
    return
  }
  submitting.value = true
  try {
    const { token } = await requestOrderLink(number, normalizedPhone)
    const result = await consumeOrderLink(token)
    auth.updatePhone(result.phone)
    await router.replace(`/me/orders/${encodeURIComponent(result.orderId)}`)
  } catch (cause) {
    error.value = axios.isAxiosError<{ error?: string }>(cause)
      ? cause.response?.data?.error ?? 'Не удалось привязать заказ.'
      : 'Не удалось привязать заказ.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="client-page">
    <header class="client-top">
      <router-link
        to="/me"
        class="brand-text"
      >← Мои заказы</router-link>
    </header>
    <PageHeading
      title="Привязать заказ"
      description="Добавьте заказ, оформленный на номер телефона вашего аккаунта."
    />
    <form
      class="link-card"
      @submit.prevent="linkOrder"
    >
      <label for="order-number">Номер заказа</label>
      <input
        id="order-number"
        v-model="orderNumber"
        type="number"
        min="1"
        step="1"
        required
        placeholder="Например, 1001"
      >
      <label for="order-phone">Телефон из заказа</label>
      <input
        id="order-phone"
        v-model="phone"
        type="tel"
        minlength="5"
        maxlength="32"
        required
        placeholder="+7 900 000-00-00"
      >
      <p class="link-phone">
        Телефон должен совпасть с номером в заказе. Если в аккаунте он ещё не указан, после привязки мы сохраним его в профиле.
      </p>
      <p
        v-if="error"
        class="error-text"
        role="alert"
      >
        {{ error }}
      </p>
      <button
        type="submit"
        :disabled="submitting"
      >
        {{ submitting ? 'Привязываем…' : 'Найти и привязать заказ' }}
      </button>
    </form>
  </main>
</template>

<style scoped>
.link-card{display:grid;gap:10px;max-width:520px;padding:20px;border:1px solid var(--border-subtle);border-radius:12px;background:var(--bg-surface)}
.link-card label{color:var(--text-secondary)}
.link-card input{min-height:42px;padding:10px;border:1px solid var(--border-default);border-radius:8px;background:var(--bg-input);color:var(--text-primary);font:inherit}
.link-phone,.link-note{margin:4px 0;color:var(--text-muted)}
.link-phone strong{color:var(--text-secondary)}
.link-card button{justify-self:start;min-height:42px;padding:0 16px;border:0;border-radius:8px;background:var(--red-500);color:#fff;font:inherit;cursor:pointer}
.link-card button:disabled{opacity:.6;cursor:not-allowed}
</style>
