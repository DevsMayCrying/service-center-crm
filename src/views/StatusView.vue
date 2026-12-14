<script setup lang="ts">
import { ref } from 'vue'
import Button from 'primevue/button'
import { getPublicOrderStatus } from '../api/orders'
import { statusLabel } from '../utils/order-status'
import type { OrderStatus } from '../types'
import { APP_NAME } from '../config'

const number = ref('')
const phone = ref('')
const loading = ref(false)
const error = ref('')
const result = ref<Awaited<ReturnType<typeof getPublicOrderStatus>> | null>(null)

async function lookup() {
  error.value = ''
  result.value = null
  const parsedNumber = Number(number.value)
  if (!Number.isInteger(parsedNumber) || parsedNumber <= 0 || phone.value.trim().length < 5) {
    error.value = 'Введите номер заказа и телефон, указанный при оформлении.'
    return
  }
  loading.value = true
  try {
    result.value = await getPublicOrderStatus(parsedNumber, phone.value.trim())
  } catch (cause) {
    error.value = 'Заказ не найден. Проверьте номер и телефон.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="status-page">
    <router-link
      to="/"
      class="brand-text"
    >{{ APP_NAME }}</router-link>
    <section class="status-card">
      <p class="eyebrow">
        ПРОВЕРКА ЗАКАЗА
      </p>
      <h1>Где моё устройство?</h1>
      <p>Введите номер заказа и номер телефона, указанный при сдаче устройства.</p>
      <form
        class="lookup-form"
        @submit.prevent="lookup"
      >
        <label>Номер заказа<input
          v-model.trim="number"
          inputmode="numeric"
          placeholder="Например, 1001"
          required
        ></label>
        <label>Телефон<input
          v-model.trim="phone"
          type="tel"
          autocomplete="tel"
          placeholder="+7 900 000-00-00"
          required
        ></label>
        <p
          v-if="error"
          class="error-text"
          role="alert"
        >
          {{ error }}
        </p>
        <Button
          type="submit"
          :label="loading ? 'Проверяем…' : 'Проверить статус'"
          :disabled="loading"
        />
      </form>
      <section
        v-if="result"
        class="lookup-result"
        aria-live="polite"
      >
        <div class="status-row">
          <span>Заказ №{{ result.number }}</span><strong>{{ statusLabel(result.status) }}</strong>
        </div>
        <p>{{ result.device }}</p>
        <ol class="public-history">
          <li
            v-for="(entry, index) in result.history"
            :key="`${entry.date}-${index}`"
          >
            <strong>{{ statusLabel(entry.status as OrderStatus) }}</strong>
            <time :datetime="entry.date">{{ new Date(entry.date).toLocaleString('ru-RU') }}</time>
            <span v-if="entry.comment">{{ entry.comment }}</span>
          </li>
        </ol>
      </section>
      <router-link
        to="/"
        class="text-link"
      >На главную →</router-link>
    </section>
  </main>
</template>

<style scoped>
.status-page{min-height:100vh;display:grid;place-items:center;gap:20px;padding:24px;background:var(--bg-page);color:var(--text-primary)}
.status-card{width:min(100%,560px);padding:28px;border:1px solid var(--border-default);border-radius:16px;background:var(--bg-surface)}
.status-card h1{margin:8px 0;font-size:28px}
.lookup-form{display:grid;gap:14px;margin:20px 0}
.lookup-form label{display:grid;gap:6px;color:var(--text-secondary)}
.lookup-form input{min-height:44px;padding:10px;border:1px solid var(--border-default);border-radius:8px;background:var(--bg-input);color:var(--text-primary)}
.lookup-result{margin:20px 0;padding:16px;border:1px solid var(--border-default);border-radius:10px;background:var(--bg-elevated)}
.status-row{display:flex;justify-content:space-between;gap:12px}
.status-row strong{color:var(--red-400)}
.public-history{display:grid;gap:12px;margin:16px 0 0;padding-left:22px}
.public-history li{display:grid;gap:4px}
.public-history time,.public-history span{color:var(--text-muted);font-size:13px}
.error-text{color:var(--red-400)}
</style>
