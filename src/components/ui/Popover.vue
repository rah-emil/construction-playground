<script setup lang="ts">
/** Button with a small panel under it. Closes on Escape, on a click outside and returns the focus. */
import { nextTick, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'

defineOptions({ inheritAttrs: false })
defineProps<{ label: string; align?: 'left' | 'right'; width?: string }>()

const open = ref(false)
const root = useTemplateRef('root')
const panel = useTemplateRef('panel')
const button = useTemplateRef('button')

function onPointerDown(event: PointerEvent) {
  if (!root.value?.contains(event.target as Node)) open.value = false
}
function close() {
  open.value = false
  button.value?.focus()
}
watch(open, async (isOpen) => {
  document.removeEventListener('pointerdown', onPointerDown, true)
  if (!isOpen) return
  document.addEventListener('pointerdown', onPointerDown, true)
  await nextTick()
  panel.value?.focus({ preventScroll: true })
})
onBeforeUnmount(() => document.removeEventListener('pointerdown', onPointerDown, true))
</script>

<template>
  <div ref="root" class="relative" @keydown.esc.stop="close">
    <button
      ref="button"
      type="button"
      class="icon-btn"
      :aria-label="label"
      :title="label"
      :aria-expanded="open"
      v-bind="$attrs"
      @click="open = !open"
    >
      <slot name="button" />
    </button>
    <div
      v-if="open"
      ref="panel"
      tabindex="-1"
      role="dialog"
      :aria-label="label"
      class="absolute top-full z-40 mt-1 max-h-[calc(100dvh-64px)] max-w-[calc(100vw-16px)] overflow-y-auto border border-ink-2 bg-white p-3 shadow-[0_6px_18px_rgb(22_29_33/0.16)] outline-none"
      :class="align === 'right' ? 'right-0' : 'left-0'"
      :style="{ width: width ?? '288px' }"
    >
      <slot :close="close" />
    </div>
  </div>
</template>
