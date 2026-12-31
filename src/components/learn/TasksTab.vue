<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import StageTaskCard from '@/components/tasks/StageTaskCard.vue'
import { useDraft } from '@/composables/useDraft'
import { useLearningStore } from '@/stores/learning'
import { useLessonStore } from '@/stores/lesson'

const lesson = useLessonStore()
const learning = useLearningStore()
const { index } = useDraft('task-index', () => ({ index: 0 }))
const tasks = computed(() => lesson.stage!.module.tasks)
const task = computed(() => tasks.value[index.value] ?? null)
const record = computed(() => learning.recordOf(lesson.stage!.manifest.id))

// The picture of a task must not stay on the scene after leaving it.
watch(index, () => lesson.showTaskView('', null))
onBeforeUnmount(() => lesson.showTaskView('', null))
</script>

<template>
  <div v-if="task">
    <div v-if="tasks.length > 1" class="mb-3 flex gap-1" role="group" aria-label="Задания этапа">
      <button
        v-for="(item, position) in tasks"
        :key="item.id"
        type="button"
        class="btn min-w-9"
        :class="{ 'border-ink! bg-ink! text-white!': position === index }"
        :aria-pressed="position === index"
        :aria-label="`Задание ${position + 1}: ${item.title}`"
        @click="index = position"
      >
        {{ position + 1 }}<span v-if="record.tasks[item.id]" aria-label="решено">✓</span>
      </button>
    </div>
    <StageTaskCard
      :key="task.id"
      :task="task"
      @solved="learning.recordTask(lesson.stage!.manifest.id, task.id, $event)"
    />
  </div>
  <EmptyState v-else title="Заданий для этого этапа пока нет" />
</template>
