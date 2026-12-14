<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Button from 'primevue/button'
import PageHeading from '../components/PageHeading.vue'
import OrderTimeline from '../components/OrderTimeline.vue'
import { useOrdersStore } from '../stores/orders'
import { allowedNextStatuses, orderStatuses, statusLabel } from '../utils/order-status'
import type { OrderStatus, ServiceOrder } from '../types'

const route = useRoute()
const router = useRouter()
const store = useOrdersStore()
const order = computed(() => store.orders.find((item) => item.id === route.params.id) ?? null)
const technicians = computed(() => store.staff.filter((person) => person.role === 'TECHNICIAN'))
const status = ref<OrderStatus | ''>('')
const taskTitle = ref('')
const taskAssignee = ref('')
const busy = ref(false)
const errorMessage = ref('')

async function load() {
  errorMessage.value = ''
  try {
    const loaded = await store.fetchOrder(String(route.params.id))
    status.value = loaded.status
    await store.fetchStaff()
  } catch {
    errorMessage.value = store.error
  }
}

onMounted(() => { void load() })
watch(() => route.params.id, () => { void load() })

async function saveStatus() {
  if (!order.value || !status.value) return
  busy.value = true
  try {
    const updated = await store.changeStatus(order.value, status.value)
    status.value = updated.status
  } catch {
    errorMessage.value = store.error
  } finally {
    busy.value = false
  }
}

async function assignTechnician(event: Event) {
  if (!order.value) return
  const assignedToId = (event.target as HTMLSelectElement).value || null
  try {
    await store.assign(order.value, assignedToId)
  } catch {
    errorMessage.value = store.error
  }
}

async function addTask() {
  if (!order.value || !taskTitle.value.trim()) return
  try {
    await store.addTask(order.value, taskTitle.value.trim(), taskAssignee.value || null)
    taskTitle.value = ''
    taskAssignee.value = ''
  } catch {
    errorMessage.value = store.error
  }
}

async function toggleTask(item: ServiceOrder, taskId: string, completed: boolean) {
  try {
    await store.changeTask(item, taskId, { completed })
  } catch {
    errorMessage.value = store.error
  }
}

async function assignTask(item: ServiceOrder, taskId: string, event: Event) {
  const assignedToId = (event.target as HTMLSelectElement).value || null
  try {
    await store.changeTask(item, taskId, { assignedToId })
  } catch {
    errorMessage.value = store.error
  }
}

async function deleteTask(item: ServiceOrder, taskId: string) {
  try {
    await store.removeTask(item, taskId)
  } catch {
    errorMessage.value = store.error
  }
}

const statusChoices = computed(() => order.value ? [order.value.status, ...allowedNextStatuses(order.value.status)] : [])
</script>

