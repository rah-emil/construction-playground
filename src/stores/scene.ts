/** What the shared 3D scene shows. Holds plain data only; the Babylon side lives in SceneViewport. */
import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import type { LayerId } from '@/domain/building'
import type { CameraPreset, StageView } from '@/domain/education'
import type { Vec3 } from '@/domain/geometry'
import { demoParts, layerMode, planScene, type SceneRequest, type UserDisplay } from '@/services/scenePlan'
import { getEstimate } from '@/services/model'

const freshDisplay = (): UserDisplay => ({
  layers: {},
  section: undefined,
  explode: undefined,
  dimensions: undefined,
})

export const useSceneStore = defineStore('scene', () => {
  /** Picture of the current mode or lesson step. */
  const base = shallowRef<SceneRequest | null>(null)
  /** A task or an experiment shows its own picture for a while. */
  const override = shallowRef<SceneRequest | null>(null)
  const request = computed(() => override.value ?? base.value)

  const user = ref<UserDisplay>(freshDisplay())
  const grid = ref(false)
  const labels = ref(true)
  const opacity = ref(1)
  const xray = ref(false)
  const sun = ref<{ month: number; hour: number } | null>(null)
  const tool = ref<'orbit' | 'walk' | 'measure'>('orbit')

  const selectedId = ref<string | null>(null)
  /** Every pick, also a repeated one on the same element. */
  const lastPick = shallowRef<{ id: string | null; at: number }>({ id: null, at: 0 })
  const measurement = shallowRef<{ from: Vec3; to: Vec3; distance: number } | null>(null)
  const camera = shallowRef<{ preset: NonNullable<StageView['camera']>; at: number }>({
    preset: 'iso',
    at: 0,
  })

  const plan = computed(() => (request.value ? planScene(request.value, user.value) : null))
  const selected = computed(
    () => plan.value?.context.model.elements.find((element) => element.id === selectedId.value) ?? null,
  )
  /** A demonstration body of the lesson: it is not in the model of the house and has no estimate. */
  const selectedDemo = computed(
    () => (plan.value && demoParts(plan.value).find((part) => part.id === selectedId.value)) ?? null,
  )
  const selectedEstimate = computed(() =>
    selected.value && plan.value
      ? getEstimate(plan.value.context.model, { type: 'element', elementId: selected.value.id })
      : null,
  )

  let sequence = 0
  function lookFrom(preset: CameraPreset | NonNullable<StageView['camera']>) {
    // A walker does not see the orbit camera: a view button ends the walk.
    if (tool.value === 'walk') tool.value = 'orbit'
    camera.value = { preset, at: ++sequence }
  }
  function change(target: typeof base, next: SceneRequest | null) {
    const before = request.value
    target.value = next
    const after = request.value
    if (!after || before?.key === after.key) return
    const { layers } = user.value
    // Layer choices survive steps of one lesson; section and explosion belong to a single picture.
    const sameLesson = before?.key.split('/')[0] === after.key.split('/')[0]
    user.value = { ...freshDisplay(), layers: sameLesson ? layers : {} }
    measurement.value = null
    if (!sameLesson) {
      selectedId.value = null
      tool.value = 'orbit'
    }
    if (after.view.camera) lookFrom(after.view.camera)
    else if (!sameLesson) lookFrom('iso')
  }
  const show = (next: SceneRequest) => change(base, next)
  const showOverride = (next: SceneRequest | null) => change(override, next)

  function pick(id: string | null) {
    selectedId.value = id
    lastPick.value = { id, at: ++sequence }
  }
  function modeOfLayer(layer: LayerId) {
    return request.value ? layerMode(request.value.view, user.value, layer) : 'show'
  }
  function setLayer(layer: LayerId, mode: 'show' | 'ghost' | 'hide') {
    user.value.layers = { ...user.value.layers, [layer]: mode }
  }
  function setLayers(modes: UserDisplay['layers']) {
    user.value.layers = modes
  }
  function resetDisplay() {
    user.value = freshDisplay()
    grid.value = false
    labels.value = true
    opacity.value = 1
    xray.value = false
    sun.value = null
    tool.value = 'orbit'
    lookFrom(request.value?.view.camera ?? 'iso')
  }

  return {
    base,
    override,
    request,
    user,
    grid,
    labels,
    opacity,
    xray,
    sun,
    tool,
    selectedId,
    lastPick,
    measurement,
    camera,
    plan,
    selected,
    selectedDemo,
    selectedEstimate,
    lookFrom,
    show,
    showOverride,
    pick,
    modeOfLayer,
    setLayer,
    setLayers,
    resetDisplay,
  }
})
