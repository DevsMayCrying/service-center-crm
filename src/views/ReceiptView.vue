<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Button from 'primevue/button'
import PageHeading from '../components/PageHeading.vue'
import { useOrdersStore } from '../stores/orders'
import { statusLabel } from '../utils/order-status'

const route = useRoute()
const router = useRouter()
const store = useOrdersStore()
const order = computed(() => store.orders.find((item) => item.id === route.params.id) ?? null)
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    await store.fetchOrder(String(route.params.id))
  } catch {
    error.value = store.error
  } finally {
    loading.value = false
  }
}

function printReceipt() {
  window.print()
}

onMounted(() => { void load() })
</script>

<template>
  <PageHeading
    title="Квитанция"
    description="Квитанция по заказу сервисного центра"
  >
    <Button
      label="Печать"
      icon="pi pi-print"
      @click="printReceipt"
    />
    <Button
      label="К заказу"
      severity="secondary"
      outlined
      @click="router.push(`/staff/orders/${route.params.id}`)"
    />
  </PageHeading>
  <p
    v-if="error"
    class="error-text"
    role="alert"
  >
    {{ error }} <button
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
    Загружаем данные заказа…
  </p>
  <article
    v-else-if="order"
    class="receipt-page"
  >
    <header class="receipt-heading">
      <div>
        <p class="receipt-eyebrow">
          СЕРВИСНЫЙ ЦЕНТР
        </p>
        <h1>Квитанция о приёме техники</h1>
      </div>
      <strong>№ {{ order.number }}</strong>
    </header>
    <p class="receipt-date">
      Дата приёма: {{ new Date(order.date).toLocaleString('ru-RU') }}
    </p>
    <dl class="receipt-details">
      <div><dt>Клиент</dt><dd>{{ order.customer }}</dd></div>
      <div><dt>Телефон</dt><dd>{{ order.phone }}</dd></div>
      <div><dt>Устройство</dt><dd>{{ order.device }}</dd></div>
      <div><dt>Заявленная неисправность</dt><dd>{{ order.issue }}</dd></div>
      <div><dt>Текущий статус</dt><dd>{{ statusLabel(order.status) }}</dd></div>
      <div><dt>Ориентировочная стоимость</dt><dd>{{ order.amount.toLocaleString('ru-RU') }} ₽</dd></div>
      <div v-if="order.notes">
        <dt>Примечание</dt><dd>{{ order.notes }}</dd>
      </div>
    </dl>
    <p class="receipt-notice">
      Квитанция подтверждает приём устройства в сервисный центр. Итоговая стоимость согласовывается с клиентом до выполнения дополнительных работ.
    </p>
    <footer class="receipt-signatures">
      <div><span>Клиент</span><i /></div>
      <div><span>Представитель сервиса</span><i /></div>
    </footer>
  </article>
</template>

<style scoped>
.receipt-page{max-width:760px;margin:0 auto;padding:32px;border:1px solid var(--border-default);border-radius:12px;background:var(--bg-surface);color:var(--text-primary)}
.receipt-heading{display:flex;justify-content:space-between;align-items:start;gap:24px;padding-bottom:20px;border-bottom:1px solid var(--border-default)}
.receipt-heading h1{margin:0;font-size:24px}
.receipt-heading>strong{font-size:20px;white-space:nowrap}
.receipt-eyebrow{margin:0 0 8px;color:var(--text-muted);font-size:12px;letter-spacing:.12em}
.receipt-date{margin:20px 0;color:var(--text-secondary)}
.receipt-details{display:grid;gap:14px;margin:0}
.receipt-details>div{display:grid;grid-template-columns:220px 1fr;gap:14px}
.receipt-details dt{color:var(--text-muted)}
.receipt-details dd{margin:0}
.receipt-notice{margin:24px 0;color:var(--text-secondary);line-height:1.6}
.receipt-signatures{display:grid;grid-template-columns:1fr 1fr;gap:36px;margin-top:48px}
.receipt-signatures div{display:grid;gap:28px;color:var(--text-secondary);font-size:13px}
.receipt-signatures i{border-bottom:1px solid var(--text-muted)}
@media(max-width:600px){.receipt-page{padding:20px}.receipt-details>div{grid-template-columns:1fr;gap:4px}.receipt-heading h1{font-size:20px}}
@media print{
  :global(body *){visibility:hidden!important}
  .receipt-page,.receipt-page *{visibility:visible!important}
  .receipt-page{position:absolute;inset:0;width:100%;max-width:none;margin:0;padding:0;border:0;border-radius:0;background:#fff;color:#111;box-shadow:none}
  .receipt-page :deep(*){color:#111!important}
  .receipt-signatures i,.receipt-heading{border-color:#777}
}
</style>
