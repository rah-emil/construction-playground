<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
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
/**
 * The knob and the number follow the pointer at once. The value itself goes out once per frame: the house is rebuilt
 * on every change, and a pointer sends more events than frames.
 */
const shown = ref(model.value)
let frame = 0
function flush() {
  cancelAnimationFrame(frame)
  frame = 0
  if (shown.value !== model.value) model.value = shown.value
}
function onInput(event: Event) {
  shown.value = Number((event.target as HTMLInputElement).value)
  frame ||= requestAnimationFrame(flush)
}
watch(model, (value) => {
  if (!frame) shown.value = value
})
onBeforeUnmount(flush)

const digits = computed(() => (String(props.step).split('.')[1] ?? '').length)
const text = computed(() => `${formatNumber(shown.value, digits.value)} ${unitLabel(props.unit)}`.trim())
</script>

<template>
  <div>
    <div class="flex items-baseline justify-between gap-3 text-sm">
      <label :for="id">{{ label }}</label>
      <output :for="id" class="font-bold whitespace-nowrap">{{ text }}</output>
    </div>
    <input
      :id="id"
      type="range"
      class="slider mt-1"
      :min="min"
      :max="max"
      :step="step"
      :value="shown"
      :aria-valuetext="text"
      :aria-describedby="hint ? `${id}-hint` : undefined"
      @input="onInput"
      @change="flush"
    />
    <p v-if="hint" :id="`${id}-hint`" class="text-xs text-ink-3">{{ hint }}</p>
  </div>
</template>
