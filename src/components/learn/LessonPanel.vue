<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch, type Component } from 'vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { STAGE_STATUS_LABELS, stageNumber } from '@/services/format'
import { useDraftsStore } from '@/stores/drafts'
import { useLearningStore } from '@/stores/learning'
import { useLessonStore } from '@/stores/lesson'
import { LESSON_TABS, useUiStore, type LessonTab } from '@/stores/ui'
import ElementPanel from './ElementPanel.vue'
import EstimateTab from './EstimateTab.vue'
import MaterialsTab from './MaterialsTab.vue'
import MistakesTab from './MistakesTab.vue'
import QualityTab from './QualityTab.vue'
import QuizTab from './QuizTab.vue'
import SourcesTab from './SourcesTab.vue'
import StepTab from './StepTab.vue'
import TasksTab from './TasksTab.vue'
import TheoryTab from './TheoryTab.vue'
import ToolsTab from './ToolsTab.vue'

const TABS: Record<LessonTab, Component> = {
  theory: TheoryTab,
  step: StepTab,
  mistakes: MistakesTab,
  task: TasksTab,
  quiz: QuizTab,
  quality: QualityTab,
  element: ElementPanel,
  materials: MaterialsTab,
  tools: ToolsTab,
  estimate: EstimateTab,
  sources: SourcesTab,
}

/** Tabs in the first of the two rows; the styles below use the same number. */
const FIRST_ROW = 6

const ui = useUiStore()
const lesson = useLessonStore()
const learning = useLearningStore()
const drafts = useDraftsStore()
const body = useTemplateRef('body')

const manifest = computed(() => lesson.manifest)
const marks = computed<Partial<Record<LessonTab, boolean>>>(() => {
  const { stage } = lesson
  if (!stage) return {}
  const record = learning.recordOf(stage.manifest.id)
  return {
    task: stage.module.tasks.length > 0 && stage.module.tasks.every((task) => record.tasks[task.id]),
    quiz: record.quiz?.passed === true,
  }
})
/** The element card and the estimate come from the model and work without the lesson. */
const needsLesson = computed(() => !['element', 'estimate'].includes(ui.tab))
/** Tabs of a lesson start anew for another stage and after a reset: they read their drafts once. */
const tabKey = computed(() =>
  needsLesson.value ? `${ui.tab}/${lesson.stage?.manifest.id}/${drafts.epoch}` : ui.tab,
)

watch(
  [() => ui.tab, () => lesson.stageId, () => lesson.substageId],
  async ([tab, stage], [oldTab, oldStage]) => {
    await nextTick()
    if (tab !== oldTab || stage !== oldStage || tab === 'step') body.value?.scrollTo({ top: 0 })
  },
)

function onTabKey(event: KeyboardEvent) {
  const { length } = LESSON_TABS
  const index = LESSON_TABS.findIndex((tab) => tab.id === ui.tab)
  // Two rows: the first has one tab more.
  const otherRow = index < FIRST_ROW ? Math.min(index + FIRST_ROW, length - 1) : index - FIRST_ROW
  const next = {
    ArrowRight: index + 1,
    ArrowLeft: index - 1,
    ArrowDown: otherRow,
    ArrowUp: otherRow,
    Home: 0,
    End: length - 1,
  }[event.key]
  if (next === undefined) return
  event.preventDefault()
  ui.tab = LESSON_TABS[(next + length) % length]!.id
  void nextTick(() => document.getElementById(`tab-${ui.tab}`)?.focus())
}
</script>

<template>
  <div class="flex h-full flex-col">
    <header v-if="manifest" class="flex flex-none items-start gap-2.5 px-4 pt-2.5 pb-2">
      <span class="bubble mt-0.5 size-7!" :data-state="learning.stateOf(manifest.id)">{{
        stageNumber(manifest.id)
      }}</span>
      <div class="min-w-0 flex-1">
        <h1 class="text-lg leading-[21px] font-bold" data-testid="stage-title">{{ manifest.title }}</h1>
        <p class="label mt-0.5">
          {{ manifest.titleEn }} · {{ manifest.durationMin }} мин ·
          <button type="button" class="link" @click="ui.openTab('sources')">
            {{ STAGE_STATUS_LABELS[manifest.status].toLowerCase() }}
          </button>
        </p>
      </div>
    </header>

    <div class="tabs flex-none" role="tablist" aria-label="Содержание этапа" @keydown="onTabKey">
      <button
        v-for="tab in LESSON_TABS"
        :id="`tab-${tab.id}`"
        :key="tab.id"
        type="button"
        role="tab"
        aria-controls="lesson-body"
        :aria-selected="ui.tab === tab.id"
        :tabindex="ui.tab === tab.id ? 0 : -1"
        :data-testid="`tab-${tab.id}`"
        @click="ui.tab = tab.id"
      >
        {{ tab.label }}<span v-if="marks[tab.id]" class="text-good" title="Выполнено"> ✓</span>
      </button>
    </div>

    <div
      id="lesson-body"
      ref="body"
      role="tabpanel"
      tabindex="0"
      :aria-labelledby="`tab-${ui.tab}`"
      class="min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-10 -outline-offset-2"
    >
      <component :is="TABS[ui.tab]" v-if="lesson.stage || !needsLesson" :key="tabKey" />
      <p v-else-if="lesson.status === 'loading'" role="status" class="text-ink-2">Загружается урок…</p>
      <EmptyState v-else-if="lesson.status === 'error'" title="Урок не открылся" data-testid="stage-error">
        <p>Материалы этапа не загрузились. Модель, смета и карточки элементов работают без них.</p>
        <button type="button" class="btn mt-3" data-testid="stage-retry" @click="lesson.retry()">
          Повторить
        </button>
      </EmptyState>
    </div>
  </div>
</template>

<style scoped>
.tabs {
  display: grid;
  grid-template-columns: repeat(30, 1fr);
  border-block: 1px solid var(--color-rule-2);
  background: var(--color-well);
}
.tabs button {
  grid-column: span 5;
  min-width: 0;
  min-height: 28px;
  padding: 2px;
  border-right: 1px solid var(--color-rule);
  border-bottom: 1px solid var(--color-rule);
  font-size: 13px;
  line-height: 16px;
  color: var(--color-ink-2);
  white-space: nowrap;
}
.tabs button:nth-child(n + 7) {
  grid-column: span 6;
  border-bottom: 0;
}
.tabs button:nth-child(6),
.tabs button:last-child {
  border-right: 0;
}
.tabs button:hover {
  color: var(--color-accent);
}
.tabs button[aria-selected='true'] {
  background: var(--color-panel);
  box-shadow: inset 0 3px 0 var(--color-accent);
  font-weight: 700;
  color: var(--color-ink);
}
@media (max-width: 420px) {
  .tabs button {
    min-height: 34px;
    font-family: var(--font-narrow);
  }
}
</style>
