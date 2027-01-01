<script setup lang="ts">
import { Minus, Plus } from '@lucide/vue'

defineProps<{ disabled?: boolean }>()
/** How many times closer the camera should come. */
const emit = defineEmits<{ zoom: [factor: number] }>()
const STEP = 1.3
</script>

<template>
  <div
    data-chrome
    class="absolute top-1/2 right-2 flex -translate-y-1/2 flex-col border border-rule-2 bg-white"
    role="group"
    aria-label="Масштаб модели"
  >
    <button
      type="button"
      class="icon-btn"
      aria-label="Приблизить модель"
      title="Приблизить модель"
      :disabled="disabled"
      @click="emit('zoom', STEP)"
    >
      <Plus :size="17" />
    </button>
    <button
      type="button"
      class="icon-btn"
      aria-label="Отдалить модель"
      title="Отдалить модель"
      :disabled="disabled"
      @click="emit('zoom', 1 / STEP)"
    >
      <Minus :size="17" />
    </button>
  </div>
</template>
