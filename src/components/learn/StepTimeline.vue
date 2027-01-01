<script setup lang="ts">
/** Steps of the lesson drawn as a dimension chain: one line, slanted ticks, the current one marked. */
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, Repeat } from '@lucide/vue'
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { usePlayback } from '@/composables/usePlayback'
import { stageNumber } from '@/services/format'
import { OVERVIEW, SUMMARY } from '@/services/lessonText'
import { useLearningStore } from '@/stores/learning'
import { useLessonStore } from '@/stores/lesson'

const STEP_TIME = 4000

const router = useRouter()
const lesson = useLessonStore()
const learning = useLearningStore()
const { playing } = storeToRefs(lesson)

const last = computed(() => lesson.steps.length - 1)
const ticked = computed(() => new Set(lesson.stageId ? learning.recordOf(lesson.stageId).steps : []))
const caption = computed(
  () =>
    lesson.substage?.visualChange ??
    (lesson.stepKey === SUMMARY
      ? 'Контроль, задания, вопросы, смета и источники.'
      : (lesson.manifest?.summary ?? '')),
)

function go(index: number) {
  const step = lesson.steps[index]
  if (step) void router.push(`/learn/${lesson.stageId}${step.id ? `/${step.id}` : ''}`)
}
function goByHand(index: number) {
  playing.value = false
  go(index)
}
usePlayback(
  playing,
  () => {
    if (lesson.stepIndex >= last.value) return false
    go(lesson.stepIndex + 1)
    return true
  },
  STEP_TIME,
)
function togglePlay() {
  if (!playing.value && lesson.stepIndex >= last.value) go(0)
  playing.value = !playing.value
}
function repeat() {
  go(0)
  playing.value = true
}
</script>

<template>
  <div class="px-3 pt-2 pb-2.5">
    <div class="flex items-center gap-2">
      <div class="flex flex-none border border-rule-2 bg-white" role="group" aria-label="Воспроизведение">
        <button
          type="button"
          class="icon-btn"
          aria-label="Предыдущий шаг"
          title="Предыдущий шаг"
          data-testid="substage-prev"
          :disabled="lesson.stepIndex === 0"
          @click="goByHand(lesson.stepIndex - 1)"
        >
          <ChevronLeft :size="18" />
        </button>
        <button
          type="button"
          class="icon-btn"
          :aria-label="playing ? 'Пауза' : 'Показать все шаги'"
          :title="playing ? 'Пауза' : 'Показать все шаги'"
          data-testid="substage-play"
          :disabled="last === 0"
          @click="togglePlay"
        >
          <Pause v-if="playing" :size="17" /><Play v-else :size="17" />
        </button>
        <button
          type="button"
          class="icon-btn"
          aria-label="Повторить сначала"
          title="Повторить сначала"
          :disabled="last === 0"
          @click="repeat"
        >
          <Repeat :size="16" />
        </button>
        <button
          type="button"
          class="icon-btn"
          aria-label="Следующий шаг"
          title="Следующий шаг"
          data-testid="substage-next"
          :disabled="lesson.stepIndex >= last"
          @click="goByHand(lesson.stepIndex + 1)"
        >
          <ChevronRight :size="18" />
        </button>
      </div>
      <p class="line-clamp-2 min-w-0 flex-1 text-sm leading-[17px]" aria-live="polite">
        <b>{{ lesson.steps[lesson.stepIndex]?.title }}.</b>
        {{ caption }}
      </p>
      <RouterLink
        v-if="lesson.closingPart"
        :to="`/test/${lesson.closingPart}`"
        class="btn flex-none"
        :class="{ 'btn-main': lesson.stepIndex >= last }"
        data-testid="stage-next"
      >
        <span class="max-sm:sr-only">Тест части {{ lesson.closingPart }}</span>
        <ArrowRight :size="15" />
      </RouterLink>
      <RouterLink
        v-else-if="lesson.nextStage"
        :to="`/learn/${lesson.nextStage.id}`"
        class="btn flex-none"
        :class="{ 'btn-main': lesson.stepIndex >= last }"
        data-testid="stage-next"
        :title="lesson.nextStage.title"
      >
        <span class="max-sm:sr-only">Этап {{ stageNumber(lesson.nextStage.id) }}</span>
        <ArrowRight :size="15" />
      </RouterLink>
    </div>

    <ol v-if="last > 0" class="chain" aria-label="Шаги этапа">
      <li v-for="(step, index) in lesson.steps" :key="step.id ?? OVERVIEW">
        <button
          type="button"
          class="link-step"
          :data-done="ticked.has(step.id ?? OVERVIEW)"
          :aria-current="index === lesson.stepIndex ? 'step' : undefined"
          :title="step.title"
          @click="goByHand(index)"
        >
          <span class="tick" />
          <span class="name">{{ step.title }}</span>
        </button>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.chain {
  display: flex;
  margin-top: 6px;
}
.chain li {
  flex: 1 1 0;
  min-width: 0;
}
.link-step {
  position: relative;
  display: block;
  width: 100%;
  padding: 15px 4px 0;
  text-align: center;
}
.link-step::before {
  content: '';
  position: absolute;
  top: 7px;
  left: 0;
  right: 0;
  border-top: 1px solid var(--color-ink-3);
}
.chain li:first-child .link-step::before {
  left: 50%;
}
.chain li:last-child .link-step::before {
  right: 50%;
}
.tick {
  position: absolute;
  top: 1px;
  left: calc(50% - 1px);
  height: 13px;
  border-left: 2px solid var(--color-rule-2);
  transform: rotate(40deg);
}
[data-done='true'] .tick {
  border-color: var(--color-good);
}
[aria-current] .tick {
  top: 0;
  left: calc(50% - 5px);
  width: 10px;
  height: 14px;
  border: 0;
  background: var(--color-accent);
  transform: none;
  clip-path: polygon(0 0, 100% 0, 50% 100%);
}
.name {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  hyphens: auto;
  overflow-wrap: anywhere;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  font-family: var(--font-narrow);
  font-size: 12px;
  line-height: 13px;
  color: var(--color-ink-2);
}
.link-step:hover .name {
  color: var(--color-accent);
}
[aria-current] .name {
  font-weight: 700;
  color: var(--color-ink);
}
@media (max-width: 599px) {
  .name {
    display: none;
  }
  .link-step {
    height: 22px;
  }
}
</style>
