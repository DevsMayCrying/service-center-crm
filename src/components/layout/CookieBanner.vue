<script setup lang="ts">
import { useConsentStore } from '../../stores/consentStore'
const consent=useConsentStore()
</script>
<template>
  <aside
    v-if="!consent.consent"
    class="cookie-banner"
    role="status"
    aria-label="Информация о сохранении настроек"
  >
    <div><strong>Сохранение настроек</strong><p>Мы сохраняем выбранный город и ваше решение по этому уведомлению в браузере. Аналитические cookie не используются.</p></div><div class="cookie-actions">
      <button
        class="button primary"
        type="button"
        @click="consent.accept"
      >
        Понятно
      </button>
    </div>
  </aside>
</template>
