<script setup lang="ts">
/** List on the left, card on the right. On a phone: the list, or the card with a way back. */
import { ArrowLeft } from '@lucide/vue'
import { nextTick, useTemplateRef, watch } from 'vue'
import { RouterLink } from 'vue-router'

const props = defineProps<{ back: string; backLabel: string; opened: string | null }>()
const list = useTemplateRef('list')
const card = useTemplateRef('card')

watch(
  () => props.opened,
  async () => {
    await nextTick()
    card.value?.scrollTo({ top: 0 })
    list.value?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' })
  },
  { immediate: true },
)
</script>

<template>
  <div class="flex h-full">
    <div
      class="flex min-h-0 w-full flex-none flex-col border-r border-rule-2 desk:w-[380px]"
      :class="{ 'max-desk:hidden': opened }"
    >
      <div class="flex-none border-b border-rule px-4 py-3"><slot name="filters" /></div>
      <div ref="list" class="min-h-0 flex-1 overflow-y-auto pb-6"><slot name="list" /></div>
    </div>
    <div
      ref="card"
      class="min-h-0 min-w-0 flex-1 overflow-y-auto bg-white"
      :class="{ 'max-desk:hidden': !opened }"
    >
      <div class="mx-auto max-w-[860px] px-4 pt-4 pb-12 desk:px-8 desk:pt-6">
        <RouterLink :to="back" class="link mb-3 inline-flex items-center gap-1 text-sm desk:hidden">
          <ArrowLeft :size="15" /> {{ backLabel }}
        </RouterLink>
        <slot name="card" />
      </div>
    </div>
  </div>
</template>
