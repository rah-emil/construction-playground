<script setup lang="ts">
import { computed } from 'vue'
import { useDraft } from '@/composables/useDraft'
import type { CalculationTask } from '@/domain/education'
import { formatNumber, unitLabel } from '@/services/format'
import { checkCalculation } from '@/services/tasks'
import { useProjectStore } from '@/stores/project'
import TaskResult from './TaskResult.vue'

const props = defineProps<{ task: CalculationTask }>()
const emit = defineEmits<{ solved: [solved: boolean] }>()
const project = useProjectStore()

const { input, invalid, result, showSolution } = useDraft(`task/${props.task.id}`, () => ({
  input: '',
  invalid: false,
  result: null as ReturnType<typeof checkCalculation> | null,
  showSolution: false,
}))
// The house may have changed while the tab was closed, the answer with it.
if (result.value) result.value = checkCalculation(props.task, input.value, project.context)
const givens = computed(() => props.task.givens(project.context))
const unit = computed(() => props.task.answer(project.context).unit)

function check() {
  const checked = checkCalculation(props.task, input.value, project.context)
  invalid.value = checked.value === null
  if (invalid.value) return
  result.value = checked
  emit('solved', checked.solved)
}
function retry() {
  result.value = null
  showSolution.value = false
  input.value = ''
}
</script>

<template>
  <form @submit.prevent="check">
    <dl class="rows border-y border-rule text-sm">
      <div v-for="given in givens" :key="given.label" class="flex justify-between gap-3 py-1">
        <dt>{{ given.label }}</dt>
        <dd class="font-bold whitespace-nowrap">
          {{ formatNumber(given.value, 3) }} {{ unitLabel(given.unit) }}
        </dd>
      </div>
    </dl>
    <label class="mt-3 flex items-center gap-2">
      Ответ
      <input
        v-model="input"
        class="field w-32! text-right"
        inputmode="decimal"
        autocomplete="off"
        data-testid="task-input"
        :disabled="result !== null"
        :aria-invalid="invalid"
        @input="invalid = false"
      />
      {{ unitLabel(unit) }}
    </label>
    <p v-if="invalid" role="alert" class="mt-1 text-sm text-bad">Введите число, например 12,5.</p>
    <button
      v-if="!result"
      type="submit"
      class="btn btn-main mt-3"
      data-testid="task-check"
      :disabled="!input.trim()"
    >
      Проверить ответ
    </button>
    <TaskResult
      v-else
      :tone="result.solved ? 'good' : 'bad'"
      :title="result.solved ? 'Верно' : 'Пока не сходится'"
      retry
      @retry="retry"
    >
      <p v-if="result.solved || showSolution">
        {{ result.answer.solution }} Точный ответ: {{ formatNumber(result.answer.value, 2) }}
        {{ unitLabel(unit) }}.
      </p>
      <template v-else>
        <p>Проверьте единицы измерения и какие величины перемножаете.</p>
        <button type="button" class="link" @click="showSolution = true">Показать решение</button>
      </template>
    </TaskResult>
  </form>
</template>
