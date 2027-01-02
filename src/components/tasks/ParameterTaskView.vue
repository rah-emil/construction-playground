<script setup lang="ts">
import { computed, watch } from 'vue'
import RangeField from '@/components/ui/RangeField.vue'
import { useDraft } from '@/composables/useDraft'
import type { ParameterTask } from '@/domain/education'
import { formatNumber, unitLabel } from '@/services/format'
import { getContext } from '@/services/model'
import { useLessonStore } from '@/stores/lesson'
import { useProjectStore } from '@/stores/project'
import TaskResult from './TaskResult.vue'

const props = defineProps<{ task: ParameterTask }>()
const emit = defineEmits<{ solved: [solved: boolean] }>()
const lesson = useLessonStore()
const project = useProjectStore()

const initial = () => Object.fromEntries(props.task.controls.map((control) => [control.id, control.initial]))
const { values, checked } = useDraft(`task/${props.task.id}`, () => ({
  values: initial() as Record<string, number>,
  checked: false,
}))
const params = computed(() => props.task.toParams?.({ ...values.value }) ?? {})
/** With a model link the formulas read the rebuilt house, not the original one. */
const context = computed(() => getContext({ ...project.params, ...params.value }, project.environment))
const result = computed(() => props.task.compute({ ...values.value }, context.value))

const baseView = computed(() => props.task.view ?? lesson.substage?.view ?? lesson.stage!.module.view)
watch(
  params,
  (patch) => {
    if (!props.task.toParams && !props.task.view) return
    lesson.showTaskView(props.task.id, {
      ...baseView.value,
      params: { ...baseView.value.params, ...patch },
    })
  },
  { immediate: true },
)
watch(values, () => (checked.value = false), { deep: true })

function check() {
  checked.value = true
  emit('solved', result.value.solved)
}
function retry() {
  values.value = initial()
}
</script>

<template>
  <div>
    <div class="grid gap-3">
      <RangeField
        v-for="control in task.controls"
        :key="control.id"
        v-model="values[control.id]!"
        :label="control.label"
        :unit="control.unit"
        :min="control.min"
        :max="control.max"
        :step="control.step"
        :hint="control.hint"
        :data-testid="`control-${control.id}`"
      />
    </div>
    <dl class="rows mt-3 border-y border-rule-2" aria-live="polite">
      <div v-for="output in result.outputs" :key="output.label" class="py-1.5">
        <div class="flex items-baseline justify-between gap-3">
          <dt class="text-sm">{{ output.label }}</dt>
          <dd class="font-bold whitespace-nowrap">
            {{ formatNumber(output.value, output.digits ?? 2) }} {{ unitLabel(output.unit) }}
          </dd>
        </div>
        <dd class="text-xs text-ink-3">{{ output.formula }}</dd>
      </div>
    </dl>
    <button v-if="!checked" type="button" class="btn btn-main mt-3" data-testid="task-check" @click="check">
      Проверить
    </button>
    <TaskResult
      v-else
      :tone="result.solved ? 'good' : 'bad'"
      :title="result.solved ? 'Цель достигнута' : 'Цель пока не достигнута'"
      retry
      @retry="retry"
    >
      {{ result.feedback }}
    </TaskResult>
  </div>
</template>
