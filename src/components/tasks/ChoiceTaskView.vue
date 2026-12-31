<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useDraft } from '@/composables/useDraft'
import type { ChoiceTask } from '@/domain/education'
import { useLessonStore } from '@/stores/lesson'
import TaskResult from './TaskResult.vue'

const props = defineProps<{ task: ChoiceTask }>()
const emit = defineEmits<{ solved: [solved: boolean] }>()
const lesson = useLessonStore()

const { chosen, checked } = useDraft(`task/${props.task.id}`, () => ({
  chosen: null as string | null,
  checked: false,
}))
const option = computed(() => props.task.options.find((item) => item.id === chosen.value))
const VERDICTS = {
  good: { tone: 'good', title: 'Хорошее решение' },
  acceptable: { tone: 'warn', title: 'Допустимо, но есть вариант лучше' },
  bad: { tone: 'bad', title: 'Так делать не стоит' },
} as const

function choose(id: string) {
  if (checked.value) retry()
  chosen.value = id
}
function showConsequence() {
  if (checked.value && option.value)
    lesson.showTaskView(`${props.task.id}-${option.value.id}`, option.value.view ?? null)
}
onMounted(showConsequence)
function check() {
  if (!option.value) return
  checked.value = true
  showConsequence()
  emit('solved', option.value.verdict !== 'bad')
}
function retry() {
  checked.value = false
  chosen.value = null
  lesson.showTaskView('', null)
}
</script>

<template>
  <div>
    <fieldset class="grid gap-1.5">
      <legend class="sr-only">{{ task.title }}</legend>
      <label
        v-for="item in task.options"
        :key="item.id"
        class="flex cursor-pointer items-start gap-2.5 border bg-white px-2.5 py-2 hover:border-ink"
        :class="item.id === chosen ? 'border-ink' : 'border-rule-2'"
      >
        <input
          type="radio"
          class="mt-[3px] size-3.5 accent-accent"
          :name="task.id"
          :value="item.id"
          :checked="item.id === chosen"
          :data-testid="`task-option-${item.id}`"
          @change="choose(item.id)"
        />
        {{ item.label }}
      </label>
    </fieldset>
    <button
      v-if="!checked"
      type="button"
      class="btn btn-main mt-3"
      data-testid="task-check"
      :disabled="!chosen"
      @click="check"
    >
      Проверить решение
    </button>
    <TaskResult
      v-else-if="option"
      :tone="VERDICTS[option.verdict].tone"
      :title="VERDICTS[option.verdict].title"
      retry
      @retry="retry"
    >
      {{ option.explanation }}
      <span v-if="option.view" class="mt-1 block text-ink-2">Результат показан на модели.</span>
    </TaskResult>
  </div>
</template>
