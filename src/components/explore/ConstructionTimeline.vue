<script setup lang="ts">
import { ChevronLeft, ChevronRight, Pause, Play } from '@lucide/vue'
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { usePlayback } from '@/composables/usePlayback'
import { useSceneRequest } from '@/composables/useSceneRequest'
import { OPERATIONS } from '@/construction/operations'
import { stageNumber } from '@/services/format'
import { LAST_POSITION, useExploreStore } from '@/stores/explore'
import { useProjectStore } from '@/stores/project'

const STEP_TIME = 1100

const explore = useExploreStore()
const project = useProjectStore()
const { playing } = storeToRefs(explore)

useSceneRequest(() => ({
  key: 'explore/house',
  view: { at: explore.point, camera: 'iso' },
  overlays: null,
  params: project.params,
  environment: project.environment,
}))
usePlayback(
  playing,
  () => {
    if (explore.position >= LAST_POSITION) return false
    explore.position++
    return true
  },
  STEP_TIME,
)
function togglePlay() {
  if (!playing.value && explore.position >= LAST_POSITION) explore.position = 0
  playing.value = !playing.value
}
function step(shift: number) {
  playing.value = false
  explore.position = Math.min(LAST_POSITION, Math.max(0, explore.position + shift))
}
/** Marks where the work passes to another stage. Marks that would overlap are left out. */
const LABEL_GAP = 2.8
const marks = computed(() => {
  let free = 0
  return OPERATIONS.flatMap((operation, index) => {
    if (OPERATIONS[index - 1]?.stageId === operation.stageId) return []
    const left = ((index + 1) / LAST_POSITION) * 100
    if (left < free) return []
    free = left + LABEL_GAP
    return [{ index, left, label: stageNumber(operation.stageId) }]
  })
})
</script>

<template>
  <div class="px-3 pt-2 pb-2">
    <div class="flex items-center gap-3">
      <div class="flex flex-none border border-rule-2 bg-white">
        <button
          type="button"
          class="icon-btn"
          aria-label="Предыдущая операция"
          title="Предыдущая операция"
          :disabled="explore.position === 0"
          @click="step(-1)"
        >
          <ChevronLeft :size="18" />
        </button>
        <button
          type="button"
          class="icon-btn"
          data-testid="timeline-play"
          :aria-label="playing ? 'Пауза' : 'Показать стройку'"
          :title="playing ? 'Пауза' : 'Показать стройку'"
          @click="togglePlay"
        >
          <Pause v-if="playing" :size="17" /><Play v-else :size="17" />
        </button>
        <button
          type="button"
          class="icon-btn"
          aria-label="Следующая операция"
          title="Следующая операция"
          :disabled="explore.position === LAST_POSITION"
          @click="step(1)"
        >
          <ChevronRight :size="18" />
        </button>
      </div>
      <p class="min-w-0 flex-1 truncate" aria-live="polite" data-testid="timeline-title">
        <b>{{ explore.title }}</b>
        <span v-if="explore.operation" class="ml-2 text-sm text-ink-3">
          {{ explore.position }} из {{ OPERATIONS.length }}</span
        >
      </p>
    </div>
    <div class="relative mt-1 pb-3.5">
      <input
        v-model.number="explore.position"
        type="range"
        class="slider"
        min="0"
        :max="LAST_POSITION"
        step="1"
        aria-label="Ход строительства"
        :aria-valuetext="explore.title"
        data-testid="timeline-slider"
        @input="playing = false"
      />
      <div class="pointer-events-none absolute inset-x-[5px] bottom-0 h-4 max-sm:hidden" aria-hidden="true">
        <span
          v-for="mark in marks"
          :key="mark.index"
          class="label absolute border-l border-rule-2 pl-0.5 text-[10.5px]! leading-[12px]!"
          :style="{ left: `${mark.left}%` }"
          >{{ mark.label }}</span
        >
      </div>
    </div>
  </div>
</template>
