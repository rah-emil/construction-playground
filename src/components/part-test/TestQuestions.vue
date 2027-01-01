<script setup lang="ts">
/** All questions of an attempt on one page. Nothing says right or wrong until the answers are checked. */
import { computed, ref, useTemplateRef } from 'vue'
import type { AskedQuestion } from '@/services/partTest'

const props = defineProps<{ asked: AskedQuestion[] }>()
const emit = defineEmits<{ answer: [key: string, option: number]; finish: [] }>()

const list = useTemplateRef('list')
const answered = computed(() => props.asked.filter(({ answer }) => answer !== null).length)
/** Numbers of the questions without an answer, shown after an early check. */
const missing = computed(() =>
  props.asked.flatMap(({ answer }, index) => (answer === null ? [index + 1] : [])),
)
const reminded = ref(false)

function check() {
  const [first] = missing.value
  if (first === undefined) return emit('finish')
  reminded.value = true
  const question = list.value?.children[first - 1] as HTMLElement | undefined
  // Not scrollIntoView(): it would move the whole window too.
  question?.offsetParent?.scrollTo({ top: question.offsetTop - 12 })
  question?.querySelector('input')?.focus({ preventScroll: true })
}
</script>

<template>
  <form data-testid="test-questions" @submit.prevent="check">
    <h2 class="section-title" tabindex="-1">Выберите один ответ на каждый вопрос</h2>
    <p class="mt-1 text-sm text-ink-2">Ответ можно менять до проверки. Ответы сохраняются сами.</p>
    <div ref="list" class="mt-4 grid gap-6">
      <fieldset v-for="({ question, order, answer }, q) in asked" :key="question.key">
        <legend class="text-md font-bold">{{ q + 1 }}. {{ question.question }}</legend>
        <div class="mt-2 grid gap-1.5">
          <label v-for="option in order" :key="option" class="option" :data-testid="`test-option-${q}`">
            <input
              type="radio"
              class="mt-[3px] size-3.5 flex-none accent-accent"
              :name="question.key"
              :value="option"
              :checked="answer === option"
              @change="emit('answer', question.key, option)"
            />
            {{ question.options[option] }}
          </label>
        </div>
      </fieldset>
    </div>
    <div
      class="sticky bottom-0 -mx-4 mt-6 flex items-center gap-3 border-t-2 border-ink bg-panel px-4 py-2.5"
    >
      <p class="min-w-0 flex-1 text-sm" role="status" data-testid="test-answered">
        Отвечено {{ answered }} из {{ asked.length
        }}<template v-if="reminded && missing.length">. Без ответа: {{ missing.join(', ') }}</template>
      </p>
      <button type="submit" class="btn" :class="{ 'btn-main': !missing.length }" data-testid="test-check">
        Проверить
      </button>
    </div>
  </form>
</template>

<style scoped>
.option {
  display: flex;
  gap: 10px;
  padding: 7px 10px 7px 9px;
  border: 1px solid var(--color-rule-2);
  background: var(--color-white);
  cursor: pointer;
}
.option:hover {
  border-color: var(--color-ink);
  background: var(--color-well);
}
.option:has(:checked) {
  border-color: var(--color-ink);
  background: var(--color-accent-soft);
}
.option:has(:focus-visible) {
  outline: 2px solid var(--color-blue);
  outline-offset: 1px;
}
.option input:focus-visible {
  outline: none;
}
</style>
