<script setup lang="ts">
import { X } from '@lucide/vue'
import { computed } from 'vue'
import { formatNumber } from '@/services/format'
import { useSceneStore } from '@/stores/scene'

const scene = useSceneStore()
const section = computed(() => scene.plan!.section!)
const AXES = [
  { axis: 'z', label: 'Вдоль' },
  { axis: 'x', label: 'Поперёк' },
  { axis: 'y', label: 'План' },
] as const

const limits = computed(() => {
  const { length, width, storeyHeight } = scene.plan!.context.model.params
  return { x: [-7.5, length + 7.5], z: [-11, width + 9.4], y: [-4, storeyHeight + 1.5] }[
    section.value.axis
  ] as [number, number]
})
function setAxis(axis: 'x' | 'y' | 'z') {
  const { length, width } = scene.plan!.context.model.params
  scene.user.section = { axis, position: { x: length / 2, z: width / 2, y: 1.2 }[axis] }
}
function setPosition(event: Event) {
  const position = Number((event.target as HTMLInputElement).value)
  scene.user.section = { axis: section.value.axis, position }
}
</script>

<template>
  <div
    data-chrome
    class="absolute right-2 bottom-2 flex w-[min(330px,calc(100%-56px))] items-center gap-2 border border-rule-2 bg-white py-1 pr-1 pl-2"
    role="group"
    aria-label="Разрез"
  >
    <select
      class="bg-transparent text-sm font-bold"
      aria-label="Направление разреза"
      :value="section.axis"
      @change="setAxis(($event.target as HTMLSelectElement).value as 'x' | 'y' | 'z')"
    >
      <option v-for="item in AXES" :key="item.axis" :value="item.axis">{{ item.label }}</option>
    </select>
    <input
      type="range"
      class="slider min-w-0 flex-1"
      step="0.05"
      :min="limits[0]"
      :max="limits[1]"
      :value="section.position"
      aria-label="Положение разреза"
      data-testid="section-slider"
      @input="setPosition"
    />
    <output class="w-14 text-right text-sm">{{ formatNumber(section.position, 2) }} м</output>
    <button
      type="button"
      class="icon-btn size-6!"
      aria-label="Убрать разрез"
      title="Убрать разрез"
      @click="scene.user.section = null"
    >
      <X :size="15" />
    </button>
  </div>
</template>
