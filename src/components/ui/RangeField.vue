<script setup lang="ts">
import { computed, useId } from 'vue'
import { formatNumber, unitLabel } from '@/services/format'

const props = defineProps<{
  label: string
  unit: string
  min: number
  max: number
  step: number
  hint?: string
}>()
const model = defineModel<number>({ required: true })
const id = useId()
const digits = computed(() => (String(props.step).split('.')[1] ?? '').length)
const text = computed(() => `${formatNumber(model.value, digits.value)} ${unitLabel(props.unit)}`.trim())
</script>

<template>
  <div>
    <div class="flex items-baseline justify-between gap-3 text-sm">
      <label :for="id">{{ label }}</label>
      <output :for="id" class="font-bold whitespace-nowrap">{{ text }}</output>
    </div>
    <input
      :id="id"
      v-model.number="model"
      type="range"
      class="slider mt-1"
      :min="min"
      :max="max"
      :step="step"
      :aria-valuetext="text"
    />
    <p v-if="hint" class="text-xs text-ink-3">{{ hint }}</p>
  </div>
</template>
