<script setup lang="ts">
import { computed } from 'vue'
import { useDraft } from '@/composables/useDraft'
import type { SortTask } from '@/domain/education'
import { checkSort, shuffle } from '@/services/tasks'
import TaskResult from './TaskResult.vue'

const props = defineProps<{ task: SortTask }>()
const emit = defineEmits<{ solved: [solved: boolean] }>()

const items = computed(() => shuffle(props.task.items, props.task.id))
const { placement, result } = useDraft(`task/${props.task.id}`, () => ({
  placement: {} as Record<string, string>,
  result: null as ReturnType<typeof checkSort> | null,
}))
const complete = computed(() => props.task.items.every((item) => placement.value[item.id]))
const rightCount = computed(() => Object.values(result.value?.correct ?? {}).filter(Boolean).length)

function place(item: string, bucket: string) {
  placement.value[item] = bucket
  result.value = null
}
function check() {
  result.value = checkSort(props.task, placement.value)
  emit('solved', result.value.solved)
}
function retry() {
  // Right answers stay: repeat only what was wrong.
  if (result.value && !result.value.solved) {
    const { correct } = result.value
    placement.value = Object.fromEntries(Object.entries(placement.value).filter(([id]) => correct[id]))
  } else placement.value = {}
  result.value = null
}
</script>

<template>
  <div>
    <ul class="grid gap-1.5">
      <li
        v-for="item in items"
        :key="item.id"
        class="border bg-white px-2.5 py-2"
        :class="result ? (result.correct[item.id] ? 'border-good' : 'border-bad') : 'border-rule-2'"
      >
        <p :id="`${task.id}-${item.id}`" class="text-sm font-bold">{{ item.label }}</p>
        <div class="mt-1.5 flex flex-wrap gap-1" role="radiogroup" :aria-labelledby="`${task.id}-${item.id}`">
          <label
            v-for="bucket in task.buckets"
            :key="bucket.id"
            class="bucket"
            :data-testid="`sort-${item.id}-${bucket.id}`"
            :data-chosen="placement[item.id] === bucket.id"
          >
            <input
              type="radio"
              class="sr-only"
              :name="`${task.id}-${item.id}`"
              :checked="placement[item.id] === bucket.id"
              @change="place(item.id, bucket.id)"
            />
            {{ bucket.label }}
          </label>
        </div>
        <p v-if="result" class="mt-1.5 text-sm text-ink-2">{{ item.why }}</p>
      </li>
    </ul>
    <button
      v-if="!result"
      type="button"
      class="btn btn-main mt-3"
      data-testid="task-check"
      :disabled="!complete"
      @click="check"
    >
      Проверить
    </button>
    <TaskResult
      v-else
      :tone="result.solved ? 'good' : 'bad'"
      :title="result.solved ? 'Всё на своих местах' : `Верно ${rightCount} из ${task.items.length}`"
      retry
      @retry="retry"
    >
      {{
        result.solved ? 'Пояснения открыты под каждым пунктом.' : 'Прочитайте пояснения к отмеченным пунктам.'
      }}
    </TaskResult>
  </div>
</template>

<style scoped>
.bucket {
  padding: 3px 9px;
  border: 1px solid var(--color-rule-2);
  font-size: 13px;
  line-height: 17px;
  cursor: pointer;
}
.bucket:hover {
  border-color: var(--color-ink);
}
.bucket[data-chosen='true'] {
  border-color: var(--color-ink);
  background: var(--color-ink);
  color: var(--color-white);
}
.bucket:has(:focus-visible) {
  outline: 2px solid var(--color-blue);
  outline-offset: 1px;
}
</style>
