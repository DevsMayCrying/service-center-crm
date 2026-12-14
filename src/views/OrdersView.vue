<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import PageHeading from '../components/PageHeading.vue'
import { useOrdersStore } from '../stores/orders'
import { allowedNextStatuses, orderStatuses, statusLabel } from '../utils/order-status'
import type { OrderStatus, ServiceOrder } from '../types'

const router = useRouter()
const store = useOrdersStore()
const movingOrder = ref<string | null>(null)
const busyOrder = ref<string | null>(null)
const actionError = ref('')
const activeStatuses = orderStatuses.filter(({ value }) => value !== 'cancelled' && value !== 'issued')
const cancelledOrders = computed(() => store.orders.filter((order) => order.status === 'cancelled'))

onMounted(() => {
  void Promise.all([store.fetchOrders(), store.fetchStaff()]).catch(() => undefined)
})

function ordersFor(status: OrderStatus) {
  return store.orders.filter((order) => order.status === status)
}

function canMove(order: ServiceOrder, next: OrderStatus) {
  return allowedNextStatuses(order.status).includes(next)
}

async function move(order: ServiceOrder, next: OrderStatus) {
  if (!canMove(order, next)) return
  busyOrder.value = order.id
  actionError.value = ''
  try {
    await store.changeStatus(order, next)
  } catch {
    actionError.value = store.error
  } finally {
    busyOrder.value = null
    movingOrder.value = null
  }
}

function onDrop(status: OrderStatus) {
  if (!movingOrder.value) return
  const order = store.orders.find((item) => item.id === movingOrder.value)
  if (order) void move(order, status)
}
</script>

<template>
  <PageHeading
    title="Заказы"
    description="Канбан-доска заказов из локальной базы SQLite"
  >
    <Button
      class="orders-action orders-refresh"
      label="Обновить"
      icon="pi pi-refresh"
      severity="secondary"
      outlined
      :loading="store.loading"
      @click="store.fetchOrders()"
    />
    <Button
      class="orders-action new-order-button"
      label="Новый заказ"
      icon="pi pi-plus"
      @click="router.push('/staff/orders/new')"
    />
  </PageHeading>
  <p
    v-if="store.error"
    class="error-text"
    role="alert"
  >
    {{ store.error }}
  </p>
  <p
    v-if="actionError"
    class="error-text"
    role="alert"
  >
    {{ actionError }}
  </p>
  <div
    v-if="store.loading && !store.orders.length"
    class="board-message"
  >
    Загружаем заказы…
  </div>
  <div
    v-else-if="!store.error || store.orders.length"
    class="kanban-board"
    aria-label="Доска статусов заказов"
  >
    <section
      v-for="column in activeStatuses"
      :key="column.value"
      class="kanban-column"
      @dragover.prevent
      @drop.prevent="onDrop(column.value)"
    >
      <header class="kanban-column-head">
        <h2>{{ column.label }}</h2>
        <span>{{ ordersFor(column.value).length }}</span>
      </header>
      <p
        v-if="!ordersFor(column.value).length"
        class="kanban-empty"
      >
        Перетащите заказ сюда
      </p>
      <article
        v-for="order in ordersFor(column.value)"
        :key="order.id"
        class="kanban-card"
        :class="{ dragging: movingOrder === order.id }"
        draggable="true"
        @dragstart="movingOrder = order.id"
        @dragend="movingOrder = null"
      >
        <button
          type="button"
          class="kanban-order-link"
          @click="router.push(`/staff/orders/${order.id}`)"
        >
          <strong>Заказ №{{ order.number }}</strong>
          <span>{{ order.customer }} · {{ order.phone }}</span>
          <b>{{ order.device }}</b>
          <span>{{ order.issue }}</span>
          <small v-if="order.assignedTo">Мастер: {{ order.assignedTo.name }}</small>
          <small
            v-else
            class="unassigned"
          >Мастер не назначен</small>
        </button>
        <footer>
          <select
            :aria-label="`Изменить статус заказа ${order.number}`"
            :value="order.status"
            :disabled="busyOrder === order.id"
            @change="move(order, ($event.target as HTMLSelectElement).value as OrderStatus)"
          >
            <option :value="order.status">
              {{ statusLabel(order.status) }}
            </option>
            <option
              v-for="status in allowedNextStatuses(order.status)"
              :key="status"
              :value="status"
            >
              {{ statusLabel(status) }}
            </option>
          </select>
          <span>{{ order.amount.toLocaleString('ru-RU') }} ₽</span>
        </footer>
      </article>
    </section>
  </div>
  <section class="closed-orders">
    <details>
      <summary>Завершённые / отменённые ({{ cancelledOrders.length + ordersFor('issued').length }})</summary>
      <div class="closed-order-list">
        <button
          v-for="order in [...ordersFor('issued'), ...cancelledOrders]"
          :key="order.id"
          type="button"
          @click="router.push(`/staff/orders/${order.id}`)"
        >
          №{{ order.number }} · {{ order.customer }} · {{ statusLabel(order.status) }}
        </button>
        <p v-if="!cancelledOrders.length && !ordersFor('issued').length">
          Завершённых заказов пока нет
        </p>
      </div>
    </details>
  </section>
</template>

<style scoped>
.kanban-board{display:grid;width:100%;max-width:1180px;margin:0 auto;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;padding:2px 0 16px;align-items:start}
.kanban-column{min-height:320px;padding:12px;border:1px solid var(--border-subtle);border-radius:12px;background:var(--bg-surface)}
.kanban-column-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
.kanban-column-head h2{margin:0;font-size:16px}
.kanban-column-head>span{display:grid;place-items:center;min-width:28px;height:28px;border-radius:20px;background:var(--bg-elevated);color:var(--text-primary)}
.kanban-card{margin-bottom:10px;padding:12px;border:1px solid var(--border-default);border-radius:10px;background:var(--bg-elevated);cursor:grab}
.kanban-card.dragging{opacity:.5}
.kanban-order-link{display:grid;gap:7px;width:100%;padding:0;border:0;background:none;color:var(--text-secondary);text-align:left;cursor:pointer}
.kanban-order-link strong,.kanban-order-link b{color:var(--text-primary)}
.kanban-order-link small{color:var(--text-muted)}
.kanban-order-link .unassigned{color:var(--red-400)}
.kanban-card footer{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:12px}
.kanban-card select{min-width:0;max-width:70%;padding:6px;border:1px solid var(--border-default);border-radius:6px;background:var(--bg-input);color:var(--text-primary)}
.kanban-card footer span{font-size:12px;color:var(--text-muted)}
.kanban-empty,.board-message{padding:18px 8px;color:var(--text-muted);font-size:13px;text-align:center}
.closed-orders{margin-top:16px}
.closed-order-list{display:grid;gap:8px;padding:12px}
.closed-order-list button{padding:10px;border:1px solid var(--border-subtle);border-radius:8px;background:var(--bg-surface);color:var(--text-primary);text-align:left}
.orders-action{min-height:44px}.orders-refresh{border-color:var(--border-default)!important;color:var(--text-secondary)!important}.orders-refresh:hover{border-color:var(--red-500)!important;color:var(--red-400)!important}.new-order-button{min-width:150px;justify-content:center}.new-order-button :deep(.p-button-label){width:100%;text-align:center}
@media(max-width:1100px){.kanban-board{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:620px){.kanban-board{grid-template-columns:1fr}}
</style>
