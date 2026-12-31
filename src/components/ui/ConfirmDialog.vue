<script setup lang="ts">
import { useTemplateRef } from 'vue'

defineProps<{ title: string; confirmLabel: string }>()
const emit = defineEmits<{ confirm: [] }>()
const dialog = useTemplateRef('dialog')

defineExpose({ open: () => dialog.value?.showModal() })
function confirm() {
  dialog.value?.close()
  emit('confirm')
}
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto w-[min(420px,calc(100vw-24px))] border border-ink-2 bg-white p-5 text-ink backdrop:bg-ink/40"
    :aria-label="title"
  >
    <h2 class="text-lg font-bold">{{ title }}</h2>
    <div class="mt-2 text-ink-2"><slot /></div>
    <div class="mt-5 flex justify-end gap-2">
      <button type="button" class="btn" @click="dialog?.close()">Отмена</button>
      <button type="button" class="btn btn-main" data-testid="confirm-yes" @click="confirm">
        {{ confirmLabel }}
      </button>
    </div>
  </dialog>
</template>
