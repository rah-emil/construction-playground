<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { scoreQuiz } from '@/services/tasks'
import { useLearningStore } from '@/stores/learning'
import { useLessonStore } from '@/stores/lesson'

const lesson = useLessonStore()
const learning = useLearningStore()
const questions = computed(() => lesson.stage!.quiz)
const answers = ref<(number | null)[]>([])

const answered = computed(() => answers.value.filter((answer) => answer !== null).length)
const finished = computed(() => questions.value.length > 0 && answered.value === questions.value.length)
const score = computed(() => scoreQuiz(questions.value, answers.value))

watch(
  () => lesson.stageId,
  () => {
    const saved = learning.recordOf(lesson.stage!.manifest.id).quiz?.answers
    answers.value = saved?.length === questions.value.length ? [...saved] : questions.value.map(() => null)
  },
  { immediate: true },
)

function answer(question: number, option: number) {
  if (answers.value[question] !== null) return
  answers.value[question] = option
  if (finished.value)
    learning.recordQuiz(lesson.stage!.manifest.id, { answers: [...answers.value], ...score.value })
}
function retry() {
  answers.value = questions.value.map(() => null)
}
function optionState(question: number, option: number) {
  const chosen = answers.value[question]
  if (chosen === null || chosen === undefined) return 'open'
  if (option === questions.value[question]!.correct) return 'right'
  return option === chosen ? 'wrong' : 'other'
}
</script>

<template>
  <div v-if="questions.length" class="grid gap-6">
    <fieldset v-for="(question, q) in questions" :key="question.id">
      <legend class="font-bold">{{ q + 1 }}. {{ question.question }}</legend>
      <div class="mt-2 grid gap-1.5">
        <div v-for="(option, i) in question.options" :key="i">
          <button
            type="button"
            class="option"
            :data-state="optionState(q, i)"
            :data-testid="`quiz-option-${q}-${i}`"
            :aria-disabled="answers[q] !== null"
            @click="answer(q, i)"
          >
            <span class="mark" aria-hidden="true">{{
              { open: 'абвгде'[i], right: '✓', wrong: '✕', other: 'абвгде'[i] }[optionState(q, i)]
            }}</span>
            {{ option }}
            <span v-if="optionState(q, i) === 'right'" class="sr-only">— верный ответ</span>
            <span v-if="optionState(q, i) === 'wrong'" class="sr-only">— ваш ответ, неверно</span>
          </button>
          <p v-if="answers[q] !== null" class="mt-1 mb-1.5 pl-8 text-sm text-ink-2">
            {{ question.explanations[i] }}
          </p>
        </div>
      </div>
    </fieldset>
    <div class="border-t border-ink-2 pt-3" role="status">
      <div v-if="finished" data-testid="quiz-result">
        <p class="text-lg font-bold" :class="score.passed ? 'text-good' : 'text-bad'">
          Верно {{ score.right }} из {{ score.total }}
        </p>
        <p class="text-sm text-ink-2">
          {{ score.passed ? 'Вопросы этапа зачтены.' : 'Прочитайте пояснения и попробуйте ещё раз.' }}
        </p>
        <button type="button" class="btn mt-2" data-testid="quiz-retry" @click="retry">Пройти заново</button>
      </div>
      <p v-else class="text-sm text-ink-2">Отвечено {{ answered }} из {{ questions.length }}</p>
    </div>
  </div>
  <EmptyState v-else title="Вопросов для этого этапа пока нет" />
</template>

<style scoped>
.option {
  display: flex;
  width: 100%;
  gap: 10px;
  padding: 6px 10px 6px 6px;
  border: 1px solid var(--color-rule-2);
  background: var(--color-white);
  text-align: left;
}
.option[data-state='open']:hover {
  border-color: var(--color-ink);
  background: var(--color-well);
}
.option:not([data-state='open']) {
  cursor: default;
}
.option[data-state='right'] {
  border-color: var(--color-good);
  background: var(--color-good-soft);
}
.option[data-state='wrong'] {
  border-color: var(--color-bad);
  background: var(--color-bad-soft);
}
.option[data-state='other'] {
  border-color: var(--color-rule);
  color: var(--color-ink-2);
}
.mark {
  width: 18px;
  flex: none;
  text-align: center;
  color: var(--color-ink-3);
}
[data-state='right'] .mark {
  color: var(--color-good);
  font-weight: 700;
}
[data-state='wrong'] .mark {
  color: var(--color-bad);
  font-weight: 700;
}
</style>
