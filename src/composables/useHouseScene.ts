/** Binds one HouseScene to a canvas and keeps it equal to plain reactive data. Babylon objects stay outside Vue. */
import { onBeforeUnmount, onMounted, ref, shallowRef, watch, type ShallowRef } from 'vue'
import type { StageView } from '@/domain/education'
import type { Vec3 } from '@/domain/geometry'
import type { DisplayOptions, HouseScene } from '@/engine'
import { lookOf, type ScenePlan } from '@/services/scenePlan'

interface Source {
  plan: () => ScenePlan | null
  display: () => Partial<DisplayOptions>
  camera: () => { preset: NonNullable<StageView['camera']>; at: number }
  selected: () => string | null
  tool?: () => 'orbit' | 'walk' | 'measure'
  /** Toolbars drawn over the canvas: labels keep clear of them. */
  chrome?: () => HTMLElement[]
  onSelect?: (id: string | null) => void
  onMeasure?: (measurement: { from: Vec3; to: Vec3; distance: number } | null) => void
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function useHouseScene(
  canvas: Readonly<ShallowRef<HTMLCanvasElement | null>>,
  labels: Readonly<ShallowRef<HTMLElement | null>>,
  source: Source,
) {
  const scene = shallowRef<HouseScene | null>(null)
  const error = ref<string | null>(null)
  const cleanup: (() => void)[] = []
  let alive = true

  async function start() {
    error.value = null
    try {
      const { HouseScene } = await import('@/engine')
      const created = await HouseScene.create(canvas.value!, labels.value!)
      // The component may be gone before Babylon has loaded.
      if (!alive) return created.dispose()
      scene.value = created
      bind(created)
    } catch (reason) {
      console.error(reason)
      error.value = 'Не удалось запустить 3D. Проверьте, что в браузере включён WebGL.'
    }
  }

  function bind(target: HouseScene) {
    let first = true
    cleanup.push(
      watch(
        source.plan,
        (plan, before) => {
          if (!plan) return
          if (!first && before && plan.elements === before.elements && plan.overlays === before.overlays)
            return
          const { elements, overlays } = plan
          target.setContent({ elements, overlays, looks: lookOf }, { animate: !first && !reducedMotion() })
        },
        { immediate: true },
      ),
      watch(source.display, (options) => target.setDisplay(options), { immediate: true }),
      watch(
        source.camera,
        ({ preset }) => {
          target.setCamera(preset, { animate: !first && !reducedMotion() })
          first = false
        },
        { immediate: true },
      ),
      watch(source.selected, (id) => target.select(id), { immediate: true }),
    )
    if (source.tool) cleanup.push(watch(source.tool, (tool) => target.setMode(tool), { immediate: true }))
    if (source.onSelect) cleanup.push(target.onSelect(source.onSelect))
    if (source.onMeasure) cleanup.push(target.onMeasure(source.onMeasure))
    const observer = new ResizeObserver(() => {
      target.resize()
      measureChrome()
    })
    const watched = new Set<HTMLElement>()
    const measureChrome = () => {
      if (!source.chrome || !canvas.value) return
      const origin = canvas.value.getBoundingClientRect()
      const parts = source.chrome()
      for (const part of parts) if (!watched.has(part)) observer.observe(part)
      for (const part of watched) if (!parts.includes(part)) observer.unobserve(part)
      watched.clear()
      parts.forEach((part) => watched.add(part))
      target.setLabelObstacles(
        parts
          .map((part) => part.getBoundingClientRect())
          .filter((rect) => rect.width > 0 && rect.height > 0)
          .map(({ left, top, width, height }) => ({
            x: left - origin.left,
            y: top - origin.top,
            width,
            height,
          })),
      )
    }
    observer.observe(canvas.value!)
    // Toolbars are siblings of the canvas and come and go with the tools.
    const siblings = new MutationObserver(measureChrome)
    if (source.chrome) siblings.observe(canvas.value!.parentElement!, { childList: true })
    measureChrome()
    cleanup.push(() => {
      observer.disconnect()
      siblings.disconnect()
    })
  }

  onMounted(start)
  onBeforeUnmount(() => {
    alive = false
    cleanup.forEach((stop) => stop())
    scene.value?.dispose()
    scene.value = null
  })

  return { scene, error, retry: start }
}
