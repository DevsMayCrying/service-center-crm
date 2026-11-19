<script setup lang="ts">
import { useConsentStore } from '../../stores/consentStore'
const consent=useConsentStore()
</script>
<template><aside v-if="!consent.consent" class="cookie-banner" role="dialog" aria-label="Согласие на использование cookie"><div><strong>Управление cookie</strong><p>На сайте используются cookie, чтобы сайт был удобнее.</p></div><div class="cookie-actions"><button class="button primary" type="button" @click="consent.accept">Принять</button><button class="button ghost" type="button" @click="consent.configure">Настроить</button></div></aside></template>
