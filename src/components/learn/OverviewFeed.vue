<script setup lang="ts">
/** First page of a stage: why it is needed, the introduction and the order of its steps. */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import RuleCard from '@/components/environment/RuleCard.vue'
import { getStage } from '@/education'
import { plural, stageNumber } from '@/services/format'
import { OVERVIEW, SUMMARY } from '@/services/lessonText'
import { useLessonStore } from '@/stores/lesson'
import FeedSection from './FeedSection.vue'
import TheoryText from './TheoryText.vue'

const lesson = useLessonStore()
const stage = computed(() => lesson.stage!)
const theory = computed(() => lesson.theory.get(OVERVIEW))
const prerequisites = computed(() => stage.value.manifest.dependsOn.flatMap((id) => getStage(id) ?? []))
const steps = computed(() => lesson.steps.filter((step) => step.id && step.id !== SUMMARY))
/** A longer list of site questions starts closed, otherwise it hides the steps. */
const SHORT_LIST = 3
</script>

<template>
  <!-- Blocks, not a grid: a wide table scrolls in its own box and does not stretch the panel. -->
  <div>
    <section>
      <p>{{ stage.manifest.goal }}</p>
      <details class="mt-1.5 text-sm">
        <summary class="cursor-pointer text-blue">Чему научитесь и что нужно знать заранее</summary>
        <ul class="bullets mt-1">
          <li v-for="item in stage.manifest.outcomes" :key="item">{{ item }}</li>
        </ul>
        <p v-if="stage.manifest.placeInProcess" class="mt-2 text-ink-2">
          <b>Место в стройке.</b> {{ stage.manifest.placeInProcess }}
        </p>
        <p v-if="stage.manifest.prerequisites.length" class="mt-1 text-ink-2">
          <b>Пригодится знать.</b> {{ stage.manifest.prerequisites.join('; ') }}
        </p>
        <p v-if="prerequisites.length" class="mt-1 flex flex-wrap gap-x-3 text-ink-2">
          <b>Сначала:</b>
          <RouterLink v-for="item in prerequisites" :key="item.id" :to="`/learn/${item.id}`" class="link">
            {{ stageNumber(item.id) }} {{ item.title }}
          </RouterLink>
        </p>
      </details>
    </section>
    <FeedSection v-if="theory" title="Теория">
      <TheoryText :text="theory" />
    </FeedSection>
    <FeedSection v-if="lesson.rules.length" title="Условия участка" short="Участок">
      <details
        v-if="lesson.rules.length"
        :open="lesson.rules.length <= SHORT_LIST"
        class="border border-rule-2 bg-white"
        data-testid="stage-rules"
      >
        <summary class="cursor-pointer px-3 py-1.5 text-sm font-bold">
          Условия участка: {{ lesson.rules.length }}
          {{ plural(lesson.rules.length, 'вопрос', 'вопроса', 'вопросов') }} к этому этапу
        </summary>
        <div class="rows border-t border-rule">
          <RuleCard
            v-for="rule in lesson.rules"
            :key="rule.id"
            :rule="rule"
            hide-stages
            class="px-3 py-1.5"
          />
        </div>
      </details>
    </FeedSection>
    <FeedSection title="Порядок работ" short="Порядок">
      <ol class="rows text-sm">
        <li v-for="(step, index) in steps" :key="step.id!" class="flex gap-2 py-1">
          <span class="w-4 flex-none text-right text-ink-3">{{ index + 1 }}</span>
          <RouterLink :to="`/learn/${stage.manifest.id}/${step.id}`" class="link">{{
            step.title
          }}</RouterLink>
        </li>
      </ol>
    </FeedSection>
  </div>
</template>
