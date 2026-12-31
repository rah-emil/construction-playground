<script setup lang="ts">
import { Eye, EyeOff, SquareDashed } from '@lucide/vue'
import { LAYERS } from '@/construction'
import type { LayerId } from '@/domain/building'
import { useSceneStore } from '@/stores/scene'

const scene = useSceneStore()

const STRUCTURE: LayerId[] = ['foundation', 'rebar', 'formwork', 'frame', 'slab']
const SYSTEMS: LayerId[] = ['plumbing', 'sewer', 'electrical', 'low-current', 'ventilation', 'hvac', 'solar']
const ENVELOPE: LayerId[] = ['walls', 'openings', 'roof', 'insulation', 'waterproofing', 'facade', 'slab']

function only(visible: LayerId[], ghost: LayerId[] = []) {
  scene.setLayers(
    Object.fromEntries(
      LAYERS.map(({ id }) => [id, visible.includes(id) ? 'show' : ghost.includes(id) ? 'ghost' : 'hide']),
    ),
  )
}
function toggle(layer: LayerId) {
  scene.setLayer(layer, scene.modeOfLayer(layer) === 'hide' ? 'show' : 'hide')
}
function toggleGhost(layer: LayerId) {
  scene.setLayer(layer, scene.modeOfLayer(layer) === 'ghost' ? 'show' : 'ghost')
}
</script>

<template>
  <div>
    <div class="mb-2 flex flex-wrap gap-1.5">
      <button type="button" class="btn" @click="scene.setLayers({})">Как в уроке</button>
      <button type="button" class="btn" @click="only(LAYERS.map((layer) => layer.id))">Все</button>
      <button type="button" class="btn" @click="only(STRUCTURE)">Каркас</button>
      <button type="button" class="btn" @click="only(ENVELOPE)">Оболочка</button>
      <button type="button" class="btn" @click="only(SYSTEMS, ['walls', 'slab', 'frame', 'partitions'])">
        Инженерия
      </button>
    </div>
    <ul class="grid gap-x-4 sm:grid-cols-2">
      <li v-for="layer in LAYERS" :key="layer.id" class="flex items-center gap-1 border-t border-rule">
        <button
          type="button"
          class="flex min-h-7 flex-1 items-center gap-2 text-left text-sm hover:text-accent"
          :class="{ 'text-ink-3': scene.modeOfLayer(layer.id) === 'hide' }"
          :data-testid="`layer-${layer.id}`"
          :aria-pressed="scene.modeOfLayer(layer.id) !== 'hide'"
          @click="toggle(layer.id)"
        >
          <component
            :is="scene.modeOfLayer(layer.id) === 'hide' ? EyeOff : Eye"
            :size="15"
            class="flex-none"
          />
          <span class="size-2.5 flex-none border border-ink-3" :style="{ background: layer.color }" />
          {{ layer.label }}
        </button>
        <button
          type="button"
          class="icon-btn size-6!"
          :aria-pressed="scene.modeOfLayer(layer.id) === 'ghost'"
          :aria-label="`${layer.label}: полупрозрачно`"
          title="Полупрозрачно"
          @click="toggleGhost(layer.id)"
        >
          <SquareDashed :size="14" />
        </button>
      </li>
    </ul>
  </div>
</template>
