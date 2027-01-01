<script setup lang="ts">
import { computed } from 'vue'
import type { MistakeNote, Substage } from '@/domain/education'
import { ROLES } from '@/education/roles'
import { useLessonStore } from '@/stores/lesson'
import { useUiStore } from '@/stores/ui'

const props = defineProps<{ mistake: Substage['commonMistakes'][number]; note?: MistakeNote }>()

const lesson = useLessonStore()
const ui = useUiStore()
const sources = computed(() =>
  (props.note?.referenceIds ?? []).map((id) => {
    const index = lesson.stage?.references.findIndex((reference) => reference.id === id) ?? -1
    return { id, number: index + 1, title: lesson.stage?.references[index]?.title }
  }),
)
</script>

<template>
  <details class="group py-2 text-sm" data-testid="mistake">
    <summary class="cursor-pointer">
      <b>{{ mistake.mistake }}</b>
      <span class="mt-0.5 block text-ink-2">{{ mistake.consequence }}</span>
      <span v-if="note" class="mt-1 flex flex-wrap items-center gap-1.5">
        <span v-for="role in note.who" :key="role" class="tag">{{ ROLES[role] }}</span>
        <span v-if="note.unless" class="tag depends">зависит от условий</span>
        <span class="link ml-auto group-open:hidden">Разобрать</span>
      </span>
    </summary>
    <dl v-if="note" class="mt-2 grid gap-2 border-l-2 border-rule-2 pl-3">
      <div>
        <dt class="text-ink-3">Что вам могут сказать</dt>
        <dd class="italic">«{{ note.says }}»</dd>
      </div>
      <div>
        <dt class="font-bold text-bad">Почему это ошибка</dt>
        <dd>{{ note.why }}</dd>
      </div>
      <div>
        <dt class="font-bold text-good">Как правильно</dt>
        <dd>{{ note.right }}</dd>
      </div>
      <div v-if="note.unless">
        <dt class="font-bold text-warn">Когда собеседник может быть прав</dt>
        <dd>{{ note.unless }}</dd>
      </div>
      <div>
        <dt class="font-bold">Как проверить на месте</dt>
        <dd>{{ note.check }}</dd>
      </div>
      <div v-if="note.example">
        <dt class="text-ink-3">Учебный пример, не реальный случай</dt>
        <dd>{{ note.example }}</dd>
      </div>
      <div v-if="sources.length" class="text-ink-2">
        <dt class="inline">Источники:</dt>
        <dd v-for="source in sources" :key="source.id" class="ml-1 inline">
          <button
            type="button"
            class="link"
            :title="source.title"
            @click="ui.note = { kind: 'source', id: source.id }"
          >
            [{{ source.number }}]
          </button>
        </dd>
      </div>
    </dl>
  </details>
</template>

<style scoped>
.depends {
  border-color: var(--color-warn);
  background: var(--color-warn-soft);
  color: var(--color-warn);
}
</style>
