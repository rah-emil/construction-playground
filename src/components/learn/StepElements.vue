<script setup lang="ts">
/** What the step adds to the house; a click shows the element on the model with its size and cost. */
import { computed } from 'vue'
import type { Substage } from '@/domain/education'
import { useLessonStore } from '@/stores/lesson'
import { useSceneStore } from '@/stores/scene'
import { stageOperation } from '@/services/stepOperation'

const props = defineProps<{ step: Substage }>()
const SHOWN = 8

const lesson = useLessonStore()
const scene = useSceneStore()
/** Equal elements stand in the list once: the first of them is selected. */
const elements = computed(() => {
  const operation = stageOperation(props.step, lesson.stageId)
  const { layers } = props.step.view
  const names = new Map<string, { id: string; count: number }>()
  for (const element of scene.plan?.context.model.elements ?? []) {
    if (element.addedBy !== operation || (layers && !layers.includes(element.layer))) continue
    const same = names.get(element.name.ru)
    if (same) same.count++
    else names.set(element.name.ru, { id: element.id, count: 1 })
  }
  return [...names].map(([name, item]) => ({ name, ...item }))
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
</template>
