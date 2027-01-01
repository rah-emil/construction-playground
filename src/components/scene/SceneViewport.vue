<script setup lang="ts">
/** The one persistent 3D scene shared by lessons, the finished house, experiments and the first half of Compare. */
import { computed, onMounted, useTemplateRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { sharedScene } from '@/composables/sharedScene'
import { useHouseScene } from '@/composables/useHouseScene'
import { sunForHouse } from '@/services/sun'
import { useLessonStore } from '@/stores/lesson'
import { useProjectStore } from '@/stores/project'
import { useSceneStore } from '@/stores/scene'
import { useUiStore } from '@/stores/ui'
import SceneLegend from './SceneLegend.vue'
import SceneToolbar from './SceneToolbar.vue'
import SectionControl from './SectionControl.vue'
import ZoomControl from './ZoomControl.vue'

const route = useRoute()
const store = useSceneStore()
const project = useProjectStore()
const ui = useUiStore()
const lesson = useLessonStore()
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const section = useTemplateRef<HTMLElement>('section')
const labels = useTemplateRef<HTMLElement>('labels')

/** Of the house on the screen: a step or an experiment may turn it. */
const orientation = computed(() => store.plan?.context.model.params.orientation ?? project.params.orientation)
const compare = computed(() => route.meta.workspace === 'compare')

const { scene, error, retry } = useHouseScene(canvas, labels, {
  plan: () => store.plan,
  display: () => ({
    hiddenLayers: store.plan?.hiddenLayers ?? [],
    ghostLayers: store.plan?.ghostLayers ?? [],
    highlight: store.plan?.highlight ?? [],
    section: store.plan?.section ?? null,
    explode: store.plan?.explode ?? 0,
    dimensions: store.plan?.dimensions ?? false,
    grid: store.grid,
    labels: store.labels,
    opacity: store.opacity,
    xray: store.xray,
    sun: store.sun && sunForHouse(store.sun.month, store.sun.hour, orientation.value),
  }),
  camera: () => store.camera,
  selected: () => store.selectedId,
  tool: () => store.tool,
  chrome: () => [...(section.value?.querySelectorAll<HTMLElement>(':scope > [data-chrome]') ?? [])],
  onSelect: (id) => store.pick(id),
  onMeasure: (measurement) => (store.measurement = measurement),
})

watch(scene, (current) => (sharedScene.value = current))

// A section switched on by the user must be seen from its open side. After the display has got the plane.
watch(
  () => store.user.section?.axis,
  (axis) => axis && scene.value?.faceSection(),
  { flush: 'post' },
)

// A picked element opens its card, unless the click is an answer to a task.
watch(
  () => store.lastPick,
  ({ id }) => {
    if (route.name !== 'learn' || lesson.taskView) return
    if (id) ui.openElement()
    else ui.elementOpen = false
  },
)

onMounted(() => {
  window.__cp = {
    get ready() {
      return scene.value !== null && store.plan !== null
    },
    stats: () => scene.value?.getStats() ?? null,
    cameraDistance: () => scene.value?.cameraDistance ?? null,
    pickElement: (id) => store.pick(id),
  }
})
</script>

<template>
  <section ref="section" class="relative overflow-hidden bg-sheet" aria-label="Трёхмерная модель">
    <canvas
      ref="canvas"
      class="block size-full touch-none outline-none"
      data-testid="scene-canvas"
      tabindex="0"
      aria-label="Модель дома. Перетаскивание вращает, колесо или щипок приближает, щелчок выбирает элемент"
    />
    <div ref="labels" class="pointer-events-none absolute inset-0 overflow-hidden" />
    <template v-if="!error">
      <p v-if="!scene" class="absolute inset-0 grid place-items-center text-ink-2" role="status">
        Загружается 3D-модель…
      </p>
      <template v-else>
        <SceneToolbar v-if="!compare" />
        <ZoomControl :disabled="store.tool === 'walk'" @zoom="scene.zoom($event)" />
        <SectionControl v-if="!compare && store.plan?.section" />
        <SceneLegend v-if="!compare" />
        <span
          v-if="compare"
          data-chrome
          class="bubble pointer-events-none absolute top-2 left-2 size-8! text-base!"
          >А</span
        >
      </template>
    </template>
    <div v-else class="absolute inset-0 grid place-content-center justify-items-center gap-3 p-6 text-center">
      <p>{{ error }}</p>
      <button type="button" class="btn" @click="retry">Повторить</button>
    </div>
  </section>
</template>
