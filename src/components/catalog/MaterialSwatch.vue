<script setup lang="ts">
/** Schematic picture of a material, drawn from the same MaterialLook as the 3D scene. */
import { computed, useId } from 'vue'
import type { MaterialLook } from '@/domain/catalog'

const props = defineProps<{ look: MaterialLook; label?: string }>()
const id = useId()

/** Lines must be seen on light and on dark materials. */
const line = computed(() => {
  const value = parseInt(props.look.color.slice(1), 16)
  const luminance = 0.3 * (value >> 16) + 0.59 * ((value >> 8) & 255) + 0.11 * (value & 255)
  return luminance > 110 ? '#161d21' : '#ffffff'
})
</script>

<template>
  <svg
    viewBox="0 0 120 80"
    preserveAspectRatio="xMidYMid slice"
    class="block border border-ink-3 bg-white"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : true"
  >
    <defs>
      <pattern
        :id="id"
        width="40"
        height="40"
        patternUnits="userSpaceOnUse"
        :stroke="line"
        fill="none"
        stroke-width="1"
        stroke-opacity="0.5"
      >
        <path
          v-if="look.pattern === 'brick'"
          d="M0 .5h40M0 10.5h40M0 20.5h40M0 30.5h40M10 0v10M30 10v10M10 20v10M30 30v10"
        />
        <path v-else-if="look.pattern === 'block'" d="M0 .5h40M0 20.5h40M.5 0v20M20.5 20v20" />
        <g v-else-if="look.pattern === 'concrete'">
          <path d="M6 8l6-3 2 6zM25 25l7-2-1 7zM8 30l4 3-6 3zM30 6l5 2-4 4z" />
          <g :fill="line" stroke="none" fill-opacity="0.45">
            <circle cx="18" cy="17" r="1" />
            <circle cx="22" cy="6" r="1" />
            <circle cx="4" cy="20" r="1" />
            <circle cx="36" cy="18" r="1" />
            <circle cx="20" cy="35" r="1" />
            <circle cx="35" cy="36" r="1" />
          </g>
        </g>
        <path
          v-else-if="look.pattern === 'wood'"
          d="M0 .5h40M0 13.5h40M0 26.5h40M2 7c10-4 20 4 36 0M4 20c12 3 20-3 34 0M2 33c14-3 24 4 36 0M20 0v13M32 27v13"
        />
        <path v-else-if="look.pattern === 'tile'" d="M.5 0v40M0 .5h40" stroke-width="2" />
        <g v-else-if="look.pattern === 'soil'">
          <path d="M4 10l8-6M8 14l8-6M24 30l8-6M28 34l8-6M26 10h5M6 28h5M14 36h4M34 16h4" />
        </g>
        <g v-else-if="look.pattern === 'gravel'">
          <path
            d="M3 9l5-6 8 2 1 7-7 4zM20 8l7-5 9 4-3 8-10 1zM4 26l8-6 7 5-3 9-10 1zM22 25l8-5 8 6-5 9-9-1z"
          />
        </g>
        <path
          v-else-if="look.pattern === 'grass'"
          d="M6 14l-2-8M6 14l2-9M26 12l-3-7M26 12l3-8M14 34l-2-8M14 34l3-9M34 34l-3-7M34 34l2-8"
        />
        <path
          v-else-if="look.pattern === 'insulation'"
          d="M0 40C10 40 0 0 10 0S10 40 20 40 20 0 30 0s0 40 10 40"
        />
        <path
          v-else-if="look.pattern === 'metal'"
          d="M-10 30L30-10M-10 40L40-10M0 50L50 0M10 50L50 10"
          stroke-opacity="0.3"
        />
        <path
          v-else-if="look.pattern === 'water'"
          d="M0 8q5-5 10 0t10 0 10 0 10 0M0 22q5-5 10 0t10 0 10 0 10 0M0 36q5-5 10 0t10 0 10 0 10 0"
        />
        <path v-else-if="look.pattern === 'glass'" d="M6 26L26 6M14 30L30 14" />
      </pattern>
    </defs>
    <rect width="120" height="80" :fill="look.color" :fill-opacity="look.opacity ?? 1" />
    <rect width="120" height="80" :fill="`url(#${id})`" />
  </svg>
</template>
