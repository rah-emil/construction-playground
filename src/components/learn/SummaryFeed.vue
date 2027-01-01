<script setup lang="ts">
/** Last page of a stage: what belongs to the whole of it and not to one step. */
import { computed } from 'vue'
import { CLAIMS } from '@/services/format'
import { SUMMARY } from '@/services/lessonText'
import { useLessonStore } from '@/stores/lesson'
import { useUiStore } from '@/stores/ui'
import FeedSection from './FeedSection.vue'
import MaterialList from './MaterialList.vue'
import QualityChecks from './QualityChecks.vue'
import StageEstimate from './StageEstimate.vue'
import StageMistakes from './StageMistakes.vue'
import StageQuiz from './StageQuiz.vue'
import StageSources from './StageSources.vue'
import TaskList from './TaskList.vue'
import TheoryText from './TheoryText.vue'
import ToolList from './ToolList.vue'

const lesson = useLessonStore()
const ui = useUiStore()
const stage = computed(() => lesson.stage!)
const theory = computed(() => lesson.theory.get(SUMMARY))
/** Badges of a claim: numbers as in the list of sources. */
const sourcesOf = (ids: readonly string[]) =>
  ids.flatMap((id) => {
    const index = stage.value.references.findIndex((reference) => reference.id === id)
    return index < 0 ? [] : [{ id, number: index + 1, title: stage.value.references[index]!.title }]
  })
</script>

<template>
  <div data-testid="summary-panel">
    <h2 class="text-lg font-bold">Итоги этапа</h2>
    <p class="mt-1 text-ink-2">
      Всё, что относится к этапу целиком: проверка работ, практика, деньги, источники.
    </p>

    <FeedSection v-if="theory || stage.module.keyClaims.length" title="Главное">
      <TheoryText v-if="theory" :text="theory" />
      <ul v-if="stage.module.keyClaims.length" class="rows mt-3">
        <li v-for="claim in stage.module.keyClaims" :key="claim.text" class="py-1.5 text-sm">
          <span class="claim" :data-kind="claim.kind" :title="CLAIMS[claim.kind].hint">{{
            CLAIMS[claim.kind].label
          }}</span>
          {{ claim.text }}
          <button
            v-for="source in sourcesOf(claim.referenceIds)"
            :key="source.id"
            type="button"
            class="ref-badge"
            :title="source.title"
            :aria-label="`Источник ${source.number}: ${source.title}`"
            @click="ui.note = { kind: 'source', id: source.id }"
          >
            {{ source.number }}
          </button>
        </li>
      </ul>
    </FeedSection>
    <FeedSection title="Контроль качества" short="Контроль"><QualityChecks /></FeedSection>
    <FeedSection title="Задания"><TaskList /></FeedSection>
    <FeedSection title="Вопросы"><StageQuiz /></FeedSection>
    <FeedSection title="Смета этапа" short="Смета"><StageEstimate /></FeedSection>
    <FeedSection title="Справка по всем шагам" short="Справка">
      <div class="rows border-y border-rule">
        <details class="py-2" data-testid="all-mistakes">
          <summary class="font-bold">Ошибки этапа по ролям</summary>
          <StageMistakes class="mt-2" />
        </details>
        <details class="py-2">
          <summary class="font-bold">Материалы этапа</summary>
          <MaterialList />
        </details>
        <details class="py-2">
          <summary class="font-bold">Инструменты этапа</summary>
          <ToolList />
        </details>
      </div>
    </FeedSection>
    <FeedSection title="Источники"><StageSources /></FeedSection>
  </div>
</template>
