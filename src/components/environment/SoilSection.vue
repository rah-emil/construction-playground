<script setup lang="ts">
/** Geological column drawn to scale, with the water table and its seasonal rise. */
import { computed } from 'vue'
import type { SiteConditions, SoilProfile } from '@/domain/environment'
import { formatNumber } from '@/services/format'

const props = defineProps<{ soil: SoilProfile; site: SiteConditions; frostDepth: number }>()

const DEPTH = 8
const SCALE = 21
const TOP = 14
const y = (depth: number) => TOP + Math.min(DEPTH, Math.max(0, depth)) * SCALE

const layers = computed(() => {
  let from = 0
  return props.soil.layers.flatMap((layer, index) => {
    if (from >= DEPTH) return []
    const last = index === props.soil.layers.length - 1
    const to = last ? DEPTH : Math.min(DEPTH, from + layer.thickness)
    const item = { ...layer, from, to, last, key: `${index}-${layer.soil}` }
    from = to
    return [item]
  })
})
const water = computed(() => props.site.groundwaterDepth)
const highWater = computed(() => Math.max(0, water.value - props.site.groundwaterRise))
</script>

<template>
  <svg
    :viewBox="`0 0 400 ${TOP + DEPTH * SCALE + 6}`"
    class="w-full border border-rule-2 bg-white"
    role="img"
    :aria-label="`Разрез грунта: ${layers.map((layer) => layer.name.ru).join(', ')}. Грунтовые воды на глубине ${formatNumber(water, 1)} м`"
  >
    <g v-for="layer in layers" :key="layer.key">
      <rect
        x="34"
        width="150"
        :y="y(layer.from)"
        :height="y(layer.to) - y(layer.from)"
        :fill="layer.color"
        stroke="#161d21"
        stroke-width="0.75"
      />
      <text
        x="194"
        :y="Math.min((y(layer.from) + y(layer.to)) / 2 + 4, y(DEPTH) - 2)"
        font-size="12.5"
        fill="#161d21"
      >
        {{ layer.name.ru }}
        <tspan v-if="!layer.last" fill="#5d6a70">{{ formatNumber(layer.thickness, 1) }} м</tspan>
      </text>
    </g>
    <g v-for="depth in DEPTH + 1" :key="depth" stroke="#5d6a70" stroke-width="0.75">
      <path :d="`M29 ${y(depth - 1)}h5`" />
      <text
        v-if="depth % 2 === 1"
        x="25"
        :y="y(depth - 1) + 4"
        font-size="11"
        text-anchor="end"
        fill="#5d6a70"
        stroke="none"
      >
        {{ depth - 1 }}
      </text>
    </g>
    <g v-if="water < DEPTH">
      <rect
        x="34"
        width="150"
        :y="y(highWater)"
        :height="y(water) - y(highWater)"
        fill="#1a5680"
        opacity="0.18"
      />
      <rect x="34" width="150" :y="y(water)" :height="y(DEPTH) - y(water)" fill="#1a5680" opacity="0.38" />
      <path :d="`M34 ${y(water)}h352`" stroke="#1a5680" stroke-width="1.5" />
      <path v-if="highWater < water" :d="`M34 ${y(highWater)}h352`" stroke="#1a5680" stroke-dasharray="5 4" />
      <text x="386" :y="y(water) - 4" text-anchor="end" font-size="11.5" fill="#1a5680">вода</text>
      <text
        v-if="y(water) - y(highWater) > 14"
        x="386"
        :y="y(highWater) - 4"
        text-anchor="end"
        font-size="11.5"
        fill="#1a5680"
      >
        сезонный подъём
      </text>
    </g>
    <path
      v-if="frostDepth > 0.05"
      :d="`M34 ${y(frostDepth)}h150`"
      stroke="#fff"
      stroke-width="2"
      stroke-dasharray="2 3"
    />
    <path d="M10 14h380" stroke="#161d21" stroke-width="1.5" />
  </svg>
</template>
