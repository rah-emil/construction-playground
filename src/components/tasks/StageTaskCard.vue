<script setup lang="ts">
import type { Component } from 'vue'
import type { StageTask } from '@/domain/education'
import CalculationTaskView from './CalculationTaskView.vue'
import ChoiceTaskView from './ChoiceTaskView.vue'
import FindTaskView from './FindTaskView.vue'
import OrderTaskView from './OrderTaskView.vue'
import ParameterTaskView from './ParameterTaskView.vue'
import SortTaskView from './SortTaskView.vue'

defineProps<{ task: StageTask }>()
/** true = solved, false = checked and wrong. */
const emit = defineEmits<{ solved: [solved: boolean] }>()

const VIEWS: Record<StageTask['type'], Component> = {
  choice: ChoiceTaskView,
  order: OrderTaskView,
  sort: SortTaskView,
  find: FindTaskView,
  parameter: ParameterTaskView,
  calculation: CalculationTaskView,
}
</script>

<template>
  <section data-testid="task" :data-task-type="task.type">
    <h2 class="text-md font-bold">{{ task.title }}</h2>
    <p class="mt-1">{{ task.intro }}</p>
    <component :is="VIEWS[task.type]" class="mt-3" :task="task" @solved="emit('solved', $event)" />
    <p v-if="task.limits" class="mt-4 border-t border-rule pt-2 text-sm text-ink-2">
      <b>Границы примера.</b> {{ task.limits }}
    </p>
  </section>
</template>
