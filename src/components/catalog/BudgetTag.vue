<script setup lang="ts">
import { BUDGET_VERDICTS } from '@/catalog'
import type { BudgetVerdict } from '@/domain/catalog'

defineProps<{ verdict: BudgetVerdict }>()

const COLORS: Record<BudgetVerdict, string> = {
  cheap: 'text-ink-2',
  swap: 'text-good',
  borrow: 'text-blue',
  never: 'text-bad',
}
</script>

<template>
  <span class="tag" :class="COLORS[verdict]">{{ BUDGET_VERDICTS[verdict] }}</span>
</template>
