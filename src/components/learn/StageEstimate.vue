<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import EstimateLines from '@/components/catalog/EstimateLines.vue'
import EstimateTotals from '@/components/catalog/EstimateTotals.vue'
import { getEstimate } from '@/services/model'
import { useLessonStore } from '@/stores/lesson'
import { useProjectStore } from '@/stores/project'

const lesson = useLessonStore()
const project = useProjectStore()
const estimate = computed(() =>
  getEstimate(project.context.model, { type: 'stage', stageId: lesson.stage!.manifest.id }),
)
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
    <template v-if="estimate.lines.length">
      <EstimateTotals :estimate="estimate" />
      <EstimateLines :lines="estimate.lines" />
    </template>
    <p v-else class="text-ink-2">У этого этапа нет собственных строк в смете дома.</p>
    <section v-for="note in notes" :key="note.title">
      <h3 class="section-title">{{ note.title }}</h3>
      <ul class="bullets">
        <li v-for="item in note.items" :key="item">{{ item }}</li>
      </ul>
    </section>
    <RouterLink to="/budget" target="_blank" class="link text-sm">Смета всего дома</RouterLink>
  </div>
</template>
