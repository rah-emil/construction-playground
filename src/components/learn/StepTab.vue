<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { EQUIPMENT, getMaterial, getTool } from '@/catalog'
import { useLessonStore } from '@/stores/lesson'
import EmptyState from '@/components/ui/EmptyState.vue'

const lesson = useLessonStore()
const step = computed(() => lesson.substage)
const materials = computed(() => step.value?.materials.flatMap((id) => getMaterial(id) ?? []) ?? [])
const tools = computed(() => step.value?.tools.flatMap((id) => getTool(id) ?? []) ?? [])
const equipment = computed(
  () => step.value?.equipment.map((id) => EQUIPMENT.find((item) => item.id === id)?.name.ru ?? id) ?? [],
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
    <section v-if="step.doneWhen.length">
      <h3 class="section-title">Готово, когда</h3>
      <ul class="bullets">
        <li v-for="item in step.doneWhen" :key="item">{{ item }}</li>
      </ul>
    </section>
    <section v-if="step.commonMistakes.length">
      <h3 class="section-title">Частые ошибки</h3>
      <ul class="rows">
        <li v-for="item in step.commonMistakes" :key="item.mistake" class="py-1.5 text-sm">
          <b>{{ item.mistake }}</b>
          <p class="text-ink-2">{{ item.consequence }}</p>
        </li>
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
