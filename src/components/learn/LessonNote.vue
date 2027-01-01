<script setup lang="ts">
/** Explains a term or a source under the lesson: the text above does not move and nothing has to be reopened. */
import { X } from '@lucide/vue'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { GLOSSARY } from '@/education'
import { useLessonStore } from '@/stores/lesson'
import { useUiStore } from '@/stores/ui'
import SourceList from './SourceList.vue'

const emit = defineEmits<{ close: [] }>()

const lesson = useLessonStore()
const ui = useUiStore()
const find = (kind: 'term' | 'source') => (ui.note?.kind === kind ? ui.note.id : null)
const term = computed(() => GLOSSARY.find((item) => item.id === find('term')))
const source = computed(() => lesson.stage?.references.find((item) => item.id === find('source')))
</script>

<template>
  <aside
    v-if="term || source"
    class="flex max-h-[45%] flex-none items-start gap-2 border-t-2 border-ink bg-white pr-2 pl-4"
    aria-label="Пояснение"
    data-testid="lesson-note"
  >
    <div class="max-h-full min-w-0 flex-1 self-stretch overflow-y-auto py-2.5" role="status">
      <template v-if="term">
        <p>
          <b>{{ term.ru }}</b> <span class="text-ink-3">{{ term.en }}</span>
        </p>
        <p class="mt-1 text-sm">{{ term.definition }}</p>
        <RouterLink
          :to="`/glossary/${term.id}`"
          target="_blank"
          class="link mt-1.5 inline-block text-sm"
          data-testid="term-open"
          >Открыть в словаре</RouterLink
        >
      </template>
      <SourceList v-else-if="source" :references="[source]" />
    </div>
    <button type="button" class="icon-btn mt-1.5" aria-label="Закрыть пояснение" @click="emit('close')">
      <X :size="17" />
    </button>
  </aside>
</template>
