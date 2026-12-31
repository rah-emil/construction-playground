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
    const observer = new ResizeObserver(() => target.resize())
    observer.observe(canvas.value!)
    cleanup.push(() => observer.disconnect())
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
