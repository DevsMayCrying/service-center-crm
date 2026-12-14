<script setup lang="ts">import { useRouter } from 'vue-router'; import Button from 'primevue/button'; import PageHeading from '../components/PageHeading.vue'; import OrdersTable from '../components/OrdersTable.vue'; import { APP_NAME } from '../config'; import { useAuthStore } from '../stores/auth'; const auth=useAuthStore(),router=useRouter()</script>
<template>
  <main class="client-page">
    <header class="client-top">
      <router-link
        to="/"
        class="brand-text"
      >{{ APP_NAME }}</router-link><div>
        <Button
          label="Привязать заказ"
          text
          @click="router.push('/me/orders/link')"
        /><Button
          label="Выйти"
          text
          @click="auth.logout(); router.push('/')"
        />
      </div>
    </header><PageHeading
      title="Мои заказы"
      description="Здравствуйте! Следите за ремонтом ваших устройств здесь."
    /><OrdersTable :compact="true" />
  </main>
</template>
