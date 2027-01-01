<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import BudgetTag from '@/components/catalog/BudgetTag.vue'
import ToolBudgetNote from '@/components/catalog/ToolBudgetNote.vue'
import ToolIcon from '@/components/catalog/ToolIcon.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { TOOL_BUDGET, budgetMoments, getTool, type ToolId } from '@/catalog'
import type { Substage } from '@/domain/education'
import { useLessonStore } from '@/stores/lesson'

/** Without `step` the list is for the whole stage. */
const props = defineProps<{ step?: Substage }>()

const lesson = useLessonStore()
const tools = computed(() => {
  const ids = new Set(props.step?.tools ?? lesson.stage!.module.substages.flatMap((step) => step.tools))
  // The step tells about these in its own "tight budget" part.
  const told = new Set<string>(
    props.step && budgetMoments(`${lesson.stageId}/${props.step.id}`).map((item) => item.toolId),
  )
  return [...ids].flatMap((id) => getTool(id) ?? []).map((tool) => ({ tool, budget: !told.has(tool.id) }))
})
</script>

<template>
  <ul v-if="tools.length" class="rows">
    <li v-for="{ tool, budget } in tools" :key="tool.id" class="flex gap-3 py-3">
      <span class="grid size-10 flex-none place-items-center border border-rule-2 bg-white">
        <ToolIcon :name="tool.icon" :size="22" />
      </span>
      <div class="min-w-0 flex-1 text-sm">
        <RouterLink :to="`/tools/${tool.id}`" target="_blank" class="link font-bold">{{
          tool.name.ru
        }}</RouterLink>
        <span class="ml-1.5 text-ink-3">{{ tool.name.en }}</span>
        <p class="mt-0.5">{{ tool.purpose }}</p>
        <p v-if="tool.needsTrainedOperator" class="mt-0.5 text-warn">{{ tool.operatorNote }}</p>
        <details v-if="budget" class="mt-1">
          <summary class="cursor-pointer">
            <span class="link">Если бюджет тесный</span>
            <BudgetTag :verdict="TOOL_BUDGET[tool.id as ToolId].verdict" class="ml-1.5" />
          </summary>
          <ToolBudgetNote :tool-id="tool.id" class="mt-2 border-l-2 border-rule-2 pl-3" />
        </details>
      </div>
    </li>
  </ul>
  <EmptyState v-else title="Инструменты для этого этапа не указаны">
    <RouterLink to="/tools" target="_blank" class="link">Открыть весь каталог</RouterLink>
  </EmptyState>
</template>
