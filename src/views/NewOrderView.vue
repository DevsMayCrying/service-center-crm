<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { z } from 'zod'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import Button from 'primevue/button'
import PageHeading from '../components/PageHeading.vue'
import { useOrdersStore } from '../stores/orders'

const router = useRouter()
const store = useOrdersStore()
const orderSchema = z.object({
  customer: z.string().min(2, 'Укажите имя клиента'),
  phone: z.string().min(7, 'Укажите телефон'),
  device: z.string().min(2, 'Укажите устройство'),
  issue: z.string().min(5, 'Опишите неисправность'),
})
const { defineField, errors, setErrors, setFieldValue } = useForm({
  validationSchema: toTypedSchema(orderSchema),
  initialValues: { customer: '', phone: '', device: '', issue: '' },
})
const [customer] = defineField('customer')
const [phone] = defineField('phone')
const [device] = defineField('device')
const [issue] = defineField('issue')
const submissionError = ref('')
async function onSubmit(event: Event) {
  event.preventDefault()
  submissionError.value = ''
  const result = orderSchema.safeParse({ customer: customer.value, phone: phone.value, device: device.value, issue: issue.value })
  if (!result.success) {
    setErrors(Object.fromEntries(result.error.issues.map((problem) => [String(problem.path[0]), problem.message])))
    return
  }
  const data = result.data
  try {
    const order = await store.addOrder({ customerName: data.customer, phone: data.phone, device: data.device, issue: data.issue })
    await router.push(`/staff/orders/${order.id}`)
  } catch {
    submissionError.value = store.error
  }
}
</script>
<template>
  <PageHeading
    title="Новый заказ"
    description="Заполните данные клиента и устройства"
  />
  <form
    class="form-card"
    @submit="onSubmit"
  >
    <h2>Данные клиента</h2>
    <div class="form-grid">
      <label>Имя клиента<InputText
        v-model="customer"
        placeholder="Например, Иван Петров"
        @update:model-value="setFieldValue('customer', $event)"
      /><small
        v-if="errors.customer"
        class="error-text"
      >{{ errors.customer }}</small></label>
      <label>Телефон<InputText
        v-model="phone"
        type="tel"
        placeholder="+7 900 000-00-00"
        @update:model-value="setFieldValue('phone', $event)"
      /><small
        v-if="errors.phone"
        class="error-text"
      >{{ errors.phone }}</small></label>
    </div>
    <h2>Устройство</h2>
    <div class="form-grid">
      <label>Модель<InputText
        v-model="device"
        placeholder="Марка и модель"
        @update:model-value="setFieldValue('device', $event)"
      /><small
        v-if="errors.device"
        class="error-text"
      >{{ errors.device }}</small></label>
      <label>Неисправность<Textarea
        v-model="issue"
        rows="3"
        placeholder="Опишите проблему"
        @update:model-value="setFieldValue('issue', $event)"
      /><small
        v-if="errors.issue"
        class="error-text"
      >{{ errors.issue }}</small></label>
    </div>
    <p
      v-if="submissionError"
      class="error-text"
      role="alert"
    >
      {{ submissionError }}
    </p>
    <div class="form-actions">
      <Button
        label="Отмена"
        severity="secondary"
        outlined
        type="button"
        @click="router.back()"
      /><Button
        label="Создать заказ"
        icon="pi pi-check"
        type="submit"
      />
    </div>
  </form>
</template>
