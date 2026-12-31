<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import RuleCard from '@/components/environment/RuleCard.vue'
import type { GlossaryTerm } from '@/domain/education'
import { GLOSSARY, getStage } from '@/education'
import { CLAIMS, plural, stageNumber } from '@/services/format'
import { theoryRenderer } from '@/services/theory'
import { useLessonStore } from '@/stores/lesson'
import { useUiStore } from '@/stores/ui'

const lesson = useLessonStore()
const ui = useUiStore()

const stage = computed(() => lesson.stage!)
const html = computed(() => theoryRenderer.render(stage.value.theory, stage.value.references))
const prerequisites = computed(() => stage.value.manifest.dependsOn.flatMap((id) => getStage(id) ?? []))

const term = ref<{ item: GlossaryTerm; top: number } | null>(null)
let termLink: HTMLElement | null = null

/** Links and badges live inside v-html, so one listener serves all of them. */
function onClick(event: MouseEvent) {
  if (event.metaKey || event.ctrlKey) return
  const target = event.target as HTMLElement
  const reference = target.closest<HTMLElement>('[data-ref]')
  if (reference) return ui.openReference(reference.dataset.ref!)
  const link = target.closest<HTMLElement>('[data-term]')
  const item = link && GLOSSARY.find(({ id }) => id === decodeURIComponent(link.dataset.term!))
  if (!link || !item) return
  event.preventDefault()
  termLink = link
  term.value = term.value?.item === item ? null : { item, top: link.offsetTop + link.offsetHeight + 4 }
}
function closeTerm() {
  term.value = null
  termLink?.focus()
}
/** A longer list of site questions starts closed, otherwise it hides the theory. */
const SHORT_LIST = 3
</script>

<template>
  <!-- One column of minmax(0, 1fr): a wide table scrolls in its own box and does not stretch the panel. -->
  <div class="grid grid-cols-1 gap-4">
    <section v-if="stage.manifest.goal || stage.manifest.outcomes.length">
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
        <RuleCard v-for="rule in lesson.rules" :key="rule.id" :rule="rule" hide-stages class="px-3 py-1.5" />
      </div>
    </details>

    <div class="relative" @click="onClick" @keydown.esc="closeTerm">
      <!-- eslint-disable-next-line vue/no-v-html -- raw HTML is disabled in the renderer, see services/markdown.ts -->
      <article class="prose" data-testid="theory" v-html="html" />
      <div
        v-if="term"
        role="status"
        class="absolute inset-x-0 z-10 border border-ink-2 bg-white p-3 shadow-[0_6px_18px_rgb(22_29_33/0.16)]"
        :style="{ top: `${term.top}px` }"
      >
        <p>
          <b>{{ term.item.ru }}</b> <span class="text-ink-3">{{ term.item.en }}</span>
        </p>
        <p class="mt-1 text-sm">{{ term.item.definition }}</p>
        <p class="mt-2 flex gap-4 text-sm">
          <RouterLink :to="`/glossary/${term.item.id}`" class="link">В словарь</RouterLink>
          <button type="button" class="link" @click="closeTerm">Закрыть</button>
        </p>
      </div>
    </div>

    <section v-if="stage.module.keyClaims.length">
      <h2 class="section-title">Главное</h2>
      <ul class="rows mt-1">
        <li v-for="claim in stage.module.keyClaims" :key="claim.text" class="py-1.5 text-sm">
          <span class="claim" :data-kind="claim.kind" :title="CLAIMS[claim.kind].hint">{{
            CLAIMS[claim.kind].label
          }}</span>
          {{ claim.text }}
          <template v-for="id in claim.referenceIds" :key="id">
            <button
              v-if="stage.references.some((reference) => reference.id === id)"
              type="button"
              class="ref-badge"
              :data-ref="id"
              :title="stage.references.find((reference) => reference.id === id)?.title"
              @click="ui.openReference(id)"
            >
              {{ stage.references.findIndex((reference) => reference.id === id) + 1 }}
            </button>
          </template>
        </li>
      </ul>
    </section>
  </div>
</template>
