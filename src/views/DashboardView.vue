<script setup lang="ts">
import { computed, onMounted } from 'vue'
import PageHeading from '../components/PageHeading.vue'
import OrdersTable from '../components/OrdersTable.vue'
import { useOrdersStore } from '../stores/orders'
import { orderStatuses } from '../utils/order-status'

const store = useOrdersStore()
onMounted(() => { if (!store.orders.length) void store.fetchOrders().catch(() => undefined) })
const ready = computed(() => store.orders.filter((order) => order.status === 'ready').length)
const revenue = computed(() => store.orders.reduce((sum, order) => sum + order.amount, 0))
const statusCounts = computed(() => orderStatuses.map((status) => ({ ...status, count: store.orders.filter((order) => order.status === status.value).length })))
</script>

<template>
  <PageHeading
    title="Обзор"
    description="Текущая работа сервисного центра по данным локальной базы"
  />
  <p
    v-if="store.error"
    class="error-text"
    role="alert"
  >
    {{ store.error }}
  </p>
  <div class="stats-grid">
    <article class="stat-card">
      <strong>{{ store.orders.length }}</strong><span>Заказов в базе</span>
    </article>
    <article class="stat-card">
      <strong>{{ store.activeOrders.length }}</strong><span>Активных заказов</span>
    </article>
    <article class="stat-card">
      <strong>{{ ready }}</strong><span>Готовы к выдаче</span>
    </article>
    <article class="stat-card">
      <strong>{{ revenue.toLocaleString('ru-RU') }} ₽</strong><span>Сумма по заказам</span>
    </article>
  </div>
  <section class="status-overview">
    <h2>Заказы по этапам</h2>
    <div>
      <article
        v-for="status in statusCounts"
        :key="status.value"
      >
        <span>{{ status.label }}</span><strong>{{ status.count }}</strong>
      </article>
    </div>
  </section>
  <OrdersTable :compact="true" />
</template>

<style scoped>
.stats-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin-bottom:20px}
.stat-card,.status-overview{padding:18px;border:1px solid var(--border-subtle);border-radius:12px;background:var(--bg-surface)}
.stat-card{display:grid;gap:8px}
.stat-card strong{color:var(--text-primary);font-size:26px}
.stat-card span,.status-overview article span{color:var(--text-muted);font-size:13px}
.status-overview{margin-bottom:20px}
.status-overview h2{margin:0 0 14px;font-size:18px}
.status-overview>div{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
.status-overview article{display:flex;justify-content:space-between;gap:8px;padding:10px;border-radius:8px;background:var(--bg-elevated)}
.status-overview article strong{color:var(--text-primary)}
@media(max-width:900px){.stats-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.status-overview>div{grid-template-columns:repeat(3,minmax(0,1fr))}}
</style>
