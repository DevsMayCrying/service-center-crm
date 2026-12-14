<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PageHeading from '../components/PageHeading.vue'
import OrderTimeline from '../components/OrderTimeline.vue'
import { useOrdersStore } from '../stores/orders'
import { statusLabel } from '../utils/order-status'

const route = useRoute()
const store = useOrdersStore()
const order = computed(() => store.orders.find((item) => item.id === route.params.id) ?? null)
const loadingError = ref('')
const loading = ref(true)

async function load() {
  loading.value = true
  loadingError.value = ''
  try {
    await store.fetchOrder(String(route.params.id))
  } catch {
    loadingError.value = store.error
  } finally {
    loading.value = false
  }
}

onMounted(() => { void load() })
watch(() => route.params.id, () => { void load() })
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
      title="Статус ремонта"
      :description="order ? `${order.device} · ${order.issue}` : 'Подробности ремонта вашего устройства'"
    />
    <p
      v-if="loadingError"
      class="error-text"
      role="alert"
    >
      {{ loadingError }} <button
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
      Загружаем статус заказа…
    </p>
    <section
      v-else-if="order"
      class="detail-grid client-order-detail"
    >
      <article class="detail-card">
        <div class="detail-card-head">
          <h2>Текущий этап</h2><span
            class="status-pill"
            :class="`status-${order.status}`"
          >{{ statusLabel(order.status) }}</span>
        </div>
        <dl><div><dt>Заказ</dt><dd>№{{ order.number }}</dd></div><div><dt>Устройство</dt><dd>{{ order.device }}</dd></div><div><dt>Неисправность</dt><dd>{{ order.issue }}</dd></div><div><dt>Принят</dt><dd>{{ new Date(order.date).toLocaleString('ru-RU') }}</dd></div><div><dt>Стоимость</dt><dd>{{ order.amount.toLocaleString('ru-RU') }} ₽</dd></div></dl>
        <p>Информация загружается из базы сервисного центра и обновляется при изменении этапа ремонта.</p>
        <router-link
          v-if="order.status === 'issued' && !order.feedback"
          class="feedback-link"
          :to="`/me/orders/${order.id}/feedback`"
        >Оставить отзыв</router-link>
        <p
          v-else-if="order.feedback"
          class="feedback-note"
        >
          Спасибо за ваш отзыв: {{ order.feedback.rating }} из 5.
        </p>
      </article>
      <article class="detail-card">
        <h2>История ремонта</h2>
        <OrderTimeline :history="order.history" />
      </article>
    </section>
  </main>
</template>

<style scoped>
.client-order-detail{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.detail-card{padding:20px;border:1px solid var(--border-subtle);border-radius:12px;background:var(--bg-surface)}
.detail-card h2{margin:0 0 16px;font-size:18px}
.detail-card-head{display:flex;align-items:center;justify-content:space-between}
.detail-card dl{display:grid;gap:12px}
.detail-card dl>div{display:grid;grid-template-columns:130px 1fr;gap:10px}
.detail-card dt,.detail-card>p{color:var(--text-muted)}
.detail-card dd{margin:0;color:var(--text-primary)}
.feedback-link{display:inline-flex;margin-top:12px;padding:10px 14px;border-radius:8px;background:var(--red-500);color:#fff;text-decoration:none}
.feedback-note{color:var(--text-muted)}
@media(max-width:760px){.client-order-detail{grid-template-columns:1fr}}
</style>
