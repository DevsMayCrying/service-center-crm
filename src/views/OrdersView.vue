<script setup lang="ts">
import { computed, ref } from 'vue';

type OrderStatus = 'new' | 'diagnostics' | 'repair' | 'ready' | 'issued';
type Order = {
  id: number;
  customer: string;
  phone: string;
  device: string;
  issue: string;
  status: OrderStatus;
  date: string;
  amount: number;
};
type StatusFilter = 'all' | 'active' | 'ready' | 'issued';

const orders = ref<Order[]>([
  { id: 1048, customer: 'Александр Смирнов', phone: '+7 900 123-45-67', device: 'iPhone 13', issue: 'Замена дисплея', status: 'repair', date: '03 ноя, 11:24', amount: 12500 },
  { id: 1047, customer: 'Мария Кузнецова', phone: '+7 911 234-56-78', device: 'Samsung Galaxy S22', issue: 'Быстро разряжается', status: 'diagnostics', date: '03 ноя, 10:52', amount: 0 },
  { id: 1046, customer: 'Дмитрий Волков', phone: '+7 921 345-67-89', device: 'Xiaomi Redmi Note 12', issue: 'Не заряжается', status: 'ready', date: '02 ноя, 16:40', amount: 3900 },
  { id: 1045, customer: 'Елена Попова', phone: '+7 905 456-78-90', device: 'iPhone 12', issue: 'Замена аккумулятора', status: 'issued', date: '02 ноя, 14:15', amount: 6500 },
  { id: 1044, customer: 'Иван Морозов', phone: '+7 903 567-89-01', device: 'iPad Air 4', issue: 'Разбит экран', status: 'new', date: '02 ноя, 12:08', amount: 0 },
  { id: 1043, customer: 'Ольга Соколова', phone: '+7 916 678-90-12', device: 'Huawei P30', issue: 'Не включается', status: 'issued', date: '01 ноя, 18:32', amount: 7200 },
  { id: 1042, customer: 'Павел Лебедев', phone: '+7 999 789-01-23', device: 'iPhone 14 Pro', issue: 'Замена заднего стекла', status: 'ready', date: '01 ноя, 15:06', amount: 14800 },
]);

const statusLabels: Record<OrderStatus, string> = {
  new: 'Новый',
  diagnostics: 'Диагностика',
  repair: 'В ремонте',
  ready: 'Готов',
  issued: 'Выдан',
};

const statusFilters: { label: string; value: StatusFilter }[] = [
  { label: 'Все заказы', value: 'all' },
  { label: 'В работе', value: 'active' },
  { label: 'Готовы', value: 'ready' },
  { label: 'Выданы', value: 'issued' },
];

const selectedFilter = ref<StatusFilter>('all');
const searchQuery = ref('');
const isCreateDialogOpen = ref(false);
const formError = ref('');
const nextOrderId = ref(1049);
const newOrder = ref({ customer: '', phone: '', device: '', issue: '' });

const filteredOrders = computed(() => {
  const query = searchQuery.value.trim().toLocaleLowerCase('ru');

  return orders.value.filter((order) => {
    const matchesSearch = !query || [
      order.id.toString(),
      order.customer,
      order.phone,
      order.device,
      order.issue,
    ].some((value) => value.toLocaleLowerCase('ru').includes(query));
    const matchesFilter = selectedFilter.value === 'all'
      || (selectedFilter.value === 'active' && ['new', 'diagnostics', 'repair'].includes(order.status))
      || order.status === selectedFilter.value;

    return matchesSearch && matchesFilter;
  });
});

const activeOrdersCount = computed(() =>
  orders.value.filter(({ status }) => ['new', 'diagnostics', 'repair'].includes(status)).length,
);
const readyOrdersCount = computed(() =>
  orders.value.filter(({ status }) => status === 'ready').length,
);
const issuedRevenue = computed(() =>
  orders.value
    .filter(({ status }) => status === 'issued')
    .reduce((total, order) => total + order.amount, 0),
);

function openCreateDialog() {
  formError.value = '';
  isCreateDialogOpen.value = true;
}

function closeCreateDialog() {
  isCreateDialogOpen.value = false;
  formError.value = '';
  newOrder.value = { customer: '', phone: '', device: '', issue: '' };
}

