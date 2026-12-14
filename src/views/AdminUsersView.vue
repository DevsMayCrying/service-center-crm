<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import axios from 'axios'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import PageHeading from '../components/PageHeading.vue'
import { createUser, deleteUser, listUsers, updateUserStatus, type StaffUser } from '../api/users'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const show = ref(false)
const loading = ref(false)
const error = ref('')
const formError = ref('')
const users = ref<StaffUser[]>([])
const form = ref({ name: '', email: '', phone: '', role: 'TECHNICIAN' as 'ADMIN' | 'TECHNICIAN' | 'CUSTOMER', password: 'Service12345' })
let refreshTimer: ReturnType<typeof setInterval> | undefined

function roleLabel(role: StaffUser['role']) {
  return role === 'ADMIN' ? 'Администратор' : role === 'TECHNICIAN' ? 'Мастер' : 'Клиент'
}

async function load() {
  if (loading.value) return
  loading.value = true
  error.value = ''
  try { users.value = await listUsers() }
  catch (cause) { error.value = axios.isAxiosError<{ error?: string }>(cause) ? cause.response?.data?.error ?? 'Не удалось загрузить пользователей' : 'Не удалось загрузить пользователей' }
  finally { loading.value = false }
}

function statusLabel(status: StaffUser['status']) {
  if (status === 'ACTIVE') return 'Активен'
  if (status === 'VACATION') return 'В отпуске'
  if (status === 'INACTIVE') return 'Не активен'
  return '—'
}

function openCreate() {
  formError.value = ''
  show.value = true
}

async function save() {
  formError.value = ''
  if (!form.value.name.trim() || !form.value.email.trim()) {
    formError.value = 'Заполните имя и адрес электронной почты.'
    return
  }
  error.value = ''
  try {
    await createUser({ name: form.value.name, email: form.value.email, phone: form.value.phone || undefined, role: form.value.role, password: form.value.password })
    show.value = false
    form.value = { name: '', email: '', phone: '', role: 'TECHNICIAN', password: 'Service12345' }
    await load()
  } catch (cause) { error.value = axios.isAxiosError<{ error?: string }>(cause) ? cause.response?.data?.error ?? 'Не удалось создать пользователя' : 'Не удалось создать пользователя' }
}

async function toggleVacation(user: StaffUser) {
  error.value = ''
  try {
    await updateUserStatus(user.id, user.status === 'VACATION' ? 'AUTO' : 'VACATION')
    await load()
  } catch (cause) { error.value = axios.isAxiosError<{ error?: string }>(cause) ? cause.response?.data?.error ?? 'Не удалось изменить статус пользователя' : 'Не удалось изменить статус пользователя' }
}

async function removeUser(user: StaffUser) {
  if (!window.confirm(`Удалить пользователя «${user.name}» (${user.email})? Это действие нельзя отменить.`)) return
  error.value = ''
  try {
    await deleteUser(user.id)
    await load()
  } catch (cause) { error.value = axios.isAxiosError<{ error?: string }>(cause) ? cause.response?.data?.error ?? 'Не удалось удалить пользователя' : 'Не удалось удалить пользователя' }
}

onMounted(() => {
  void load()
  refreshTimer = setInterval(() => { void load() }, 30_000)
})
onUnmounted(() => {
  if (refreshTimer) clearInterval(refreshTimer)
})
</script>
<template>
  <PageHeading
    title="Пользователи"
    description="Сотрудники и уровни доступа"
  >
    <Button
      label="Добавить пользователя"
      icon="pi pi-plus"
      @click="openCreate"
    />
  </PageHeading>
  <p
    v-if="error"
    class="error-text"
    role="alert"
  >
    {{ error }}
  </p>
  <section class="table-card">
    <div class="table-scroll">
      <table>
        <thead><tr><th>Сотрудник</th><th>Эл. почта</th><th>Роль</th><th>Статус</th></tr></thead>
        <tbody>
          <tr
            v-for="user in users"
            :key="user.id"
          >
            <td><strong>{{ user.name }}</strong></td><td>{{ user.email }}</td><td>{{ roleLabel(user.role) }}</td><td>
              <div
                class="user-status-cell"
                :class="{ 'user-status-cell-customer': user.role === 'CUSTOMER' }"
              >
                <span
                  v-if="user.status === 'ACTIVE'"
                  class="status-pill success"
                >{{ statusLabel(user.status) }}</span>
                <span
                  v-else-if="user.status === 'VACATION'"
                  class="status-pill status-user-vacation"
                >{{ statusLabel(user.status) }}</span>
                <span
                  v-else-if="user.status === 'INACTIVE'"
                  class="status-pill status-user-inactive"
                >{{ statusLabel(user.status) }}</span>
                <span
                  v-else
                  class="user-status-empty"
                >{{ statusLabel(user.status) }}</span>
                <Button
                  v-if="user.role !== 'CUSTOMER'"
                  :label="user.status === 'VACATION' ? 'Вернуть' : 'В отпуск'"
                  :aria-label="user.status === 'VACATION' ? `Вернуть ${user.name} из отпуска` : `Отправить ${user.name} в отпуск`"
                  icon="pi pi-calendar"
                  text
                  size="small"
                  @click="toggleVacation(user)"
                />
                <button
                  type="button"
                  class="user-delete-button"
                  :disabled="user.id === auth.user?.id"
                  :aria-label="user.id === auth.user?.id ? 'Нельзя удалить текущую учётную запись' : `Удалить ${user.name}`"
                  :title="user.id === auth.user?.id ? 'Нельзя удалить текущую учётную запись' : `Удалить ${user.name}`"
                  @click="removeUser(user)"
                >
                  <svg
                    viewBox="0 0 16 16"
                    aria-hidden="true"
                  ><path d="m4 4 8 8m0-8-8 8" /></svg>
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="loading">
            <td
              colspan="4"
              class="empty"
            >
              Загрузка пользователей…
            </td>
          </tr>
          <tr v-else-if="!users.length">
            <td
              colspan="4"
              class="empty"
            >
              Пользователи не найдены
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
  <div
    v-if="show"
    class="dialog-backdrop"
    @click.self="show=false"
  >
    <section class="dialog-card">
      <button
        class="dialog-close"
        @click="show=false"
      >
        ×
      </button>
      <h2>Новый пользователь</h2>
      <label>Имя<InputText
        v-model="form.name"
        placeholder="Имя сотрудника"
        @update:model-value="formError=''"
      /></label>
      <label>Эл. почта<InputText
        v-model="form.email"
        type="email"
        placeholder="name@example.ru"
        @update:model-value="formError=''"
      /></label>
      <label>Телефон<InputText
        v-model="form.phone"
        type="tel"
        placeholder="+7 900 000-00-00"
      /></label>
      <label>Роль<select v-model="form.role"><option value="TECHNICIAN">Мастер</option><option value="ADMIN">Администратор</option><option value="CUSTOMER">Клиент</option></select></label>
      <label>Пароль<InputText
        v-model="form.password"
        type="password"
      /></label>
      <p
        v-if="formError"
        class="error-text"
        role="alert"
      >
        {{ formError }}
      </p>
      <Button
        label="Сохранить"
        @click="save"
      />
    </section>
  </div>
</template>
