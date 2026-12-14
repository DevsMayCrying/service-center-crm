<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Button from 'primevue/button'
import PageHeading from '../components/PageHeading.vue'
import { useOrdersStore } from '../stores/orders'
import { statusLabel } from '../utils/order-status'

const route = useRoute()
const router = useRouter()
const store = useOrdersStore()
const phone = computed(() => decodeURIComponent(String(route.params.id)))
const orders = computed(() => store.orders.filter((order) => order.phone === phone.value))
const client = computed(() => orders.value[0])

onMounted(() => { if (!store.orders.length) void store.fetchOrders().catch(() => undefined) })
</script>

<template>
  <PageHeading
    :title="client?.customer ?? 'Карточка клиента'"
    :description="phone"
  >
    <Button
      label="Клиенты"
      severity="secondary"
      outlined
      @click="router.push('/staff/clients')"
    />
  </PageHeading>
  <p
    v-if="store.error"
    class="error-text"
    role="alert"
  >
    {{ store.error }}
  </p>
  <section class="table-card">
    <header class="table-toolbar">
      <div><h2>Заказы клиента</h2><p>{{ orders.length }} заказов</p></div>
    </header>
    <div class="table-scroll">
      <table>
        <thead><tr><th>Номер</th><th>Устройство</th><th>Неисправность</th><th>Статус</th><th>Сумма</th></tr></thead><tbody>
          <tr
            v-for="order in orders"
            :key="order.id"
            tabindex="0"
            @click="router.push(`/staff/orders/${order.id}`)"
            @keydown.enter="router.push(`/staff/orders/${order.id}`)"
          >
            <td>№{{ order.number }}</td><td>{{ order.device }}</td><td>{{ order.issue }}</td><td>{{ statusLabel(order.status) }}</td><td>{{ order.amount.toLocaleString('ru-RU') }} ₽</td>
          </tr>
          <tr v-if="!orders.length">
            <td
              colspan="5"
              class="empty"
            >
              {{ store.loading ? 'Загрузка заказов…' : 'Заказы клиента не найдены' }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