function createOrder() {
  const customer = newOrder.value.customer.trim();
  const phone = newOrder.value.phone.trim();
  const device = newOrder.value.device.trim();
  const issue = newOrder.value.issue.trim();

  if (!customer || !phone || !device || !issue) {
    formError.value = 'Заполните все поля, чтобы создать заказ.';
    return;
  }

  const now = new Date();
  const date = new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(now).replace(' г.', '');

  orders.value.unshift({
    id: nextOrderId.value++,
    customer,
    phone,
    device,
    issue,
    status: 'new',
    date,
    amount: 0,
  });
  selectedFilter.value = 'all';
  searchQuery.value = '';
  closeCreateDialog();
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('ru-RU').format(amount) + ' ₽';
}
</script>

<template>
  <section class="orders-page">
    <div class="page-heading">
      <div>
        <p class="eyebrow">Сервисный центр <span class="eyebrow-dot"></span> Вторник, 3 ноября</p>
        <h1>Заказы</h1>
        <p class="page-description">Все обращения и ремонты в одном месте</p>
      </div>
      <button class="primary-button" type="button" @click="openCreateDialog">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" /></svg>
        Новый заказ
      </button>
    </div>

    <div class="summary-grid">
      <article class="summary-card">
        <div class="summary-icon icon-blue">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8M9 3v3l-4.5 5.2A3 3 0 0 0 6.8 16h10.4a3 3 0 0 0 2.3-4.8L15 6V3M8 12h8" /></svg>
        </div>
        <div class="summary-copy">
          <span>В работе</span>
          <strong>{{ activeOrdersCount }}</strong>
          <small>Требуют внимания</small>
        </div>
        <span class="summary-trend">Сейчас</span>
      </article>
      <article class="summary-card">
        <div class="summary-icon icon-amber">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>
        </div>
        <div class="summary-copy">
          <span>Готовы к выдаче</span>
          <strong>{{ readyOrdersCount }}</strong>
          <small>Ждут своих владельцев</small>
        </div>
        <span class="summary-trend trend-amber">На сегодня</span>
      </article>
      <article class="summary-card">
        <div class="summary-icon icon-green">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18m5-14.5c0-1.4-1.6-2.5-3.7-2.5h-2.6C8.7 4 7 5.2 7 6.7S8.7 9.5 10.7 9.5h2.6c2.1 0 3.7 1.1 3.7 2.5s-1.6 2.5-3.7 2.5h-2.6C8.7 14.5 7 15.6 7 17s1.7 3 3.7 3h2.6c2.1 0 3.7-1.2 3.7-2.6" /></svg>
        </div>
        <div class="summary-copy">
          <span>Выручка с выданных</span>
          <strong class="revenue-value">{{ formatCurrency(issuedRevenue) }}</strong>
          <small>По текущим заказам</small>
        </div>
        <span class="summary-trend trend-green">Итого</span>
      </article>
    </div>

    <section class="orders-card" aria-label="Список заказов">
      <div class="orders-toolbar">
        <div class="filter-tabs" role="tablist" aria-label="Фильтр заказов">
          <button
            v-for="filter in statusFilters"
            :key="filter.value"
            class="filter-tab"
            :class="{ 'is-selected': selectedFilter === filter.value }"
            type="button"
            role="tab"
            :aria-selected="selectedFilter === filter.value"
            @click="selectedFilter = filter.value"
          >
            {{ filter.label }}
          </button>
        </div>
        <label class="search-box">
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.8" cy="8.8" r="5.8" /><path d="m13.2 13.2 4 4" /></svg>
          <input v-model="searchQuery" type="search" placeholder="Поиск по заказам..." aria-label="Поиск по заказам" />
          <kbd>⌘ K</kbd>
        </label>
      </div>

      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Заказ</th>
              <th>Клиент</th>
              <th>Устройство</th>
              <th>Неисправность</th>
              <th>Статус</th>
              <th>Дата приёма</th>
              <th class="amount-heading">Сумма</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in filteredOrders" :key="order.id">
              <td><span class="order-number">#{{ order.id }}</span></td>
              <td>
                <div class="customer-cell">
                  <span class="customer-avatar">{{ order.customer.split(' ').map((part) => part[0]).slice(0, 2).join('') }}</span>
                  <span class="customer-details">
                    <strong>{{ order.customer }}</strong>
                    <small>{{ order.phone }}</small>
                  </span>
                </div>
              </td>
              <td><span class="device-name">{{ order.device }}</span></td>
              <td><span class="issue-name">{{ order.issue }}</span></td>
              <td><span class="status-badge" :class="`status-${order.status}`"><span></span>{{ statusLabels[order.status] }}</span></td>
              <td class="date-cell">{{ order.date }}</td>
              <td class="amount-cell">{{ order.amount ? formatCurrency(order.amount) : '—' }}</td>
            </tr>
            <tr v-if="filteredOrders.length === 0">
              <td class="empty-state" colspan="7">
                <span class="empty-icon">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4 4" /></svg>
                </span>
                <strong>Заказы не найдены</strong>
                <span>Измените запрос или выберите другой фильтр.</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="table-footer">
        <span>Показано <strong>{{ filteredOrders.length }}</strong> из <strong>{{ orders.length }}</strong> заказов</span>
        <span class="table-footer-note"><span class="online-dot"></span> Данные обновлены только что</span>
      </div>
    </section>

    <div v-if="isCreateDialogOpen" class="modal-backdrop" @click.self="closeCreateDialog">
      <section class="create-dialog" role="dialog" aria-modal="true" aria-labelledby="create-order-title">
        <div class="dialog-heading">
          <div>
            <p class="eyebrow">Новая заявка</p>
            <h2 id="create-order-title">Создать заказ</h2>
          </div>
          <button class="close-button" type="button" aria-label="Закрыть" @click="closeCreateDialog">×</button>
        </div>
        <form class="order-form" @submit.prevent="createOrder">
          <label>
            Имя клиента
            <input v-model="newOrder.customer" autofocus autocomplete="name" placeholder="Например, Анна Иванова" />
          </label>
          <label>
            Номер телефона
            <input v-model="newOrder.phone" autocomplete="tel" type="tel" placeholder="+7 900 000-00-00" />
          </label>
          <label>
            Устройство
            <input v-model="newOrder.device" placeholder="Например, iPhone 14" />
          </label>
          <label>
            Неисправность
            <textarea v-model="newOrder.issue" rows="3" placeholder="Опишите проблему со слов клиента"></textarea>
          </label>
          <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
          <div class="dialog-actions">
            <button class="secondary-button" type="button" @click="closeCreateDialog">Отмена</button>
            <button class="primary-button" type="submit">Создать заказ</button>
          </div>
        </form>
      </section>
    </div>
  </section>
