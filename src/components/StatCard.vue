<script setup lang="ts">defineProps<{ label: string; value: string | number; hint?: string; icon?: string }>()</script>
<template>
  <article class="stat-card">
    <span class="stat-icon">{{ icon || '◈' }}</span><div>
      <small>{{ label }}</small><strong>{{ value }}</strong><small
        v-if="hint"
        class="stat-hint"
      >{{ hint }}</small>
    </div>
  </article>
</template>
