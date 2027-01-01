<script setup lang="ts">
/**
 * The test at the end of a part takes the place of the lesson: start page, questions, result. The page is in the
 * address, so a reload and the way back from a lesson lead to the same one.
 */
import { ArrowRight, ClipboardCheck } from '@lucide/vue'
import { computed, nextTick, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { readingPlaces, testPlace, useReadingPlace, type TestView } from '@/components/learn/readingPlaces'
import EmptyState from '@/components/ui/EmptyState.vue'
import { useSceneRequest } from '@/composables/useSceneRequest'
import type { BlockId, PartQuestion } from '@/domain/education'
import { BLOCKS, loadPartQuestions, STAGES } from '@/education'
import { stageNumber } from '@/services/format'
import { askedQuestions, canContinue, isTestPassed } from '@/services/partTest'
import { useLearningStore } from '@/stores/learning'
import { useLessonStore } from '@/stores/lesson'
import { useProjectStore } from '@/stores/project'
import TestQuestions from './TestQuestions.vue'
import TestResult from './TestResult.vue'
import TestStart from './TestStart.vue'

const props = defineProps<{ block: BlockId; page: 'questions' | 'result' | null }>()

const router = useRouter()
const learning = useLearningStore()
const project = useProjectStore()
const body = useTemplateRef('body')

// A neutral picture: the last step of a lesson might give an answer away.
useSceneRequest(() => ({
  key: `test/${props.block}`,
  view: { at: 'complete' },
  overlays: null,
  params: project.params,
  environment: project.environment,
}))

const title = computed(() => BLOCKS.find(({ id }) => id === props.block)!.title)
const stages = computed(() => STAGES.filter((stage) => stage.block === props.block))
const nextStage = computed(() => STAGES[STAGES.indexOf(stages.value.at(-1)!) + 1] ?? null)

const bank = shallowRef<PartQuestion[]>([])
const status = ref<'loading' | 'ready' | 'error'>('loading')
/** The button that led here is gone with its page. Not after a reload: then nothing was focused. */
let focusLost = useLessonStore().stageId !== null
async function load() {
  const { block } = props
  status.value = 'loading'
  try {
    const questions = await loadPartQuestions(block)
    if (block !== props.block) return // another test was opened meanwhile
    bank.value = questions
    status.value = 'ready'
  } catch (error) {
    if (block !== props.block) return
    console.warn(`Questions of part ${block} are not available`, error)
    status.value = 'error'
  }
  await nextTick()
  // The title, or the button that tries again. A focus that is somewhere else stays there.
  // Back at a place in the middle of the page, the title is far above: then the page itself.
  if (focusLost && document.activeElement === document.body) {
    const target = body.value?.scrollTop ? body.value : body.value?.querySelector<HTMLElement>('h2, button')
    target?.focus({ preventScroll: true })
  }
  focusLost = false
}
function reload() {
  focusLost = true
  void load()
}

const attempt = computed(() => learning.testOf(props.block).attempt)
const asked = computed(() => askedQuestions(attempt.value?.questions ?? [], bank.value))
const unfinished = computed(
  () => !!attempt.value && !attempt.value.result && canContinue(asked.value, attempt.value.questions),
)
const view = computed<TestView>(() => {
  if (props.page && attempt.value?.result) return 'result'
  return props.page === 'questions' && unfinished.value ? 'questions' : 'start'
})
const place = computed(() => (status.value === 'ready' ? testPlace(props.block, view.value) : null))
useReadingPlace(body, place)

/** Read out when the answers are checked. */
const announcement = ref('')
watch(
  () => props.block,
  () => {
    announcement.value = ''
    void load()
  },
  { immediate: true },
)
/** Opens another page of the test from its top. The button that did it is gone, so the focus goes to the title. */
async function show(page: 'questions' | 'result', replace = false) {
  const to = { name: 'test', params: { block: props.block, page } }
  await (replace ? router.replace(to) : router.push(to))
  await nextTick()
  readingPlaces.delete(testPlace(props.block, page))
  body.value?.scrollTo({ top: 0 })
  body.value?.querySelector('h2')?.focus({ preventScroll: true })
}

/**
 * The second half of a double click lands on the page that the first one has opened: it must not answer a question.
 * A new click counts at once; clicks by keyboard and screen readers have no series (`detail` 0 or 1).
 */
const DOUBLE_TAP = { time: 500, distance: 8 }
const screen = () => `${props.block}/${view.value}/${attempt.value?.id}`
let series: { screen: string; time: number; x: number; y: number } | null = null
function isStray(event: MouseEvent): boolean {
  const { detail, timeStamp, clientX, clientY } = event
  // A touch screen does not always count the taps.
  const near =
    (event as PointerEvent).pointerType === 'touch' &&
    !!series &&
    timeStamp - series.time < DOUBLE_TAP.time &&
    Math.hypot(clientX - series.x, clientY - series.y) < DOUBLE_TAP.distance
  return (detail > 1 || near) && series?.screen !== screen()
}
function onClick(event: MouseEvent) {
  if (isStray(event)) {
    event.preventDefault()
    event.stopPropagation()
  } else if (event.detail > 0)
    series = { screen: screen(), time: event.timeStamp, x: event.clientX, y: event.clientY }
}

function start() {
  const repeated = view.value === 'result'
  announcement.value = ''
  learning.startTest(props.block, bank.value)
  void show('questions', repeated)
}
function finish() {
  learning.finishTest(props.block, bank.value)
  const result = attempt.value?.result
  if (!result) return
  const verdict = isTestPassed(result) ? 'Тест пройден' : 'Тест пока не пройден'
  announcement.value = `${verdict}. Верно ${result.right} из ${result.total}.`
  // Back from the result leads to the start page, not to the questions that are closed now.
  void show('result', true)
}
</script>

<template>
  <div class="flex h-full flex-col" data-testid="part-test">
    <header class="flex flex-none items-start gap-2.5 border-b border-rule-2 px-4 pt-2.5 pb-2">
      <span class="bubble mt-0.5 size-7!"><ClipboardCheck :size="16" /></span>
      <div class="min-w-0 flex-1">
        <h1 class="text-lg leading-[21px] font-bold" data-testid="test-title">Тест части {{ block }}</h1>
        <p class="label mt-0.5">
          {{ title }} · этапы {{ stageNumber(stages[0]!.id) }}–{{ stageNumber(stages.at(-1)!.id) }}
        </p>
      </div>
    </header>
    <p class="sr-only" role="status">{{ announcement }}</p>

    <div
      ref="body"
      tabindex="0"
      role="region"
      aria-label="Тест"
      class="relative min-h-0 flex-1 scroll-pb-16 overflow-y-auto px-4 pt-3 -outline-offset-2"
      @mousedown.capture="isStray($event) && $event.preventDefault()"
      @click.capture="onClick"
    >
      <p v-if="status === 'loading'" role="status" class="text-ink-2">Загружаются вопросы…</p>
      <EmptyState v-else-if="status === 'error'" title="Вопросы не загрузились" data-testid="test-error">
        <p>Ваши ответы и прошлые результаты сохранены.</p>
        <button type="button" class="btn mt-3" data-testid="test-reload" @click="reload">Повторить</button>
      </EmptyState>
      <TestQuestions
        v-else-if="view === 'questions'"
        :key="attempt!.id"
        :asked="asked"
        @answer="(key, option) => learning.answerTest(block, key, option)"
        @finish="finish"
      />
      <template v-else>
        <TestResult
          v-if="view === 'result'"
          :key="attempt!.id"
          :asked="asked"
          :result="attempt!.result!"
          @restart="start"
        />
        <TestStart
          v-else
          :block="block"
          :stages="stages"
          :available="bank.length"
          :answered="unfinished ? asked.filter(({ answer }) => answer !== null).length : null"
          @start="start"
          @resume="show('questions')"
          @review="show('result')"
        />
        <footer v-if="nextStage" class="mt-6 flex border-t-2 border-ink pt-3 pb-8">
          <RouterLink
            :to="`/learn/${nextStage.id}`"
            class="btn ml-auto"
            :class="{ 'btn-main': view === 'result' && isTestPassed(attempt!.result!) }"
            data-testid="test-next"
          >
            Дальше: этап {{ stageNumber(nextStage.id) }}, {{ nextStage.title }}
            <ArrowRight :size="15" class="flex-none" />
          </RouterLink>
        </footer>
        <div v-else class="pb-8" />
      </template>
    </div>
  </div>
</template>
