<script setup lang="ts">
import { statusLabel } from '../utils/order-status'
import type { OrderStatusHistory } from '../types'

defineProps<{ history: OrderStatusHistory[] }>()

function commentLabel(comment: string) {
  return comment === 'Order created' ? 'Заказ создан' : comment
}
</script>

<template>
  <ol
    v-if="history.length"
    class="timeline"
  >
    <li
      v-for="(entry, index) in history"
      :key="entry.id"
      :class="{ complete: index < history.length - 1, active: index === history.length - 1 }"
    >
      <span class="timeline-dot"></span>
      <div>
        <strong>{{ statusLabel(entry.to) }}</strong>
        <small>{{ new Date(entry.createdAt).toLocaleString('ru-RU') }}</small>
        <p v-if="entry.comment">
          {{ commentLabel(entry.comment) }}
        </p>
      </div>
    </li>
  </ol>
  <p
    v-else
    class="empty-timeline"
  >
    История изменений пока пуста.
  </p>
</template>
