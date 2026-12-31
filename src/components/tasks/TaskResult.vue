<script setup lang="ts">
defineProps<{ tone: 'good' | 'warn' | 'bad'; title: string; retry?: boolean }>()
defineEmits<{ retry: [] }>()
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
    <button v-if="retry" type="button" class="btn mt-2" data-testid="task-retry" @click="$emit('retry')">
      Попробовать ещё раз
    </button>
  </div>
</template>