<template>
  <PageHeading
    :title="`Заказ №${order?.number ?? ''}`"
    description="Карточка заказа в локальной базе"
  >
    <Button
      label="К списку заказов"
      severity="secondary"
      outlined
      @click="router.push('/staff/orders')"
    />
  </PageHeading>
  <p
    v-if="errorMessage"
    class="error-text"
    role="alert"
  >
    {{ errorMessage }} <button
      type="button"
      @click="load"
    >
      Повторить
    </button>
  </p>
  <p
    v-if="!order && !errorMessage"
    class="board-message"
  >
    Загружаем карточку заказа…
  </p>
  <div
    v-if="order"
    class="detail-grid"
  >
    <section class="detail-card">
      <div class="detail-card-head">
        <h2>Заказ №{{ order.number }}</h2><span
          class="status-pill"
          :class="`status-${order.status}`"
        >{{ statusLabel(order.status) }}</span>
      </div>
      <dl>
        <div><dt>Клиент</dt><dd>{{ order.customer }}</dd></div>
        <div><dt>Телефон</dt><dd><a :href="`tel:${order.phone}`">{{ order.phone }}</a></dd></div>
        <div><dt>Устройство</dt><dd>{{ order.device }}</dd></div>
        <div><dt>Неисправность</dt><dd>{{ order.issue }}</dd></div>
        <div><dt>Дата приёма</dt><dd>{{ new Date(order.date).toLocaleString('ru-RU') }}</dd></div>
        <div><dt>Стоимость</dt><dd>{{ order.amount.toLocaleString('ru-RU') }} ₽</dd></div>
      </dl>
      <label class="status-editor">Ответственный мастер
        <select
          :value="order.assignedTo?.id ?? ''"
          @change="assignTechnician"
        >
          <option value="">Не назначен</option>
          <option
            v-for="person in technicians"
            :key="person.id"
            :value="person.id"
          >{{ person.name }}</option>
        </select>
      </label>
      <label class="status-editor">Статус заказа
        <select v-model="status">
          <option
            v-for="item in statusChoices"
            :key="item"
            :value="item"
          >{{ statusLabel(item) }}</option>
        </select>
      </label>
      <div class="detail-actions">
        <Button
          label="Сохранить статус"
          :disabled="!status || busy"
          :loading="busy"
          @click="saveStatus"
        />
        <Button
          label="Квитанция"
          severity="secondary"
          outlined
          @click="router.push(`/staff/orders/${order.id}/receipt`)"
        />
      </div>
    </section>
    <section class="detail-card task-card">
      <h2>Задачи по заказу</h2>
      <p
        v-if="!order.tasks.length"
        class="muted"
      >
        Добавьте чек-лист работ для сотрудников сервиса.
      </p>
      <ul class="task-list">
        <li
          v-for="task in order.tasks"
          :key="task.id"
        >
          <label><input
            type="checkbox"
            :checked="task.completed"
            @change="toggleTask(order!, task.id, ($event.target as HTMLInputElement).checked)"
          ><span :class="{ completed: task.completed }">{{ task.title }}</span></label>
          <select
            :value="task.assignedToId ?? ''"
            :aria-label="`Исполнитель задачи ${task.title}`"
            @change="assignTask(order!, task.id, $event)"
          >
            <option value="">
              Без исполнителя
            </option>
            <option
              v-for="person in store.staff"
              :key="person.id"
              :value="person.id"
            >
              {{ person.name }}
            </option>
          </select>
          <button
            type="button"
            aria-label="Удалить задачу"
            @click="deleteTask(order!, task.id)"
          >
            Удалить
          </button>
        </li>
      </ul>
      <form
        class="task-create"
        @submit.prevent="addTask"
      >
        <input
          v-model="taskTitle"
          maxlength="160"
          placeholder="Например, заказать дисплей"
          aria-label="Название задачи"
        >
        <select
          v-model="taskAssignee"
          aria-label="Назначить сотрудника"
        >
          <option value="">
            Без исполнителя
          </option>
          <option
            v-for="person in store.staff"
            :key="person.id"
            :value="person.id"
          >
            {{ person.name }}
          </option>
        </select>
        <Button
          label="Добавить задачу"
          type="submit"
          :disabled="!taskTitle.trim()"
        />
      </form>
    </section>
    <section class="detail-card">
      <h2>История ремонта для клиента</h2>
      <OrderTimeline :history="order.history" />
      <p class="muted">
        Статус и история обновляются в базе и доступны клиенту после входа в аккаунт или проверки заказа.
      </p>
    </section>
  </div>
</template>

<style scoped>
.detail-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.detail-card{padding:20px;border:1px solid var(--border-subtle);border-radius:12px;background:var(--bg-surface)}
.detail-card h2{margin:0 0 16px;font-size:18px}
.detail-card-head{display:flex;align-items:center;justify-content:space-between}
.detail-card dl{display:grid;gap:12px}
.detail-card dl>div{display:grid;grid-template-columns:140px 1fr;gap:10px}
.detail-card dt,.muted{color:var(--text-muted)}
.detail-card dd{margin:0;color:var(--text-primary)}
.status-editor{display:grid;gap:6px;margin-top:16px;color:var(--text-secondary)}
.status-editor select,.task-create input,.task-create select,.task-list select{min-height:40px;padding:8px;border:1px solid var(--border-default);border-radius:7px;background:var(--bg-input);color:var(--text-primary)}
.detail-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.task-card{grid-column:span 2}
.task-list{display:grid;gap:8px;margin:0;padding:0;list-style:none}
.task-list li{display:grid;grid-template-columns:minmax(0,1fr) 180px auto;align-items:center;gap:10px;padding:10px;border:1px solid var(--border-subtle);border-radius:8px}
.task-list li label{display:flex;align-items:center;gap:8px;color:var(--text-primary)}
.task-list .completed{text-decoration:line-through;color:var(--text-muted)}
.task-list li>button{border:0;background:transparent;color:var(--red-400);cursor:pointer}
.task-create{display:grid;grid-template-columns:minmax(160px,1fr) 180px auto;gap:8px;margin-top:16px}
@media(max-width:900px){.detail-grid{grid-template-columns:1fr}.task-card{grid-column:auto}.task-list li,.task-create{grid-template-columns:1fr}}
</style>
