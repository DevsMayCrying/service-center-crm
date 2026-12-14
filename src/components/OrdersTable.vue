<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import InputText from 'primevue/inputtext'
import { useOrdersStore } from '../stores/orders'
import { useAuthStore } from '../stores/auth'
import { statusLabel } from '../utils/order-status'
const props = withDefaults(defineProps<{ compact?: boolean }>(), { compact: false })
const search = ref(''); const router = useRouter(); const store = useOrdersStore(); const auth = useAuthStore()
const rows = computed(() => store.orders.filter(o => `${o.number} ${o.customer} ${o.device} ${statusLabel(o.status)}`.toLowerCase().includes(search.value.toLowerCase())).slice(0, props.compact ? 4 : undefined))
onMounted(() => { if (!store.orders.length) void store.fetchOrders().catch(() => undefined) })
function openOrder(id: string) { void router.push(auth.role === 'client' ? `/me/orders/${id}` : `/staff/orders/${id}`) }
</script>
<template>
  <section class="table-card">
    <header class="table-toolbar">
      <div><h2>{{ auth.role === 'client' ? 'Мои заказы' : 'Заказы' }}</h2><p>{{ store.total }} записей из локальной базы</p></div><InputText
        v-model="search"
        placeholder="Поиск по заказам"
        aria-label="Поиск по заказам"
      />
    </header>
    <p
      v-if="store.error"
      class="error-text"
      role="alert"
    >
      {{ store.error }} <button
        type="button"
        @click="store.fetchOrders()"
      >
        Повторить
      </button>
    </p>
    <div class="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Заказ</th><th v-if="auth.role !== 'client'">
              Клиент
            </th><th>Устройство</th><th>Статус</th><th>Дата</th><th>Сумма</th>
          </tr>
        </thead><tbody>
          <tr
            v-for="order in rows"
            :key="order.id"
            tabindex="0"
            @click="openOrder(order.id)"
            @keydown.enter="openOrder(order.id)"
          >
            <td><strong>№ {{ order.number }}</strong></td><td v-if="auth.role !== 'client'">
              {{ order.customer }}
            </td><td>{{ order.device }}</td><td>
              <span
                class="status-pill"
                :class="`status-${order.status}`"
              >{{ statusLabel(order.status) }}</span>
            </td><td>{{ new Date(order.date).toLocaleDateString('ru-RU') }}</td><td>{{ order.amount.toLocaleString('ru-RU') }} ₽</td>
          </tr><tr v-if="!store.loading&&!rows.length">
            <td
              :colspan="auth.role === 'client' ? 5 : 6"
              class="empty"
            >
              {{ store.error ? 'Не удалось загрузить заказы' : 'Заказов пока нет' }}
            </td>
          </tr><tr v-if="store.loading">
            <td
              :colspan="auth.role === 'client' ? 5 : 6"
              class="empty"
            >
              Загрузка заказов…
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
