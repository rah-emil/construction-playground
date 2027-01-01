<script setup lang="ts">
import { computed } from 'vue'
import { theoryRenderer } from '@/services/theory'
import { useLessonStore } from '@/stores/lesson'
import { useUiStore } from '@/stores/ui'

const props = defineProps<{ text: string }>()

const lesson = useLessonStore()
const ui = useUiStore()
const html = computed(() => theoryRenderer.render(props.text, lesson.stage?.references))

/** Links and badges live inside v-html, so one listener serves all of them. */
function onClick(event: MouseEvent) {
  // With a modifier the term opens the glossary in a new tab, as any link.
  if (event.metaKey || event.ctrlKey || event.shiftKey) return
  const target = event.target as HTMLElement
  const reference = target.closest<HTMLElement>('[data-ref]')
  if (reference) {
    ui.note = { kind: 'source', id: reference.dataset.ref! }
    return
  }
  const term = target.closest<HTMLElement>('[data-term]')
  if (!term) return
  event.preventDefault()
  ui.note = { kind: 'term', id: decodeURIComponent(term.dataset.term!) }
}
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- raw HTML is disabled in the renderer, see services/markdown.ts -->
  <article class="prose" data-testid="theory" @click="onClick" v-html="html" />
</template>
