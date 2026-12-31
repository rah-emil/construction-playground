<script setup lang="ts">
import { computed } from 'vue'
import type { Estimate } from '@/domain/estimate'
import { formatMoney } from '@/services/format'

const props = defineProps<{ estimate: Estimate }>()
const parts = computed(() =>
  [
    { label: 'Материалы', value: props.estimate.materials, color: 'var(--color-blue)' },
    { label: 'Работы', value: props.estimate.works, color: 'var(--color-accent)' },
    { label: 'Техника', value: props.estimate.equipment, color: 'var(--color-ink-2)' },
    { label: 'Доставка', value: props.estimate.delivery, color: 'var(--color-rule-2)' },
  ].filter((part) => part.value > 0),
)
</script>

<template>
  <div>
    <p class="flex items-baseline justify-between gap-3">
      <span>Итого <span class="tag tag-demo ml-1">демо-цены</span></span>
      <b class="text-xl">{{ formatMoney(estimate.total) }}</b>
    </p>
    <div class="mt-1.5 flex h-3 gap-0.5" aria-hidden="true">
      <div
        v-for="part in parts"
        :key="part.label"
        class="min-w-0.5"
        :style="{ flexGrow: part.value, background: part.color }"
      />
    </div>
    <dl class="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm">
      <div v-for="part in parts" :key="part.label" class="flex items-center gap-1.5">
        <span class="size-2.5" :style="{ background: part.color }" aria-hidden="true" />
        <dt class="text-ink-2">{{ part.label }}</dt>
        <dd class="font-bold">{{ formatMoney(part.value) }}</dd>
      </div>
    </dl>
    <p class="mt-1 text-xs text-ink-3">
      {{ estimate.tax ? estimate.tax.note : 'Без НДС и сборов: проверенных данных о налогах пока нет.' }}
    </p>
  </div>
</template>
