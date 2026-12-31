<script setup lang="ts">
import { computed } from 'vue'
import { TOOL_BUDGET, budgetMoments, getTool } from '@/catalog'
import BudgetTag from '@/components/catalog/BudgetTag.vue'
import ToolBudgetNote from '@/components/catalog/ToolBudgetNote.vue'

/** "stage-id/substage-id" */
const props = defineProps<{ step: string }>()

const items = computed(() =>
  budgetMoments(props.step).map((item) => ({
    ...item,
    name: getTool(item.toolId)?.name.ru,
    verdict: TOOL_BUDGET[item.toolId].verdict,
  })),
)
</script>

<template>
  <section v-if="items.length" data-testid="step-budget">
    <h3 class="section-title">Если бюджет тесный</h3>
    <ul class="rows">
      <li v-for="item in items" :key="item.toolId">
        <details class="group py-2 text-sm">
          <summary class="cursor-pointer">
            <b>{{ item.name }}</b> <BudgetTag :verdict="item.verdict" class="ml-1" />
            <span class="mt-0.5 block text-ink-2">{{ item.text }}</span>
            <span class="link mt-1 block text-right group-open:hidden">Подробнее</span>
          </summary>
          <ToolBudgetNote :tool-id="item.toolId" class="mt-2 border-l-2 border-rule-2 pl-3" />
        </details>
      </li>
    </ul>
  </section>
</template>
