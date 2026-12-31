<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { EQUIPMENT, getMaterial, getTool } from '@/catalog'
import { useLessonStore } from '@/stores/lesson'
import { useUiStore } from '@/stores/ui'
import EmptyState from '@/components/ui/EmptyState.vue'
import CaseCard from './CaseCard.vue'
import MistakeCard from './MistakeCard.vue'
import StepBudget from './StepBudget.vue'

const lesson = useLessonStore()
const ui = useUiStore()
const step = computed(() => lesson.substage)
const materials = computed(() => step.value?.materials.flatMap((id) => getMaterial(id) ?? []) ?? [])
const tools = computed(() => step.value?.tools.flatMap((id) => getTool(id) ?? []) ?? [])
const equipment = computed(
  () => step.value?.equipment.map((id) => EQUIPMENT.find((item) => item.id === id)?.name.ru ?? id) ?? [],
)
const cases = computed(
  () =>
    lesson.stage?.cases.filter((item) => item.steps.includes(`${lesson.stageId}/${step.value?.id}`)) ?? [],
)
</script>

<template>
  <div v-if="step" class="grid gap-3.5" data-testid="step-panel">
    <div>
      <h2 class="text-md font-bold">{{ lesson.stepIndex }}. {{ step.title }}</h2>
      <p class="mt-1">{{ step.purpose }}</p>
    </div>
    <p class="text-sm text-ink-2"><b class="text-ink">На сцене.</b> {{ step.visualChange }}</p>
    <section v-if="step.inputs.length">
      <h3 class="section-title">До начала должно быть готово</h3>
      <ul class="bullets">
        <li v-for="item in step.inputs" :key="item">{{ item }}</li>
      </ul>
    </section>
    <dl class="rows border-y border-rule text-sm">
      <div v-if="materials.length" class="grid grid-cols-[92px_1fr] gap-2 py-1.5">
        <dt class="text-ink-3">Материалы</dt>
        <dd class="flex flex-wrap gap-x-3">
          <RouterLink v-for="item in materials" :key="item.id" :to="`/materials/${item.id}`" class="link">{{
            item.name.ru
          }}</RouterLink>
        </dd>
      </div>
      <div v-if="tools.length" class="grid grid-cols-[92px_1fr] gap-2 py-1.5">
        <dt class="text-ink-3">Инструменты</dt>
        <dd class="flex flex-wrap gap-x-3">
          <RouterLink v-for="item in tools" :key="item.id" :to="`/tools/${item.id}`" class="link">{{
            item.name.ru
          }}</RouterLink>
        </dd>
      </div>
      <div v-if="equipment.length" class="grid grid-cols-[92px_1fr] gap-2 py-1.5">
        <dt class="text-ink-3">Техника</dt>
        <dd>{{ equipment.join(', ') }}</dd>
      </div>
      <div v-if="step.people.length" class="grid grid-cols-[92px_1fr] gap-2 py-1.5">
        <dt class="text-ink-3">Кто делает</dt>
        <dd>{{ step.people.join(', ') }}</dd>
      </div>
    </dl>
    <StepBudget :key="step.id" :step="`${lesson.stageId}/${step.id}`" />
    <section v-if="step.doneWhen.length">
      <h3 class="section-title">Готово, когда</h3>
      <ul class="bullets">
        <li v-for="item in step.doneWhen" :key="item">{{ item }}</li>
      </ul>
    </section>
    <section v-if="step.commonMistakes.length" data-testid="step-mistakes">
      <h3 class="section-title">Кто здесь ошибается</h3>
      <ul class="rows">
        <li v-for="(item, index) in step.commonMistakes" :key="item.mistake">
          <MistakeCard :mistake="item" :note="lesson.stage!.mistakes[step.id]?.[index]" />
        </li>
      </ul>
      <button type="button" class="link mt-1 text-sm" @click="ui.openTab('mistakes')">
        Все ошибки этапа по ролям
      </button>
    </section>
    <section v-if="cases.length">
      <h3 class="section-title">Реальные случаи</h3>
      <ul class="rows">
        <li v-for="item in cases" :key="item.id"><CaseCard :item="item" /></li>
      </ul>
    </section>
  </div>
  <EmptyState v-else title="Открыт обзор этапа">
    <p>Выберите шаг на линии под сценой или начните с первого.</p>
    <RouterLink
      v-if="lesson.steps[1]"
      :to="`/learn/${lesson.stageId}/${lesson.steps[1].id}`"
      class="btn btn-main mt-3"
      >{{ lesson.steps[1].title }}</RouterLink
    >
  </EmptyState>
</template>
