<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import axios from 'axios'
import { useRoute, useRouter } from 'vue-router'
import PageHeading from '../components/PageHeading.vue'
import OrderTimeline from '../components/OrderTimeline.vue'
import { createClientFeedback } from '../api/client-portal'
import type { ServiceOrder } from '../types'
import { useOrdersStore } from '../stores/orders'

const route = useRoute()
const router = useRouter()
const store = useOrdersStore()
const order = ref<ServiceOrder | null>(null)
const rating = ref(5)
const comment = ref('')
const loading = ref(true)
const submitting = ref(false)
const error = ref('')
const success = ref(false)
const canReview = computed(() => order.value?.status === 'issued' && !order.value.feedback)

async function load() {
  loading.value = true
  error.value = ''
  try {
    order.value = await store.fetchOrder(String(route.params.id))
  } catch {
    error.value = store.error
  } finally {
    loading.value = false
  }
}

async function submit() {
  if (!order.value || !canReview.value) return
  submitting.value = true
  error.value = ''
  try {
    const feedback = await createClientFeedback({
      orderId: order.value.id,
      rating: rating.value,
      ...(comment.value.trim() ? { comment: comment.value.trim() } : {}),
    })
    order.value = { ...order.value, feedback }
    success.value = true
  } catch (cause) {
    error.value = axios.isAxiosError<{ error?: string }>(cause)
      ? cause.response?.data?.error ?? 'Не удалось сохранить отзыв.'
      : 'Не удалось сохранить отзыв.'
  } finally {
    submitting.value = false
  }
}

onMounted(() => { void load() })
</script>

<template>
  <main class="client-page">
    <header class="client-top">
      <router-link
        to="/me"
        class="brand-text"
      >← Мои заказы</router-link><span v-if="order">Заказ №{{ order.number }}</span>
    </header>
    <PageHeading
      title="Отзыв о ремонте"
      :description="order ? `${order.device} · ${order.issue}` : 'Поделитесь впечатлением о ремонте'"
    />
    <p
      v-if="error"
      class="error-text"
      role="alert"
    >
      {{ error }} <button
        v-if="!order"
        type="button"
        @click="load"
      >
        Повторить
      </button>
    </p>
    <p
      v-else-if="loading"
      class="board-message"
    >
      Загружаем заказ…
    </p>
    <section
      v-else-if="order"
      class="feedback-card"
    >
      <p
        v-if="order.feedback || success"
        class="feedback-success"
        role="status"
      >
        Спасибо! Ваш отзыв сохранён.
      </p>
      <template v-else-if="canReview">
        <form
          class="feedback-form"
          @submit.prevent="submit"
        >
          <label for="feedback-rating">Оценка</label>
          <select
            id="feedback-rating"
            v-model.number="rating"
          >
            <option
              v-for="value in 5"
              :key="value"
              :value="6 - value"
            >
              {{ 6 - value }} из 5
            </option>
          </select>
          <label for="feedback-comment">Комментарий <span>необязательно</span></label>
          <textarea
            id="feedback-comment"
            v-model="comment"
            maxlength="2000"
            rows="5"
            placeholder="Расскажите о вашем опыте"
          />
          <button
            type="submit"
            :disabled="submitting"
          >
            {{ submitting ? 'Сохраняем…' : 'Отправить отзыв' }}
          </button>
        </form>
      </template>
      <p
        v-else
        class="feedback-note"
      >
        Отзыв можно оставить после выдачи устройства.
      </p>
      <OrderTimeline :history="order.history" />
    </section>
  </main>
</template>

<style scoped>
.feedback-card{display:grid;gap:20px;padding:20px;border:1px solid var(--border-subtle);border-radius:12px;background:var(--bg-surface)}
.feedback-form{display:grid;gap:10px;max-width:560px}
.feedback-form label{color:var(--text-secondary)}
.feedback-form label span,.feedback-note{color:var(--text-muted)}
.feedback-form select,.feedback-form textarea{padding:10px;border:1px solid var(--border-default);border-radius:8px;background:var(--bg-input);color:var(--text-primary);font:inherit}
.feedback-form button{justify-self:start;min-height:42px;padding:0 16px;border:0;border-radius:8px;background:var(--red-500);color:#fff;font:inherit;cursor:pointer}
.feedback-form button:disabled{opacity:.6;cursor:wait}
.feedback-success{margin:0;color:var(--text-secondary)}
.feedback-note{margin:0}
</style>
