<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { readingPlaces } from '@/components/learn/readingPlaces'
import { getStage, loadStage } from '@/education'
import { plural, stageNumber } from '@/services/format'
import { OVERVIEW, SUMMARY } from '@/services/lessonText'
import { isRight, isTestPassed, passMark, type AskedQuestion, type TestScore } from '@/services/partTest'

const props = defineProps<{ asked: AskedQuestion[]; result: TestScore }>()
defineEmits<{ restart: [] }>()

const passed = computed(() => isTestPassed(props.result))
const numbered = computed(() => props.asked.map((item, index) => ({ ...item, number: index + 1 })))
const groups = computed(() =>
  [
    { id: 'wrong', title: 'Разберите ошибки', items: numbered.value.filter((item) => !isRight(item)) },
    { id: 'right', title: 'Верные ответы', items: numbered.value.filter(isRight) },
  ].filter(({ items }) => items.length),
)
/** The bank has changed since: the score stays, the question cannot be shown. */
const lost = computed(() => props.result.total - props.asked.length)

/** Titles of the steps are in the lessons, which load one by one; until then the link names the stage. */
const stepTitles = ref<Record<string, string>>({ [OVERVIEW]: 'Обзор этапа', [SUMMARY]: 'Итоги этапа' })
watch(
  () => new Set(props.asked.filter((item) => !isRight(item)).map(({ question }) => question.stageId)),
  (ids) => {
    for (const id of ids)
      loadStage(id).then(
        ({ module }) => {
          for (const step of module.substages) stepTitles.value[`${id}/${step.id}`] = step.title
        },
        () => undefined, // The link works without the title.
      )
  },
  { immediate: true },
)
function lessonOf({ question: { stageId, step } }: AskedQuestion) {
  const title = stepTitles.value[step] ?? stepTitles.value[`${stageId}/${step}`] ?? getStage(stageId)?.title
  return {
    to: `/learn/${stageId}${step === OVERVIEW ? '' : `/${step}`}`,
    text: `этап ${stageNumber(stageId)}, ${title}`,
    place: `${stageId}/${step}`,
  }
}
/** The chosen option, then the right one. */
const shown = ({ question, answer }: AskedQuestion) => [
  ...new Set([answer ?? question.correct, question.correct]),
]
const rest = (item: AskedQuestion) => item.order.filter((option) => !shown(item).includes(option))
</script>

<template>
  <div data-testid="test-result">
    <h2 class="text-lg font-bold" :class="passed ? 'text-good' : 'text-bad'" tabindex="-1">
      {{ passed ? 'Тест пройден' : 'Тест пока не пройден' }}: {{ result.right }} из {{ result.total }}
    </h2>
    <p class="mt-1 text-ink-2">
      {{
        passed
          ? 'Пройдите его ещё раз позже: другие вопросы покажут, что материал понят, а не запомнен.'
          : `Для зачёта нужно не меньше ${passMark(result.total)}. Разберите ошибки и попробуйте ещё раз.`
      }}
    </p>
    <button
      type="button"
      class="btn mt-3"
      :class="{ 'btn-main': !passed }"
      data-testid="test-restart"
      @click="$emit('restart')"
    >
      Пройти ещё раз с другими вопросами
    </button>
    <p v-if="lost > 0" class="mt-3 text-sm text-ink-2" data-testid="test-lost">
      {{ lost }} {{ plural(lost, 'вопрос', 'вопроса', 'вопросов') }} этой попытки с тех пор
      {{ plural(lost, 'изменился', 'изменились', 'изменились') }} и здесь не
      {{ plural(lost, 'показан', 'показаны', 'показаны') }}.
    </p>

    <section v-for="group in groups" :key="group.id" class="mt-6" :data-testid="`test-${group.id}`">
      <h3 class="border-t-2 border-ink pt-2 text-base font-bold">
        {{ group.title }} <span class="font-normal text-ink-2">({{ group.items.length }})</span>
      </h3>
      <ol class="rows">
        <li v-for="item in group.items" :key="item.question.key" class="py-3.5">
          <p class="text-md font-bold">{{ item.number }}. {{ item.question.question }}</p>
          <div
            v-for="option in shown(item)"
            :key="option"
            class="answer mt-2"
            :data-state="option === item.question.correct ? 'right' : 'wrong'"
          >
            <p class="flex gap-2">
              <span class="mark" aria-hidden="true">{{ option === item.question.correct ? '✓' : '✕' }}</span>
              <span>
                <span class="label block">{{
                  option !== item.question.correct
                    ? 'Ваш ответ, неверно'
                    : option === item.answer
                      ? 'Ваш ответ, верно'
                      : 'Верный ответ'
                }}</span>
                {{ item.question.options[option] }}
              </span>
            </p>
            <p class="mt-1 pl-[26px] text-sm text-ink-2">{{ item.question.explanations[option] }}</p>
          </div>
          <p v-if="group.id === 'wrong'" class="mt-2 text-sm">
            Перечитать:
            <RouterLink
              :to="lessonOf(item).to"
              class="link"
              data-testid="test-lesson"
              @click="readingPlaces.delete(lessonOf(item).place)"
              >{{ lessonOf(item).text }}</RouterLink
            >
          </p>
          <details class="mt-2 text-sm">
            <summary class="text-ink-2">Почему не другие варианты</summary>
            <ul class="mt-1.5 grid gap-2 pl-[26px]">
              <li v-for="option in rest(item)" :key="option">
                {{ item.question.options[option] }}
                <span class="block text-ink-2">{{ item.question.explanations[option] }}</span>
              </li>
            </ul>
          </details>
        </li>
      </ol>
    </section>
  </div>
</template>

<style scoped>
.answer {
  padding: 6px 10px 7px 8px;
  border: 1px solid var(--color-good);
  background: var(--color-good-soft);
}
.answer[data-state='wrong'] {
  border-color: var(--color-bad);
  background: var(--color-bad-soft);
}
.mark {
  width: 18px;
  flex: none;
  text-align: center;
  font-weight: 700;
  color: var(--color-good);
}
[data-state='wrong'] .mark {
  color: var(--color-bad);
}
</style>
