<script setup lang="ts">
import TelegramLogin from '../components/TelegramLogin.vue'
</script>
<template>
  <main class="login-page">
    <router-link to="/" class="app-brand login-brand">
      <span class="brand-symbol">S</span>
      <span>Сервис<span class="brand-light">Фон</span><small>Сервисный центр</small></span>
    </router-link>
    <section class="login-card">
      <p class="eyebrow">РАБОЧЕЕ ПРОСТРАНСТВО</p>
      <h1>Вход через Telegram</h1>
      <p class="login-subtitle">Используйте официальный виджет Telegram для входа</p>
      <TelegramLogin />
    </section>
  </main>
</template>
