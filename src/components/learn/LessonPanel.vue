<script setup lang="ts">
/**
 * A stage is read page by page: overview, steps, summary. A page is one text from top to bottom, its parts go in the
 * order of reading. Terms, sources and elements open over the page, so the reader never loses the place.
 */
import { ArrowLeft, ArrowRight } from '@lucide/vue'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'
import { RouterLink } from 'vue-router'
import EmptyState from '@/components/ui/EmptyState.vue'
import { STAGE_STATUS_LABELS, stageNumber } from '@/services/format'
import { OVERVIEW, SUMMARY } from '@/services/lessonText'
import { useDraftsStore } from '@/stores/drafts'
import { useLearningStore } from '@/stores/learning'
import { useLessonStore } from '@/stores/lesson'
import { useSceneStore } from '@/stores/scene'
import { useUiStore } from '@/stores/ui'
import ElementPanel from './ElementPanel.vue'
import { FEED, type FeedPart } from './FeedSection.vue'
import LessonNote from './LessonNote.vue'
import OverviewFeed from './OverviewFeed.vue'
import { readingPlaces } from './readingPlaces'
import StepFeed from './StepFeed.vue'
import SummaryFeed from './SummaryFeed.vue'

const ui = useUiStore()
const lesson = useLessonStore()
const learning = useLearningStore()
const drafts = useDraftsStore()
const scene = useSceneStore()
const body = useTemplateRef('body')
const back = useTemplateRef('back')

const manifest = computed(() => lesson.manifest)
const page = computed(() =>
  lesson.stepKey === OVERVIEW ? OverviewFeed : lesson.stepKey === SUMMARY ? SummaryFeed : StepFeed,
)
const place = computed(() => (lesson.stage ? `${lesson.stage.manifest.id}/${lesson.stepKey}` : null))

/** App.vue hides the panel then: a hidden page has no scroll to read or to set. */
const shown = computed(() => ui.rightOpen && !ui.maximised)
// The place in every page is remembered: the old page is measured before it goes, the new one is scrolled when drawn.
function savePlace(key: string | null) {
  if (key && body.value) readingPlaces.set(key, body.value.scrollTop)
}
watch([place, shown], ([key], [oldKey, wasShown]) => {
  if (wasShown) savePlace(oldKey)
  if (key === oldKey) return
  ui.note = null
  ui.elementOpen = false
})
function restorePlace() {
  if (!shown.value) return
  if (place.value) body.value?.scrollTo({ top: readingPlaces.get(place.value) ?? 0 })
  markCurrent()
}
watch([place, shown], restorePlace, { flush: 'post' })
onMounted(restorePlace)
onBeforeUnmount(() => {
  if (shown.value) savePlace(place.value)
  ui.note = null
  ui.elementOpen = false
})

const parts = shallowRef<FeedPart[]>([])
const currentPart = ref(0)
provide(FEED, {
  add(part) {
    const after = (a: FeedPart, b: FeedPart) =>
      a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
    parts.value = [...parts.value, part].sort(after)
  },
  remove: (part) => (parts.value = parts.value.filter((item) => item !== part)),
})
/** A part is current once its title has come near the top; the last one may be too short to get there. */
function markCurrent() {
  const { scrollTop = 0, clientHeight = 0, scrollHeight = 0 } = body.value ?? {}
  const atEnd = scrollTop > 0 && scrollTop + clientHeight >= scrollHeight - 2
  currentPart.value = atEnd
    ? parts.value.length - 1
    : Math.max(0, parts.value.filter(({ element }) => element.offsetTop <= scrollTop + 60).length - 1)
}
function goTo({ element }: FeedPart) {
  body.value?.scrollTo({ top: element.offsetTop, behavior: 'smooth' })
  element.querySelector('h2')?.focus({ preventScroll: true })
}

const ticked = computed(
  () => !!lesson.stageId && learning.recordOf(lesson.stageId).steps.includes(lesson.stepKey),
)
const next = computed(() => {
  const { nextStep, nextStage, stageId } = lesson
  if (nextStep)
    return {
      place: `${stageId}/${nextStep.id}`,
      to: `/learn/${stageId}/${nextStep.id}`,
      title: nextStep.title,
    }
  if (!nextStage) return null
  const title = `этап ${stageNumber(nextStage.id)}, ${nextStage.title}`
  return { place: `${nextStage.id}/${OVERVIEW}`, to: `/learn/${nextStage.id}`, title }
})

/** The note takes the bottom of the panel: what was clicked there must stay in sight. */
let noteOpener: HTMLElement | null = null
watch(
  () => ui.note,
  async (note, old) => {
    if (!note) return
    if (!old || document.activeElement !== document.body) noteOpener = document.activeElement as HTMLElement
    await nextTick()
    if (body.value?.contains(noteOpener)) noteOpener?.scrollIntoView({ block: 'nearest' })
  },
)
function closeNote() {
  ui.note = null
  if (body.value?.contains(noteOpener)) noteOpener?.focus({ preventScroll: true })
}
/** Opened from the text, the card takes the focus and gives it back; a click on the model leaves it on the model. */
let elementOpener: HTMLElement | null = null
watch(
  () => ui.elementOpen,
  async (open) => {
    if (!open) return
    const active = document.activeElement as HTMLElement
    elementOpener = body.value?.contains(active) ? active : null
    await nextTick()
    if (elementOpener) back.value?.focus()
  },
)
async function closeElement() {
  ui.elementOpen = false
  scene.pick(null)
  await nextTick()
  elementOpener?.focus({ preventScroll: true })
}
function onEscape() {
  if (ui.elementOpen) void closeElement()
  else if (ui.note) closeNote()
}
</script>

