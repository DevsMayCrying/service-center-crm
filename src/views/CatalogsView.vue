<script setup lang="ts">
import { onMounted, ref } from 'vue'
import axios from 'axios'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import PageHeading from '../components/PageHeading.vue'
import {
  createDeviceType,
  createPart,
  createService,
  createSupplier,
  deleteDeviceType,
  deletePart,
  deleteService,
  deleteSupplier,
  listDeviceTypes,
  listParts,
  listServices,
  listSuppliers,
  type DeviceType,
  type RepairService,
  type SparePart,
  type Supplier,
} from '../api/catalogs'

const tab = ref<'devices' | 'services' | 'parts'>('devices')
const loading = ref(false)
const error = ref('')
const deviceTypes = ref<DeviceType[]>([])
const services = ref<RepairService[]>([])
const suppliers = ref<Supplier[]>([])
const parts = ref<SparePart[]>([])
const newDevice = ref({ name: '', category: 'Мобильные устройства' })
const newService = ref({ name: '', deviceTypeId: '', price: 0, duration: 60, description: '' })
const newSupplier = ref({ name: '', phone: '', email: '', address: '' })
const newPart = ref({ name: '', sku: '', supplierId: '', price: 0, unit: 'шт.' })

function responseError(cause: unknown) {
  if (axios.isAxiosError<{ error?: string }>(cause)) return cause.response?.data?.error ?? 'Не удалось выполнить запрос'
  return 'Не удалось выполнить запрос'
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [devices, work, supply, components] = await Promise.all([listDeviceTypes(), listServices(), listSuppliers(), listParts()])
    deviceTypes.value = devices
    services.value = work
    suppliers.value = supply
    parts.value = components
  } catch (cause) {
    error.value = responseError(cause)
  } finally {
    loading.value = false
  }
}

async function addDevice() {
  if (!newDevice.value.name.trim()) return
  try {
    await createDeviceType({ name: newDevice.value.name, category: newDevice.value.category, sortOrder: deviceTypes.value.length * 10 + 10 })
    newDevice.value.name = ''
    await load()
  } catch (cause) { error.value = responseError(cause) }
}

async function removeDevice(id: string) {
  if (!window.confirm('Удалить тип устройства? Связанные виды работ останутся в справочнике.')) return
  try { await deleteDeviceType(id); await load() } catch (cause) { error.value = responseError(cause) }
}

async function addService() {
  if (!newService.value.name.trim()) return
  try {
    await createService({
      name: newService.value.name,
      description: newService.value.description || undefined,
      price: newService.value.price,
      duration: newService.value.duration,
      deviceTypeId: newService.value.deviceTypeId || null,
    })
    newService.value = { name: '', deviceTypeId: '', price: 0, duration: 60, description: '' }
    await load()
  } catch (cause) { error.value = responseError(cause) }
}

async function removeService(id: string) {
  if (!window.confirm('Удалить этот вид работ из справочника?')) return
  try { await deleteService(id); await load() } catch (cause) { error.value = responseError(cause) }
}

async function addSupplier() {
  if (!newSupplier.value.name.trim()) return
  try {
    await createSupplier({
      name: newSupplier.value.name,
      phone: newSupplier.value.phone || undefined,
      email: newSupplier.value.email || undefined,
      address: newSupplier.value.address || undefined,
    })
    newSupplier.value = { name: '', phone: '', email: '', address: '' }
    await load()
  } catch (cause) { error.value = responseError(cause) }
}

async function removeSupplier(id: string) {
  if (!window.confirm('Удалить поставщика? Связанные запчасти останутся без поставщика.')) return
  try { await deleteSupplier(id); await load() } catch (cause) { error.value = responseError(cause) }
}

async function addPart() {
  if (!newPart.value.name.trim()) return
  try {
    await createPart({
      name: newPart.value.name,
      sku: newPart.value.sku || undefined,
      supplierId: newPart.value.supplierId || null,
      price: newPart.value.price,
      unit: newPart.value.unit,
    })
    newPart.value = { name: '', sku: '', supplierId: '', price: 0, unit: 'шт.' }
    await load()
  } catch (cause) { error.value = responseError(cause) }
}

async function removePart(id: string) {
  if (!window.confirm('Удалить запчасть из справочника?')) return
  try { await deletePart(id); await load() } catch (cause) { error.value = responseError(cause) }
}

onMounted(load)
</script>

