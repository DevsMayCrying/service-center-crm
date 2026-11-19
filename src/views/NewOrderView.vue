<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { z } from 'zod'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import Button from 'primevue/button'
import PageHeading from '../components/PageHeading.vue'
import { orders } from '../data'

const router = useRouter()
const orderSchema = z.object({
  customer: z.string().min(2, 'Укажите имя клиента'),
  phone: z.string().min(7, 'Укажите телефон'),
  device: z.string().min(2, 'Укажите устройство'),
  issue: z.string().min(5, 'Опишите неисправность'),
})
const { defineField, errors, setErrors, setFieldValue } = useForm({ validationSchema: toTypedSchema(orderSchema) })
const [customer] = defineField('customer')
const [phone] = defineField('phone')
const [device] = defineField('device')
const [issue] = defineField('issue')
function onSubmit(event: Event) {
  event.preventDefault()
  const result = orderSchema.safeParse({ customer: customer.value, phone: phone.value, device: device.value, issue: issue.value })
  if (!result.success) {
    setErrors(Object.fromEntries(result.error.issues.map((problem) => [String(problem.path[0]), problem.message])))
    return
  }
  const data = result.data
  const id = `SR-${2402 + orders.length - 3}`
  orders.unshift({ id, customer: data.customer, device: data.device, issue: data.issue, status: 'Новый', date: new Date().toISOString().slice(0, 10), price: 0 })
  router.push(`/staff/orders/${id}`)
}
</script>
<template>
  <PageHeading title="Новый заказ" description="Заполните данные клиента и устройства" />
  <form class="form-card" @submit="onSubmit">
    <h2>Данные клиента</h2>
    <div class="form-grid">
      <label>Имя клиента<InputText v-model="customer" @update:model-value="setFieldValue('customer', $event)" placeholder="Например, Иван Петров" /><small v-if="errors.customer" class="error-text">{{ errors.customer }}</small></label>
      <label>Телефон<InputText v-model="phone" @update:model-value="setFieldValue('phone', $event)" type="tel" placeholder="+7 900 000-00-00" /><small v-if="errors.phone" class="error-text">{{ errors.phone }}</small></label>
    </div>
    <h2>Устройство</h2>
    <div class="form-grid">
      <label>Модель<InputText v-model="device" @update:model-value="setFieldValue('device', $event)" placeholder="Марка и модель" /><small v-if="errors.device" class="error-text">{{ errors.device }}</small></label>
      <label>Неисправность<Textarea v-model="issue" @update:model-value="setFieldValue('issue', $event)" rows="3" placeholder="Опишите проблему" /><small v-if="errors.issue" class="error-text">{{ errors.issue }}</small></label>
    </div>
    <div class="form-actions"><Button label="Отмена" severity="secondary" outlined type="button" @click="router.back()" /><Button label="Создать заказ" icon="pi pi-check" type="submit" /></div>
  </form>
</template>
