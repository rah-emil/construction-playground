<script setup lang="ts">
import { inject } from 'vue'
import { SOLVED_BEFORE } from './solvedBefore'

defineProps<{ tone: 'good' | 'warn' | 'bad'; title: string; retry?: boolean }>()
defineEmits<{ retry: [] }>()
const solvedBefore = inject(SOLVED_BEFORE, null)
const STYLES = {
  good: 'border-good bg-good-soft',
  warn: 'border-warn bg-warn-soft',
  bad: 'border-bad bg-bad-soft',
}
</script>

<template>
  <div
    class="mt-3 border px-3 py-2.5 text-sm"
    :class="STYLES[tone]"
    role="status"
    data-testid="task-result"
    :data-tone="tone"
  >
    <p class="font-bold">{{ title }}</p>
    <div class="mt-0.5"><slot /></div>
    <p v-if="solvedBefore && tone === 'bad'" class="mt-1.5" data-testid="task-solved-before">
      Вы уже решили это задание раньше, отметка «решено» останется. Этот ответ относится только к новой
      попытке.
    </p>
    <button v-if="retry" type="button" class="btn mt-2" data-testid="task-retry" @click="$emit('retry')">
      Попробовать ещё раз
    </button>
  </div>
</template>
