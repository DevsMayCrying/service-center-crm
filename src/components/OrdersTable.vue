<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import InputText from 'primevue/inputtext'
import { orders } from '../data'
const props = withDefaults(defineProps<{ compact?: boolean }>(), { compact: false })
const search = ref(''); const router = useRouter()
const rows = computed(() => orders.filter(o => `${o.id} ${o.customer} ${o.device} ${o.status}`.toLowerCase().includes(search.value.toLowerCase())).slice(0, props.compact ? 4 : undefined))
function openOrder(id: string) { router.push(`/staff/orders/${id}`) }
</script>
<template>
  <section class="table-card">
    <header class="table-toolbar"><div><h2>Заказы</h2><p>{{ rows.length }} записей</p></div><InputText v-model="search" placeholder="Поиск по заказам" aria-label="Поиск по заказам" /></header>
    <div class="table-scroll"><table><thead><tr><th>Заказ</th><th>Клиент</th><th>Устройство</th><th>Статус</th><th>Дата</th><th>Сумма</th></tr></thead><tbody><tr v-for="order in rows" :key="order.id" tabindex="0" @click="openOrder(order.id)" @keydown.enter="openOrder(order.id)"><td><strong>{{ order.id }}</strong></td><td>{{ order.customer }}</td><td>{{ order.device }}</td><td><span class="status-pill" :class="order.status==='Готов'?'success':''">{{ order.status }}</span></td><td>{{ order.date.slice(5).split('-').reverse().join('.') }}</td><td>{{ order.price.toLocaleString('ru-RU') }} ₽</td></tr><tr v-if="!rows.length"><td colspan="6" class="empty">Ничего не найдено</td></tr></tbody></table></div>
  </section>
</template>
