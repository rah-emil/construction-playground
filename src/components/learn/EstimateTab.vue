<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import EstimateLines from '@/components/catalog/EstimateLines.vue'
import EstimateTotals from '@/components/catalog/EstimateTotals.vue'
import type { OperationId } from '@/construction/operations'
import { getEstimate } from '@/services/model'
import { useLessonStore } from '@/stores/lesson'
import { useProjectStore } from '@/stores/project'

const lesson = useLessonStore()
const project = useProjectStore()
const scope = ref<'stage' | 'step'>('stage')

/** A step has its own cost when it shows the house right after an operation of this stage. */
const operationId = computed<OperationId | null>(() => {
  const at = lesson.substage?.view.at
  return typeof at === 'object' ? at.operation : null
})
const estimate = computed(() => {
  const { model } = project.context
  return scope.value === 'step' && operationId.value
    ? getEstimate(model, { type: 'operation', operationId: operationId.value })
    : getEstimate(model, { type: 'stage', stageId: lesson.stageId! })
})
const notes = computed(() => {
  const economics = lesson.stage?.module.economics
  if (!economics) return []
  return [
    { title: 'Что влияет на цену', items: economics.drivers },
    { title: 'Чем можно заменить', items: economics.alternatives },
    { title: 'О чём забывают', items: economics.extraCosts },
  ].filter((note) => note.items.length)
})
</script>

<template>
  <div class="grid gap-4">
    <div v-if="operationId" class="flex gap-1">
      <button
        type="button"
        class="btn"
        :aria-pressed="scope === 'stage'"
        :class="{ 'bg-ink! text-white!': scope === 'stage' }"
        @click="scope = 'stage'"
      >
        Весь этап
      </button>
      <button
        type="button"
        class="btn"
        :aria-pressed="scope === 'step'"
        :class="{ 'bg-ink! text-white!': scope === 'step' }"
        @click="scope = 'step'"
      >
        Этот шаг
      </button>
    </div>
    <template v-if="estimate.lines.length">
      <EstimateTotals :estimate="estimate" />
      <EstimateLines :lines="estimate.lines" />
    </template>
    <p v-else class="text-ink-2">
      {{ scope === 'step' ? 'У этого шага' : 'У этого этапа' }} нет собственных строк в смете дома.
    </p>
    <section v-for="note in notes" :key="note.title">
      <h2 class="section-title">{{ note.title }}</h2>
      <ul class="bullets">
        <li v-for="item in note.items" :key="item">{{ item }}</li>
      </ul>
    </section>
    <RouterLink to="/budget" class="link text-sm">Смета всего дома</RouterLink>
  </div>
</template>