</template>

<style scoped>
.orders-page {
  --surface: #1b2535;
  --surface-raised: #202c3e;
  --border: #2b384b;
  --text: #edf2f8;
  --muted: #8d9bb0;
  --accent: #6b9cff;
  color: var(--text);
  max-width: 1440px;
  margin: 0 auto;
}

.page-heading,
.orders-toolbar,
.table-footer,
.dialog-heading,
.dialog-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.page-heading {
  margin-bottom: 27px;
}

.eyebrow {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 8px;
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.09em;
  text-transform: uppercase;
}

.eyebrow-dot,
.online-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #45cf98;
}

h1 {
  margin: 0;
  color: var(--text);
  font-size: clamp(26px, 3vw, 32px);
  font-weight: 700;
  letter-spacing: -0.04em;
  line-height: 1.2;
}

.page-description {
  margin-top: 7px;
  color: var(--muted);
  font-size: 13px;
}

.primary-button,
.secondary-button {
  display: inline-flex;
  min-height: 42px;
  align-items: center;
  justify-content: center;
  gap: 9px;
  padding: 0 16px;
  border: 1px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.primary-button {
  color: #fff;
  background: #527fe0;
  box-shadow: 0 4px 12px rgb(52 104 212 / 19%);
}

.primary-button:hover {
  background: #628ff0;
}

.primary-button svg,
.summary-icon svg,
.search-box svg,
.empty-icon svg {
  width: 19px;
  height: 19px;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.7;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 15px;
  margin-bottom: 22px;
}

.summary-card {
  display: flex;
  min-height: 116px;
  align-items: center;
  gap: 14px;
  padding: 18px;
  border: 1px solid var(--border);
  border-radius: 11px;
  background: var(--surface);
}

.summary-icon {
  display: grid;
  width: 42px;
  height: 42px;
  flex: 0 0 42px;
  place-items: center;
  border-radius: 10px;
}

.icon-blue {
  color: #82aaff;
  background: rgb(87 132 223 / 15%);
}

.icon-amber {
  color: #f0bf67;
  background: rgb(235 174 70 / 13%);
}

.icon-green {
  color: #63d5a5;
  background: rgb(66 190 139 / 13%);
}

.summary-copy {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}

.summary-copy > span {
  color: #aeb9ca;
  font-size: 12px;
}

.summary-copy strong {
  margin-top: 3px;
  color: var(--text);
  font-size: 25px;
  font-weight: 700;
  letter-spacing: -0.04em;
  line-height: 1.2;
}

.summary-copy .revenue-value {
  font-size: 21px;
}

.summary-copy small {
  margin-top: 3px;
  color: #718198;
  font-size: 11px;
}

.summary-trend {
  align-self: flex-start;
  padding: 5px 8px;
  border: 1px solid #33425a;
  border-radius: 6px;
  color: #a9c2ff;
  background: #25334a;
  font-size: 10px;
  white-space: nowrap;
}

.trend-amber {
  border-color: #51422e;
  color: #f0bf67;
  background: #342d24;
}

.trend-green {
  border-color: #2e4d44;
  color: #72d9ae;
  background: #243a36;
}

.orders-card {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 11px;
  background: var(--surface);
}

.orders-toolbar {
  min-height: 69px;
  gap: 16px;
  padding: 12px 19px;
  border-bottom: 1px solid var(--border);
}

.filter-tabs {
  display: flex;
  align-items: center;
  gap: 5px;
}

.filter-tab {
  position: relative;
  padding: 10px 12px;
  border: 0;
  border-radius: 6px;
  color: #8f9db1;
  background: transparent;
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.filter-tab:hover {
  color: var(--text);
  background: #253247;
}

.filter-tab.is-selected {
  color: #c5d5ff;
  background: #2a3c59;
}

.search-box {
  display: flex;
  width: min(260px, 30vw);
  height: 37px;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  border: 1px solid #344256;
  border-radius: 7px;
  color: #8291a7;
  background: #172131;
}

.search-box:focus-within {
  border-color: #648de3;
  box-shadow: 0 0 0 2px rgb(91 137 226 / 15%);
}

.search-box svg {
  width: 16px;
  height: 16px;
  flex: 0 0 16px;
}

.search-box input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: 0;
  color: var(--text);
  background: transparent;
  font: inherit;
  font-size: 11px;
}

.search-box input::placeholder {
  color: #74839a;
}

.search-box kbd {
  padding: 2px 4px;
  border: 1px solid #344256;
  border-radius: 4px;
  color: #8291a7;
  font: inherit;
  font-size: 9px;
  white-space: nowrap;
}

.table-scroll {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  white-space: nowrap;
}

thead {
  background: #1d293a;
}

th {
  height: 43px;
  padding: 0 15px;
  color: #7f8da2;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.045em;
  text-transform: uppercase;
}

th:first-child,
td:first-child {
  padding-left: 20px;
}

th:last-child,
td:last-child {
  padding-right: 20px;
}

tbody tr {
  border-top: 1px solid #283548;
  transition: background 0.15s ease;
}

tbody tr:hover {
  background: #202d40;
}

td {
  height: 64px;
  padding: 7px 15px;
  color: #c9d2df;
  font-size: 12px;
}

.order-number {
  color: #91b1ff;
  font-weight: 600;
}

.customer-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.customer-avatar {
  display: grid;
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
  place-items: center;
  border: 1px solid #40516b;
  border-radius: 9px;
  color: #b6c8e8;
  background: #2a394f;
  font-size: 10px;
  font-weight: 600;
}

.customer-details {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.customer-details strong {
  color: #e2e8f0;
  font-size: 11px;
  font-weight: 600;
}

.customer-details small {
  color: #7e8da3;
  font-size: 10px;
}

.device-name {
  color: #d3dce8;
  font-weight: 500;
}

.issue-name,
.date-cell {
  color: #98a6ba;
}

.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px;
  border: 1px solid transparent;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 500;
}

.status-badge > span {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}

.status-new {
  border-color: #3a4b64;
  color: #aec5ec;
  background: #29374a;
}

.status-diagnostics {
  border-color: #4a3f67;
  color: #c2a8f3;
  background: #342d49;
}

.status-repair {
  border-color: #4b432e;
  color: #e8c276;
  background: #383323;
}

.status-ready {
  border-color: #315746;
  color: #75d9a7;
  background: #263d34;
}

.status-issued {
  border-color: #35485a;
  color: #96b5ca;
  background: #293843;
}

.amount-heading,
.amount-cell {
  text-align: right;
}

.amount-cell {
  color: #dce5f1;
  font-weight: 600;
}

.empty-state {
  height: 190px;
  color: var(--muted);
  text-align: center;
}

.empty-state > * {
  display: block;
  margin: 5px auto;
}

.empty-state strong {
  color: #d4ddea;
}

.empty-icon {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: 10px;
  color: #96a8c0;
  background: #2a3749;
}

.table-footer {
  min-height: 48px;
  padding: 0 20px;
  border-top: 1px solid #283548;
  color: #7f8da2;
  font-size: 10px;
}

.table-footer strong {
  color: #c6d0df;
}

.table-footer-note {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.online-dot {
  width: 6px;
  height: 6px;
}

.modal-backdrop {
  position: fixed;
  z-index: 10;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgb(7 12 20 / 72%);
  backdrop-filter: blur(4px);
}

.create-dialog {
  width: min(100%, 470px);
  padding: 24px;
  border: 1px solid #35445a;
  border-radius: 13px;
  background: #1b2535;
  box-shadow: 0 24px 80px rgb(0 0 0 / 40%);
}

.dialog-heading {
  align-items: flex-start;
  margin-bottom: 20px;
}

.dialog-heading .eyebrow {
  margin-bottom: 5px;
}

.dialog-heading h2 {
  margin: 0;
  color: var(--text);
  font-size: 21px;
  font-weight: 650;
  letter-spacing: -0.03em;
}

.close-button {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border: 1px solid #344256;
  border-radius: 7px;
  color: #aab7ca;
  background: transparent;
  cursor: pointer;
  font-size: 21px;
  line-height: 1;
}

.order-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.order-form label {
  display: flex;
  flex-direction: column;
  gap: 7px;
  color: #b7c3d3;
  font-size: 11px;
  font-weight: 500;
}

.order-form input,
.order-form textarea {
  width: 100%;
  padding: 10px 11px;
  border: 1px solid #35445a;
  border-radius: 7px;
  outline: 0;
  color: var(--text);
  background: #172131;
  font: inherit;
  font-size: 12px;
  resize: vertical;
}

.order-form input:focus,
.order-form textarea:focus {
  border-color: #648de3;
  box-shadow: 0 0 0 2px rgb(91 137 226 / 15%);
}

.order-form input::placeholder,
.order-form textarea::placeholder {
  color: #66758a;
}

.form-error {
  margin: -4px 0 0;
  color: #ff9a9a;
  font-size: 11px;
}

.dialog-actions {
  justify-content: flex-end;
  gap: 9px;
  margin-top: 4px;
}

.secondary-button {
  border-color: #3a485b;
  color: #c1ccda;
  background: #222f41;
}

.secondary-button:hover {
  border-color: #53647b;
  background: #29384d;
}

@media (max-width: 900px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .summary-card:last-child {
    grid-column: 1 / -1;
  }

  .summary-card:last-child .summary-copy {
    flex-direction: row;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 4px 10px;
  }
}

@media (max-width: 640px) {
  .orders-page {
    padding-bottom: 10px;
  }

  .page-heading {
    align-items: flex-start;
    gap: 12px;
  }

  .eyebrow {
    flex-wrap: wrap;
    font-size: 9px;
  }

  .page-heading > .primary-button {
    min-height: 38px;
    gap: 5px;
    padding: 0 10px;
    font-size: 11px;
    white-space: nowrap;
  }

  .page-heading > .primary-button svg {
    width: 16px;
    height: 16px;
  }

  .summary-grid {
    grid-template-columns: 1fr;
    gap: 9px;
    margin-bottom: 15px;
  }

  .summary-card,
  .summary-card:last-child {
    min-height: 88px;
    grid-column: auto;
    padding: 13px;
  }

  .summary-trend {
    margin-left: auto;
  }

  .orders-toolbar {
    align-items: stretch;
    flex-direction: column;
    gap: 9px;
    padding: 12px;
  }

  .filter-tabs {
    overflow-x: auto;
  }

  .filter-tab {
    padding: 8px 10px;
    font-size: 11px;
  }

  .search-box {
    width: 100%;
  }

  .table-footer {
    align-items: flex-start;
    flex-direction: column;
    justify-content: center;
    gap: 4px;
    padding: 9px 13px;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
