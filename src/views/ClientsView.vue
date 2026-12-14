<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import InputText from 'primevue/inputtext'
import PageHeading from '../components/PageHeading.vue'
import { useOrdersStore } from '../stores/orders'

const search = ref('')
const router = useRouter()
const store = useOrdersStore()
const clients = computed(() => {
  const grouped = new Map<string, { phone: string; name: string; orders: number }>()
  for (const order of store.orders) {
    const client = grouped.get(order.phone)
    if (client) client.orders += 1
    else grouped.set(order.phone, { phone: order.phone, name: order.customer, orders: 1 })
  }
  return [...grouped.values()].filter((client) => `${client.name} ${client.phone}`.toLowerCase().includes(search.value.toLowerCase()))
})

onMounted(() => { if (!store.orders.length) void store.fetchOrders().catch(() => undefined) })
</script>

<template>
  <PageHeading
    title="Клиенты"
    description="Клиенты и их заказы из локальной базы SQLite"
  />
  <p
    v-if="store.error"
    class="error-text"
    role="alert"
  >
    {{ store.error }}
  </p>
  <section class="table-card">
    <header class="table-toolbar">
      <div><h2>Клиенты</h2><p>{{ clients.length }} клиентов</p></div><InputText
        v-model="search"
        placeholder="Поиск по имени или телефону"
        aria-label="Поиск клиентов"
      />
    </header>
    <div class="table-scroll">
      <table>
        <thead><tr><th>Клиент</th><th>Телефон</th><th>Заказов в базе</th><th></th></tr></thead><tbody>
          <tr
            v-for="client in clients"
            :key="client.phone"
            tabindex="0"
            @click="router.push(`/staff/clients/${encodeURIComponent(client.phone)}`)"
            @keydown.enter="router.push(`/staff/clients/${encodeURIComponent(client.phone)}`)"
          >
            <td><strong>{{ client.name }}</strong></td><td>{{ client.phone }}</td><td>{{ client.orders }}</td><td>Открыть →</td>
          </tr>
          <tr v-if="!clients.length">
            <td
              colspan="4"
              class="empty"
            >
              {{ store.loading ? 'Загрузка клиентов…' : 'Клиенты не найдены' }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
