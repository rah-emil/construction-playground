<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import EmptyState from '@/components/ui/EmptyState.vue'
import type { BlockId, StageManifest } from '@/domain/education'
import { formatMoment, plural, stageNumber } from '@/services/format'
import { isTestPassed, passMark, TEST_SIZE } from '@/services/partTest'
import { useLearningStore } from '@/stores/learning'

const LATEST = 5

const props = defineProps<{
  block: BlockId
  stages: StageManifest[]
  /** Questions in the bank. */
  available: number
  /** Answers of the unfinished attempt; null = there is none. */
  answered: number | null
}>()
defineEmits<{ start: []; resume: []; review: [] }>()

const learning = useLearningStore()
const test = computed(() => learning.testOf(props.block))
const size = computed(() => Math.min(TEST_SIZE, props.available))
const unread = computed(() =>
  props.stages.filter((stage) => !['done', 'skipped'].includes(learning.stateOf(stage.id))),
)
const latest = computed(() => test.value.history.slice(-LATEST).reverse())
</script>

<template>
  <div data-testid="test-start">
    <h2 class="section-title" tabindex="-1">Что проверяет тест</h2>
    <ul class="mt-2 grid gap-1">
      <li v-for="stage in stages" :key="stage.id">
        <RouterLink :to="`/learn/${stage.id}`" class="flex items-center gap-2 hover:text-accent">
          <span class="bubble" :data-state="learning.stateOf(stage.id)">{{ stageNumber(stage.id) }}</span>
          <span class="min-w-0 flex-1">{{ stage.title }}</span>
        </RouterLink>
      </li>
    </ul>

    <EmptyState v-if="!size" title="Вопросов для этой части пока нет" class="mt-4" />
    <template v-else>
      <p class="mt-4 text-md">
        {{ size }} {{ plural(size, 'вопрос', 'вопроса', 'вопросов') }}, для зачёта нужно не меньше
        {{ passMark(size) }} верных ответов. Вопросы каждый раз другие: сначала новые, потом те, в которых вы
        ошиблись.
      </p>
      <p v-if="unread.length" class="mt-2 text-sm text-ink-2" data-testid="test-unread">
        {{ unread.length === 1 ? 'Ещё не пройден этап' : 'Ещё не пройдены этапы' }}
        {{ unread.map((stage) => stageNumber(stage.id)).join(', ') }}: вопросы будут и по
        {{ unread.length === 1 ? 'нему' : 'ним' }}.
      </p>
      <div class="mt-4 flex flex-wrap items-center gap-3">
        <template v-if="answered !== null">
          <button type="button" class="btn btn-main" data-testid="test-resume" @click="$emit('resume')">
            Продолжить
          </button>
          <span class="text-sm text-ink-2">Тест начат, ответов: {{ answered }}</span>
        </template>
        <button v-else type="button" class="btn btn-main" data-testid="test-begin" @click="$emit('start')">
          Начать тест
        </button>
      </div>
    </template>

    <section v-if="test.taken" class="mt-6" data-testid="test-history">
      <h3 class="section-title">Ваши результаты</h3>
      <p class="mt-1">
        {{
          test.passed
            ? `Тест пройден ${test.passed} ${plural(test.passed, 'раз', 'раза', 'раз')}.`
            : 'Тест пока не пройден.'
        }}
        Попыток: {{ test.taken }}.
        <template v-if="test.best"
          >Лучший результат: {{ test.best.right }} из {{ test.best.total }}.</template
        >
      </p>
      <table v-if="latest.length" class="data-table mt-2">
        <thead>
          <tr>
            <th scope="col">Последние попытки</th>
            <th scope="col" class="num">Верно</th>
            <th scope="col">Итог</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="result in latest" :key="result.id">
            <td>{{ formatMoment(result.at) }}</td>
            <td class="num">{{ result.right }} из {{ result.total }}</td>
            <td :class="isTestPassed(result) ? 'text-good' : 'text-ink-2'">
              {{ isTestPassed(result) ? 'зачёт' : 'не зачёт' }}
            </td>
          </tr>
        </tbody>
      </table>
      <button
        v-if="test.attempt?.result"
        type="button"
        class="link mt-3"
        data-testid="test-review"
        @click="$emit('review')"
      >
        Разбор последней попытки
      </button>
    </section>
  </div>
</template>
