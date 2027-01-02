<script setup lang="ts">
/** What the step adds to the house, and its demonstration bodies; a click shows the element on the model with its size and cost. */
import { computed } from 'vue'
import { demoParts, drawnElements } from '@/services/scenePlan'
import type { Substage } from '@/domain/education'
import { useSceneStore } from '@/stores/scene'

const props = defineProps<{ step: Substage }>()
const SHOWN = 8

const scene = useSceneStore()
/** Equal elements stand in the list once: the first of them is selected. */
const elements = computed(() => {
  const { operations } = props.step
  if (!operations || !scene.plan) return []
  const names = new Map<string, { id: string; count: number }>()
  // Only what is in the picture now: a click must show something.
  for (const element of drawnElements(scene.plan)) {
    if (!operations.includes(element.addedBy)) continue
    const same = names.get(element.name.ru)
    if (same) same.count++
    else names.set(element.name.ru, { id: element.id, count: 1 })
  }
  return [...names].map(([name, item]) => ({ name, ...item }))
})
const samples = computed(() => {
  const parts = scene.plan ? demoParts(scene.plan) : []
  return parts.filter((part, i) => parts.findIndex(({ name }) => name.ru === part.name.ru) === i)
})
</script>

<template>
  <section v-if="elements.length" data-testid="step-elements">
    <h3 class="section-title">Что появляется на модели</h3>
    <p class="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-sm">
      <button
        v-for="item in elements.slice(0, SHOWN)"
        :key="item.id"
        type="button"
        class="link"
        @click="scene.pick(item.id)"
      >
        {{ item.name }}<template v-if="item.count > 1"> × {{ item.count }}</template>
      </button>
      <span v-if="elements.length > SHOWN" class="text-ink-2">и ещё {{ elements.length - SHOWN }}</span>
    </p>
  </section>
  <section v-if="samples.length" data-testid="step-samples">
    <h3 class="section-title">Из чего собраны образцы</h3>
    <p class="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-sm">
      <button v-for="item in samples" :key="item.id" type="button" class="link" @click="scene.pick(item.id)">
        {{ item.name.ru }}
      </button>
    </p>
  </section>
</template>
