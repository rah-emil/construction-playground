<script setup lang="ts">
import { computed } from 'vue'
import RangeField from '@/components/ui/RangeField.vue'
import SwitchField from '@/components/ui/SwitchField.vue'
import { sunPosition } from '@/services/sun'
import { formatNumber } from '@/services/format'
import { useSceneStore } from '@/stores/scene'

const scene = useSceneStore()
const opacity = computed({
  get: () => Math.round(scene.opacity * 100),
  set: (value) => (scene.opacity = value / 100),
})
const explode = computed({
  get: () => Math.round((scene.plan?.explode ?? 0) * 100),
  set: (value) => (scene.user.explode = value / 100),
})
const dimensions = computed({
  get: () => scene.plan?.dimensions ?? false,
  set: (value) => (scene.user.dimensions = value),
})
const sunOn = computed({
  get: () => scene.sun !== null,
  set: (on) => (scene.sun = on ? { month: 6, hour: 12 } : null),
})
const altitude = computed(() => (scene.sun ? sunPosition(scene.sun.month, scene.sun.hour).altitude : 0))
const SEASONS = [
  { month: 3, label: 'Равноденствие' },
  { month: 6, label: 'Лето' },
  { month: 12, label: 'Зима' },
]
</script>

<template>
  <div class="grid gap-2">
    <SwitchField v-model="scene.grid" label="Координатная сетка" />
    <SwitchField v-model="scene.labels" label="Подписи" />
    <SwitchField v-model="dimensions" label="Размеры дома" />
    <SwitchField v-model="scene.xray" label="Коммуникации сквозь стены" />
    <RangeField v-model="opacity" label="Непрозрачность" unit="%" :min="15" :max="100" :step="5" />
    <RangeField v-model="explode" label="Разнесённый вид" unit="%" :min="0" :max="100" :step="5" />
    <div class="border-t border-rule pt-2">
      <SwitchField v-model="sunOn" label="Положение солнца" />
      <template v-if="scene.sun">
        <div class="mt-1 flex gap-1">
          <button
            v-for="season in SEASONS"
            :key="season.month"
            type="button"
            class="btn flex-1 px-1!"
            :class="{ 'border-ink! bg-ink! text-white!': scene.sun.month === season.month }"
            :aria-pressed="scene.sun.month === season.month"
            @click="scene.sun.month = season.month"
          >
            {{ season.label }}
          </button>
        </div>
        <RangeField
          v-model="scene.sun.hour"
          class="mt-2"
          label="Час"
          unit="ч"
          :min="5"
          :max="19"
          :step="0.5"
        />
        <p class="text-xs text-ink-3">
          {{
            altitude > 0
              ? `Высота над горизонтом ${formatNumber(altitude, 0)}°. Широта Лимассола, солнечное время.`
              : 'Солнце за горизонтом.'
          }}
        </p>
      </template>
    </div>
    <button type="button" class="btn" @click="scene.resetDisplay()">Вернуть вид урока</button>
  </div>
</template>
