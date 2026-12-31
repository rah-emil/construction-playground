<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import BudgetTag from '@/components/catalog/BudgetTag.vue'
import ToolBudgetNote from '@/components/catalog/ToolBudgetNote.vue'
import ToolIcon from '@/components/catalog/ToolIcon.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { TOOL_BUDGET, getTool, type ToolId } from '@/catalog'
import { useLessonStore } from '@/stores/lesson'

const lesson = useLessonStore()
const tools = computed(() => {
  const current = new Set(lesson.substage?.tools ?? [])
  const ids = new Set([...current, ...lesson.stage!.module.substages.flatMap((step) => step.tools)])
  return [...ids].flatMap((id) => getTool(id) ?? []).map((tool) => ({ tool, current: current.has(tool.id) }))
})
</script>

<template>
  <ul v-if="tools.length" class="rows -mt-3">
    <li v-for="{ tool, current } in tools" :key="tool.id" class="flex gap-3 py-3">
      <span class="grid size-10 flex-none place-items-center border border-rule-2 bg-white">
        <ToolIcon :name="tool.icon" :size="22" />
      </span>
      <div class="min-w-0 flex-1 text-sm">
        <RouterLink :to="`/tools/${tool.id}`" class="link font-bold">{{ tool.name.ru }}</RouterLink>
        <span class="ml-1.5 text-ink-3">{{ tool.name.en }}</span>
        <span v-if="current" class="tag ml-1.5 text-accent">этот шаг</span>
        <p class="mt-0.5">{{ tool.purpose }}</p>
        <p v-if="tool.needsTrainedOperator" class="mt-0.5 text-warn">{{ tool.operatorNote }}</p>
        <details class="mt-1">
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
    <RouterLink to="/tools" class="link">Открыть весь каталог</RouterLink>
  </EmptyState>
</template>