<template>
  <PageHeading
    title="Справочники"
    description="Типы устройств, виды работ, поставщики и запчасти"
  >
    <Button
      label="Обновить"
      icon="pi pi-refresh"
      severity="secondary"
      outlined
      :loading="loading"
      @click="load"
    />
  </PageHeading>

  <p
    v-if="error"
    class="error-text"
    role="alert"
  >
    {{ error }}
  </p>

  <nav
    class="catalog-tabs"
    aria-label="Справочники"
  >
    <button
      type="button"
      :class="{ active: tab === 'devices' }"
      @click="tab = 'devices'"
    >
      Типы устройств ({{ deviceTypes.length }})
    </button>
    <button
      type="button"
      :class="{ active: tab === 'services' }"
      @click="tab = 'services'"
    >
      Виды работ ({{ services.length }})
    </button>
    <button
      type="button"
      :class="{ active: tab === 'parts' }"
      @click="tab = 'parts'"
    >
      Запчасти и поставщики ({{ parts.length }})
    </button>
  </nav>

  <section
    v-if="tab === 'devices'"
    class="catalog-panel"
  >
    <header class="catalog-toolbar">
      <h2>Типы устройств</h2>
      <div class="catalog-form compact">
        <InputText
          v-model="newDevice.name"
          placeholder="Название"
          aria-label="Название типа устройства"
        /><InputText
          v-model="newDevice.category"
          placeholder="Категория"
          aria-label="Категория"
        /><Button
          label="Добавить"
          icon="pi pi-plus"
          @click="addDevice"
        />
      </div>
    </header>
    <div class="table-scroll">
      <table>
        <thead><tr><th>Тип</th><th>Категория</th><th>Порядок</th><th>Статус</th><th></th></tr></thead><tbody>
          <tr
            v-for="item in deviceTypes"
            :key="item.id"
          >
            <td><strong>{{ item.name }}</strong></td><td>{{ item.category }}</td><td>{{ item.sortOrder }}</td><td><span class="status-pill success">Активен</span></td><td>
              <button
                type="button"
                class="delete-link"
                @click="removeDevice(item.id)"
              >
                Удалить
              </button>
            </td>
          </tr>
          <tr v-if="!deviceTypes.length">
            <td
              colspan="5"
              class="empty"
            >
              Типы устройств не найдены
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>

  <section
    v-if="tab === 'services'"
    class="catalog-panel"
  >
    <header class="catalog-toolbar">
      <h2>Виды работ</h2>
    </header>
    <div class="catalog-form service-form">
      <InputText
        v-model="newService.name"
        placeholder="Название работы"
        aria-label="Название работы"
      />
      <select
        v-model="newService.deviceTypeId"
        aria-label="Тип устройства"
      >
        <option value="">
          Любое устройство
        </option><option
          v-for="item in deviceTypes"
          :key="item.id"
          :value="item.id"
        >
          {{ item.name }}
        </option>
      </select>
      <InputText
        v-model="newService.description"
        placeholder="Описание"
        aria-label="Описание работы"
      />
      <input
        v-model.number="newService.price"
        type="number"
        min="0"
        placeholder="Стоимость"
        aria-label="Стоимость работы"
      >
      <input
        v-model.number="newService.duration"
        type="number"
        min="1"
        placeholder="Минут"
        aria-label="Продолжительность работы"
      >
      <Button
        label="Добавить"
        icon="pi pi-plus"
        @click="addService"
      />
    </div>
    <div class="table-scroll">
      <table>
        <thead><tr><th>Работа</th><th>Устройство</th><th>Стоимость</th><th>Время</th><th></th></tr></thead><tbody>
          <tr
            v-for="item in services"
            :key="item.id"
          >
            <td><strong>{{ item.name }}</strong><small v-if="item.description">{{ item.description }}</small></td><td>{{ item.deviceType?.name ?? 'Любое устройство' }}</td><td>{{ item.price.toLocaleString('ru-RU') }} ₽</td><td>{{ item.duration }} мин.</td><td>
              <button
                type="button"
                class="delete-link"
                @click="removeService(item.id)"
              >
                Удалить
              </button>
            </td>
          </tr>
          <tr v-if="!services.length">
            <td
              colspan="5"
              class="empty"
            >
              Виды работ не найдены
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>

  <section
    v-if="tab === 'parts'"
    class="catalog-panel"
  >
    <div class="parts-layout">
      <div>
        <header class="catalog-toolbar">
          <h2>Поставщики</h2>
        </header>
        <div class="catalog-form supplier-form">
          <InputText
            v-model="newSupplier.name"
            placeholder="Название"
            aria-label="Название поставщика"
          /><InputText
            v-model="newSupplier.phone"
            placeholder="Телефон"
            aria-label="Телефон поставщика"
          /><InputText
            v-model="newSupplier.email"
            placeholder="Email"
            aria-label="Email поставщика"
          /><Button
            label="Добавить"
            icon="pi pi-plus"
            @click="addSupplier"
          />
        </div>
        <div class="supplier-list">
          <article
            v-for="item in suppliers"
            :key="item.id"
          >
            <div><strong>{{ item.name }}</strong><small>{{ item.phone || 'Телефон не указан' }}</small><small>{{ item.email || 'Email не указан' }}</small></div><button
              type="button"
              class="delete-link"
              @click="removeSupplier(item.id)"
            >
              Удалить
            </button>
          </article>
        </div>
      </div>
      <div>
        <header class="catalog-toolbar">
          <h2>Запчасти</h2>
        </header>
        <div class="catalog-form part-form">
          <InputText
            v-model="newPart.name"
            placeholder="Название"
            aria-label="Название запчасти"
          /><InputText
            v-model="newPart.sku"
            placeholder="Артикул"
            aria-label="Артикул"
          /><select
            v-model="newPart.supplierId"
            aria-label="Поставщик"
          >
            <option value="">
              Без поставщика
            </option><option
              v-for="item in suppliers"
              :key="item.id"
              :value="item.id"
            >
              {{ item.name }}
            </option>
          </select><input
            v-model.number="newPart.price"
            type="number"
            min="0"
            placeholder="Цена"
            aria-label="Цена"
          ><Button
            label="Добавить"
            icon="pi pi-plus"
            @click="addPart"
          />
        </div>
        <div class="table-scroll">
          <table>
            <thead><tr><th>Запчасть</th><th>Артикул</th><th>Поставщик</th><th>Цена</th><th></th></tr></thead><tbody>
              <tr
                v-for="item in parts"
                :key="item.id"
              >
                <td><strong>{{ item.name }}</strong></td><td>{{ item.sku || '—' }}</td><td>{{ item.supplier?.name || 'Не указан' }}</td><td>{{ item.price.toLocaleString('ru-RU') }} ₽</td><td>
                  <button
                    type="button"
                    class="delete-link"
                    @click="removePart(item.id)"
                  >
                    Удалить
                  </button>
                </td>
              </tr>
              <tr v-if="!parts.length">
                <td
                  colspan="5"
                  class="empty"
                >
                  Запчасти не найдены
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.catalog-tabs{display:flex;gap:8px;margin:16px 0;border-bottom:1px solid var(--border-subtle)}
.catalog-tabs button{padding:12px 14px;border:0;border-bottom:2px solid transparent;background:none;color:var(--text-secondary);cursor:pointer}
.catalog-tabs button.active{border-bottom-color:var(--red-500);color:var(--text-primary)}
.catalog-panel{padding:18px;border:1px solid var(--border-subtle);border-radius:12px;background:var(--bg-surface)}
.catalog-toolbar{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:14px}
.catalog-toolbar h2{margin:0;font-size:18px}
.catalog-form{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.catalog-form input,.catalog-form select{min-height:40px;padding:8px 10px;border:1px solid var(--border-default);border-radius:7px;background:var(--bg-input);color:var(--text-primary)}
.catalog-form.compact>*{min-width:180px}
.service-form select{min-width:180px}.service-form input:nth-of-type(1){flex:1}.service-form input:nth-of-type(2){width:120px}.service-form input:nth-of-type(3){width:100px}
.parts-layout{display:grid;grid-template-columns:minmax(240px,.8fr) minmax(420px,1.7fr);gap:20px}
.supplier-form{display:grid}.supplier-form>*{width:100%}
.supplier-list{display:grid;gap:8px;margin-top:12px}.supplier-list article{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px;border:1px solid var(--border-subtle);border-radius:8px}.supplier-list article div{display:grid;gap:3px}.supplier-list small{color:var(--text-muted)}
.delete-link{padding:4px;border:0;background:none;color:var(--red-400);cursor:pointer}
td small{display:block;margin-top:4px;color:var(--text-muted)}
@media(max-width:900px){.catalog-toolbar{align-items:flex-start;flex-direction:column}.parts-layout{grid-template-columns:1fr}.catalog-tabs{overflow-x:auto}.catalog-tabs button{white-space:nowrap}}
</style>
