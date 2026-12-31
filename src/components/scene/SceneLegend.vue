<script setup lang="ts">
import { computed } from 'vue'
import { getMaterial } from '@/catalog'
import { drawnElements, lookOf } from '@/services/scenePlan'
import { useSceneStore } from '@/stores/scene'

const LIMIT = 6
const scene = useSceneStore()

/** Explains the highlighted elements; without them, what the shown operation has just added. Only visible ones. */
const entries = computed(() => {
  const { plan, request } = scene
  if (!plan || !request) return []
  const at = request.view.at
  const operation = typeof at === 'object' ? at.operation : null
  const wanted = new Set(plan.highlight)
  const subject = drawnElements(plan).filter((element) =>
    wanted.size > 0 ? wanted.has(element.id) : element.addedBy === operation,
  )
  const byLabel = new Map<string, string>()
  for (const element of subject) {
    const label = (element.materialId && getMaterial(element.materialId)?.name.ru) || element.name.ru
    if (!byLabel.has(label))
      byLabel.set(label, (element.look ?? lookOf(element.materialId, element.kind)).color)
  }
  return [...byLabel].slice(0, LIMIT).map(([label, color]) => ({ label, color }))
})
</script>

<template>
  <div data-chrome class="pointer-events-none absolute bottom-2 left-2 grid gap-1 text-xs max-desk:hidden">
    <ul
      v-if="entries.length"
      class="grid gap-0.5 border border-rule-2 bg-white/90 px-2 py-1.5"
      aria-label="Обозначения"
    >
      <li v-for="entry in entries" :key="entry.label" class="flex items-center gap-1.5">
        <span class="h-2.5 w-4 flex-none border border-ink-3" :style="{ background: entry.color }" />
        {{ entry.label }}
      </li>
    </ul>
    <p v-if="scene.grid" class="flex items-center gap-1.5 text-ink-2">
      <span class="h-1.5 w-5 border border-t-0 border-ink-2" /> клетка сетки 1 м
    </p>
  </div>
</template>