<template>
  <div class="lesson flex h-full flex-col" @keydown.esc="onEscape">
    <header v-if="manifest" class="flex flex-none items-start gap-2.5 px-4 pt-2.5 pb-2">
      <span class="bubble mt-0.5 size-7!" :data-state="learning.stateOf(manifest.id)">{{
        stageNumber(manifest.id)
      }}</span>
      <div class="min-w-0 flex-1">
        <h1 class="text-lg leading-[21px] font-bold" data-testid="stage-title">{{ manifest.title }}</h1>
        <p class="label mt-0.5">
          {{ manifest.titleEn }} · {{ manifest.durationMin }} мин ·
          {{ STAGE_STATUS_LABELS[manifest.status].toLowerCase() }}
        </p>
      </div>
    </header>

    <div class="relative flex min-h-0 flex-1 flex-col border-t border-rule-2">
      <div class="flex min-h-0 flex-1 flex-col" :inert="ui.elementOpen">
        <nav v-if="parts.length > 1" class="contents-line flex-none" aria-label="Содержание страницы">
          <button
            v-for="(part, index) in parts"
            :key="part.title"
            type="button"
            :aria-current="index === currentPart || undefined"
            @click="goTo(part)"
          >
            {{ part.title }}
          </button>
        </nav>

        <div
          id="lesson-body"
          ref="body"
          tabindex="0"
          role="region"
          aria-label="Урок"
          class="relative min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-8 -outline-offset-2"
          @scroll.passive="markCurrent"
        >
          <template v-if="lesson.stage">
            <!-- A page starts anew after a reset: it reads its drafts once. -->
            <component :is="page" :key="`${place}/${drafts.epoch}`" class="feed" />
            <footer class="mt-6 flex flex-wrap items-center gap-3 border-t-2 border-ink pt-3">
              <label class="flex cursor-pointer items-center gap-2 py-1">
                <input
                  type="checkbox"
                  class="size-4 accent-good"
                  :checked="ticked"
                  data-testid="step-done"
                  @change="lesson.tickStep(lesson.stepKey, ($event.target as HTMLInputElement).checked)"
                />
                Отметить пройденным
              </label>
              <RouterLink
                v-if="next"
                :to="next.to"
                class="btn btn-main ml-auto"
                data-testid="page-next"
                @click="readingPlaces.delete(next.place)"
              >
                Дальше: {{ next.title }} <ArrowRight :size="15" class="flex-none" />
              </RouterLink>
            </footer>
          </template>
          <p v-else-if="lesson.status === 'loading'" role="status" class="text-ink-2">Загружается урок…</p>
          <EmptyState
            v-else-if="lesson.status === 'error'"
            title="Урок не открылся"
            data-testid="stage-error"
          >
            <p>Материалы этапа не загрузились. Модель, смета и карточки элементов работают без них.</p>
            <button type="button" class="btn mt-3" data-testid="stage-retry" @click="lesson.retry()">
              Повторить
            </button>
          </EmptyState>
        </div>
        <LessonNote @close="closeNote" />
      </div>

      <div
        v-if="ui.elementOpen"
        class="absolute inset-0 z-10 overflow-y-auto bg-panel px-4 pt-3 pb-10"
        data-testid="element-card"
      >
        <button ref="back" type="button" class="btn mb-3" data-testid="element-close" @click="closeElement">
          <ArrowLeft :size="15" /> Вернуться к уроку
        </button>
        <ElementPanel />
      </div>
    </div>
  </div>
</template>

<style scoped>
.feed {
  counter-reset: feed;
}
.contents-line {
  display: flex;
  flex-wrap: wrap;
  padding: 0 12px;
  border-bottom: 1px solid var(--color-rule-2);
  background: var(--color-well);
  counter-reset: contents;
}
.contents-line button {
  min-height: 28px;
  padding: 2px 6px;
  border-bottom: 3px solid transparent;
  font-size: 13px;
  line-height: 16px;
  color: var(--color-ink-2);
  counter-increment: contents;
}
.contents-line button::before {
  content: counter(contents) ' ';
  font-family: var(--font-narrow);
  color: var(--color-ink-3);
}
.contents-line button:hover {
  color: var(--color-accent);
}
.contents-line button[aria-current] {
  border-color: var(--color-accent);
  color: var(--color-ink);
}
/* Leaves the lesson for another browser tab. */
.lesson :deep(.link[target='_blank'])::after {
  content: ' ↗';
  font-size: 0.85em;
}
@media (max-width: 420px) {
  .contents-line button {
    min-height: 34px;
  }
}
</style>
