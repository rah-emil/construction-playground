<script setup lang="ts">
/** Two aligned small charts instead of one with two axes: temperature above, rain below. */
import { computed } from 'vue'
import type { ClimateProfile } from '@/domain/environment'
import { formatNumber } from '@/services/format'

const props = defineProps<{ climate: ClimateProfile }>()
const MONTHS = ['Я', 'Ф', 'М', 'А', 'М', 'И', 'И', 'А', 'С', 'О', 'Н', 'Д']
const NAMES = 'январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь'.split(' ')
const STEP = 31
const x = (index: number) => 26 + index * STEP
const T_TOP = 16
const T_HEIGHT = 46
const R_BASE = 118
const R_HEIGHT = 34

const temperature = computed(() => {
  const values = props.climate.monthlyTemperature
  const min = Math.min(0, ...values)
  const max = Math.max(...values)
  const y = (value: number) => T_TOP + T_HEIGHT - ((value - min) / (max - min)) * T_HEIGHT
  return {
    path: values.map((value, index) => `${index ? 'L' : 'M'}${x(index)} ${y(value)}`).join(''),
    zero: y(0),
    points: values.map((value, index) => ({ index, value, y: y(value) })),
    warmest: values.indexOf(max),
    coldest: values.indexOf(Math.min(...values)),
  }
})
const rain = computed(() => {
  const values = props.climate.monthlyPrecipitation
  const max = Math.max(1, ...values)
  return values.map((value, index) => ({
    index,
    value,
    height: (value / max) * R_HEIGHT,
    max: value === max,
  }))
})
const total = computed(() => props.climate.monthlyPrecipitation.reduce((sum, value) => sum + value, 0))
</script>

<template>
  <svg
    viewBox="0 0 400 134"
    class="w-full border border-rule bg-white"
    role="img"
    :aria-label="`Средняя температура и осадки по месяцам, за год ${formatNumber(total, 0)} мм`"
  >
    <text x="6" y="11" font-size="11" fill="#5d6a70">температура, °C</text>
    <path :d="`M10 ${temperature.zero}h380`" stroke="#cfd5d4" />
    <path :d="temperature.path" fill="none" stroke="#b83a08" stroke-width="2" />
    <g v-for="point in temperature.points" :key="point.index">
      <circle :cx="x(point.index)" :cy="point.y" r="2.5" fill="#b83a08" />
      <text
        v-if="[temperature.warmest, temperature.coldest].includes(point.index)"
        :x="x(point.index)"
        :y="point.y - 6"
        font-size="11"
        text-anchor="middle"
        fill="#161d21"
      >
        {{ formatNumber(point.value, 0) }}
      </text>
    </g>
    <text x="6" y="78" font-size="11" fill="#5d6a70">осадки, мм</text>
    <g v-for="bar in rain" :key="bar.index">
      <rect :x="x(bar.index) - 8" :y="R_BASE - bar.height" width="16" :height="bar.height" fill="#1a5680" />
      <text v-if="bar.max" :x="x(bar.index)" :y="R_BASE - bar.height - 4" font-size="11" text-anchor="middle">
        {{ formatNumber(bar.value, 0) }}
      </text>
      <text :x="x(bar.index)" y="130" font-size="11" text-anchor="middle" fill="#5d6a70">
        {{ MONTHS[bar.index] }}
      </text>
      <rect :x="x(bar.index) - STEP / 2" y="12" :width="STEP" height="120" fill="transparent">
        <title>
          {{ NAMES[bar.index] }}: {{ formatNumber(climate.monthlyTemperature[bar.index]!, 1) }} °C,
          {{ formatNumber(bar.value, 0) }} мм
        </title>
      </rect>
    </g>
  </svg>
</template>
