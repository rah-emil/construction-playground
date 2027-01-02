<script setup lang="ts">
/** Tasks of the stage, one open at a time: an open task may change the picture on the scene. */
import { ChevronDown } from '@lucide/vue'
import { computed, onBeforeUnmount } from 'vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import StageTaskCard from '@/components/tasks/StageTaskCard.vue'
import { useDraft } from '@/composables/useDraft'
import { useLearningStore } from '@/stores/learning'
import { useLessonStore } from '@/stores/lesson'

const lesson = useLessonStore()
const learning = useLearningStore()
const tasks = computed(() => lesson.stage!.module.tasks)
const solved = computed(() => learning.recordOf(lesson.stage!.manifest.id).tasks)
/** Kept with the answers: the page must be as long as it was for its reading place to be right. */
const { openId } = useDraft('task-open', () => ({ openId: null as string | null }))

// The picture of a task must not stay on the scene after leaving it.
function toggle(id: string) {
  lesson.showTaskView('', null)
  openId.value = openId.value === id ? null : id
}
onBeforeUnmount(() => lesson.showTaskView('', null))
</script>

<template>
  <ul v-if="tasks.length" class="rows border-y border-rule">
    <li v-for="(task, index) in tasks" :key="task.id">
      <h3>
        <button
          type="button"
          class="flex w-full items-center gap-2 py-2 text-left font-bold hover:text-accent"
          :aria-expanded="openId === task.id"
          :data-testid="`task-open-${index}`"
          @click="toggle(task.id)"
        >
          <span class="flex-1">{{ task.title }}</span>
          <span v-if="solved[task.id]" class="text-sm text-good">решено ✓</span>
          <ChevronDown
            :size="16"
            class="flex-none text-ink-3"
            :class="{ 'rotate-180': openId === task.id }"
          />
        </button>
      </h3>
      <StageTaskCard
        v-if="openId === task.id"
        class="pb-4"
        :task="task"
        :done="solved[task.id] === true"
        @solved="learning.recordTask(lesson.stage!.manifest.id, task.id, $event)"
      />
    </li>
  </ul>
  <EmptyState v-else title="Заданий для этого этапа пока нет" />
</template>
