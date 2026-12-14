<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import PageHeading from '../components/PageHeading.vue'
import { listAllOrders } from '../api/orders'
import type { ServiceOrder } from '../types'

const orders = ref<ServiceOrder[]>([])
const loading = ref(true)
const error = ref('')
const now = new Date()
const currentMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
const previousMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))
const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1))
const periodLabel = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(currentMonth)

const issuedOrders = computed(() => orders.value.flatMap((order) => {
  const issuedEntry = [...order.history].reverse().find((entry) => entry.to === 'issued')
  return issuedEntry ? [{ order, issuedAt: new Date(issuedEntry.createdAt) }] : []
}))
const completedThisMonth = computed(() => issuedOrders.value.filter(({ issuedAt }) => issuedAt >= currentMonth && issuedAt < nextMonth))
const revenue = computed(() => completedThisMonth.value.reduce((sum, { order }) => sum + order.amount, 0))
const averageTicket = computed(() => completedThisMonth.value.length ? revenue.value / completedThisMonth.value.length : 0)
const averageRepairDays = computed(() => {
  if (!completedThisMonth.value.length) return null
  const totalDays = completedThisMonth.value.reduce((sum, { order, issuedAt }) => {
    return sum + Math.max(0, issuedAt.getTime() - new Date(order.date).getTime()) / 86_400_000
  }, 0)
  return totalDays / completedThisMonth.value.length
})
const monthlyOrders = computed(() => Array.from({ length: 6 }, (_, index) => {
  const start = new Date(Date.UTC(currentMonth.getUTCFullYear(), currentMonth.getUTCMonth() - 5 + index, 1))
  const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1))
  return {
    label: new Intl.DateTimeFormat('ru-RU', { month: 'short', timeZone: 'UTC' }).format(start),
    count: orders.value.filter((order) => {
      const createdAt = new Date(order.date)
      return createdAt >= start && createdAt < end
    }).length,
  }
}))
const maxMonthlyOrders = computed(() => Math.max(1, ...monthlyOrders.value.map(({ count }) => count)))

async function load() {
  loading.value = true
  error.value = ''
  try {
    orders.value = await listAllOrders()
  } catch {
    error.value = 'Не удалось загрузить отчёты. Повторите попытку.'
  } finally {
    loading.value = false
  }
}

onMounted(() => { void load() })
</script>

<template>
  <PageHeading
    title="Отчёты"
    :description="`Данные сервисного центра за ${periodLabel}`"
  />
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
    Загружаем данные отчёта…
  </p>
  <template v-else>
    <div class="stats-grid">
      <article class="stat-card">
        <strong>{{ revenue.toLocaleString('ru-RU') }} ₽</strong><span>Выручка по выданным заказам</span>
      </article>
      <article class="stat-card">
        <strong>{{ completedThisMonth.length }}</strong><span>Заказов выдано</span>
      </article>
      <article class="stat-card">
        <strong>{{ completedThisMonth.length ? `${Math.round(averageTicket).toLocaleString('ru-RU')} ₽` : '—' }}</strong><span>Средний чек</span>
      </article>
      <article class="stat-card">
        <strong>{{ averageRepairDays === null ? '—' : `${averageRepairDays.toFixed(1)} дня` }}</strong><span>Средний срок ремонта</span>
      </article>
    </div>
    <section class="detail-card report-card">
      <h2>Новые заказы по месяцам</h2>
      <p class="muted">
        Последние шесть календарных месяцев
      </p>
      <div
        class="report-bars"
        aria-label="Количество новых заказов по месяцам"
      >
        <div
          v-for="month in monthlyOrders"
          :key="month.label"
          class="report-bar"
        >
          <strong>{{ month.count }}</strong>
          <div class="report-bar-track">
            <i :style="{ height: `${month.count / maxMonthlyOrders * 100}%` }" />
          </div>
          <small>{{ month.label }}</small>
        </div>
      </div>
      <p
        v-if="!orders.length"
        class="muted"
      >
        В базе пока нет заказов.
      </p>
    </section>
  </template>
</template>

<style scoped>
.stats-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin-bottom:20px}
.stat-card,.report-card{padding:18px;border:1px solid var(--border-subtle);border-radius:12px;background:var(--bg-surface)}
.stat-card{display:grid;gap:8px}
.stat-card strong{color:var(--text-primary);font-size:26px}
.stat-card span,.muted{color:var(--text-muted);font-size:13px}
.report-card h2{margin:0;font-size:18px}
.report-card>.muted{margin:8px 0 20px}
.report-bars{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));align-items:end;gap:12px;min-height:180px}
.report-bar{display:grid;grid-template-rows:auto 1fr auto;justify-items:center;gap:8px;height:180px}
.report-bar strong,.report-bar small{color:var(--text-secondary)}
.report-bar-track{display:flex;align-items:end;width:100%;height:100%;overflow:hidden;border-radius:6px;background:var(--bg-elevated)}
.report-bar-track i{display:block;width:100%;min-height:0;border-radius:6px 6px 0 0;background:var(--red-500)}
@media(max-width:900px){.stats-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style>
