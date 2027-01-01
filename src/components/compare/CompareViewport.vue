<script setup lang="ts">
/** Second scene of Compare. It lives only while the page is open; the first half is the shared scene. */
import { computed, onBeforeUnmount, useTemplateRef, watch } from 'vue'
import ZoomControl from '@/components/scene/ZoomControl.vue'
import { linkCameras } from '@/composables/linkCameras'
import { sharedScene } from '@/composables/sharedScene'
import { useHouseScene } from '@/composables/useHouseScene'
import { useSceneRequest } from '@/composables/useSceneRequest'
import { planScene } from '@/services/scenePlan'
import { sunForHouse } from '@/services/sun'
import { useProjectStore } from '@/stores/project'
import { useSceneStore } from '@/stores/scene'

const project = useProjectStore()
const store = useSceneStore()
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const section = useTemplateRef<HTMLElement>('section')
const labels = useTemplateRef<HTMLElement>('labels')

const view = { at: 'complete', camera: 'iso' } as const
useSceneRequest(() => ({ key: 'compare/house', view, overlays: null, ...project.compareA }))
const plan = computed(() =>
  planScene({ key: 'compare/second', view, overlays: null, ...project.compareB }, store.user),
)
const { scene, error, retry } = useHouseScene(canvas, labels, {
  plan: () => plan.value,
  display: () => ({
    hiddenLayers: plan.value.hiddenLayers,
    ghostLayers: plan.value.ghostLayers,
    section: plan.value.section,
    explode: plan.value.explode,
    dimensions: plan.value.dimensions,
    grid: store.grid,
    labels: store.labels,
    opacity: store.opacity,
    xray: store.xray,
    sun:
      store.sun && sunForHouse(store.sun.month, store.sun.hour, plan.value.context.model.params.orientation),
  }),
  camera: () => store.camera,
  chrome: () => [...(section.value?.querySelectorAll<HTMLElement>(':scope > [data-chrome]') ?? [])],
  selected: () => store.selectedId,
  onSelect: (id) => store.pick(id),
})

let unlink = () => {}
watch(
  [sharedScene, scene],
  ([first, second]) => {
    unlink()
    unlink = first && second ? linkCameras(first, second) : () => {}
  },
  { immediate: true },
)
onBeforeUnmount(() => unlink())
</script>

<template>
  <section ref="section" class="relative overflow-hidden bg-sheet" aria-label="Модель варианта Б">
    <canvas
      ref="canvas"
      class="block size-full touch-none outline-none"
      data-testid="scene-canvas-b"
      tabindex="0"
      aria-label="Модель дома, вариант Б"
    />
    <div ref="labels" class="pointer-events-none absolute inset-0 overflow-hidden" />
    <p v-if="error" class="absolute inset-0 grid place-content-center gap-2 p-4 text-center">
      {{ error }} <button type="button" class="btn" @click="retry">Повторить</button>
    </p>
    <ZoomControl v-if="scene" @zoom="scene.zoom($event)" />
    <span data-chrome class="bubble pointer-events-none absolute top-2 left-2 size-8! text-base!">Б</span>
  </section>
</template>
