/** The lesson that is open now. The route decides which one; this store loads it and drives the scene. */
import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import type { LoadedStage, StageId, StageView } from '@/domain/education'
import { STAGES, getStage, loadStage } from '@/education'
import { evaluateRules } from '@/environment'
import { OVERVIEW, SUMMARY, splitTheory } from '@/services/lessonText'
import type { SceneRequest } from '@/services/scenePlan'
import { useDraftsStore } from './drafts'
import { useLearningStore } from './learning'
import { useProjectStore } from './project'
import { useSceneStore } from './scene'

export const useLessonStore = defineStore('lesson', () => {
  const project = useProjectStore()
  const learning = useLearningStore()
  const scene = useSceneStore()
  const drafts = useDraftsStore()

  const active = ref(false)
  const stageId = ref<StageId | null>(null)
  const substageId = ref<string | null>(null)
  const stage = shallowRef<LoadedStage | null>(null)
  const status = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const playing = ref(false)
  /** Picture requested by an open task; dropped when the step changes or the task is closed. */
  const taskView = shallowRef<{ key: string; view: StageView } | null>(null)

  const manifest = computed(() => (stageId.value ? (getStage(stageId.value) ?? null) : null))
  const steps = computed(() => [
    { id: null, title: 'Обзор этапа' },
    ...(stage.value
      ? [
          ...stage.value.module.substages.map(({ id, title }) => ({ id, title })),
          { id: SUMMARY, title: 'Итоги этапа' },
        ]
      : []),
  ])
  const stepIndex = computed(() =>
    Math.max(
      0,
      steps.value.findIndex((step) => step.id === substageId.value),
    ),
  )
  const substage = computed(
    () => stage.value?.module.substages.find((item) => item.id === substageId.value) ?? null,
  )
  /** The open step under the name its tick and its theory are kept by. */
  const stepKey = computed(() => steps.value[stepIndex.value]?.id ?? OVERVIEW)
  const nextStep = computed(() => steps.value[stepIndex.value + 1] ?? null)
  const theory = computed(() => splitTheory(stage.value?.theory ?? ''))
  const stagePosition = computed(() => STAGES.findIndex((item) => item.id === stageId.value))
  const nextStage = computed(() => STAGES[stagePosition.value + 1] ?? null)
  /** The part that ends with this stage: its test comes next. */
  const closingPart = computed(() => {
    const block = manifest.value?.block
    return block && nextStage.value?.block !== block ? block : null
  })
  const previousStage = computed(() => STAGES[stagePosition.value - 1] ?? null)
  const rules = computed(() =>
    evaluateRules(project.context.environment).filter(
      (rule) => stageId.value && rule.stageIds.includes(stageId.value),
    ),
  )

  const request = computed<SceneRequest | null>(() => {
    if (!active.value || !stageId.value) return null
    const common = { params: project.params, environment: project.environment }
    if (!stage.value) {
      // The lesson is loading or failed: keep the finished house instead of an empty canvas.
      return { key: `${stageId.value}/-`, view: { at: 'complete' }, overlays: null, ...common }
    }
    const { module } = stage.value
    const view = taskView.value?.view ?? substage.value?.view ?? module.view
    const key = taskView.value?.key ?? substageId.value ?? ''
    return { key: `${stageId.value}/${key}`, view, overlays: module.overlays, ...common }
  })
  watch(request, (next) => next && scene.show(next), { immediate: true })

  async function open(id: StageId, substage: string | null) {
    active.value = true
    // A click on the link of the open page keeps its open task.
    if (id !== stageId.value || substage !== substageId.value) taskView.value = null
    const sameStage = stage.value?.manifest.id === id
    stageId.value = id
    substageId.value = substage
    if (!sameStage) {
      stage.value = null
      await load()
    }
    if (stage.value?.manifest.id !== id) return
    if (!steps.value.some((step) => step.id === substage)) substageId.value = null
    learning.visit(stage.value, substageId.value)
  }
  async function load() {
    const id = stageId.value
    if (!id) return
    status.value = 'loading'
    try {
      const loaded = await loadStage(id)
      if (stageId.value !== id) return // another stage was opened meanwhile
      stage.value = loaded
      status.value = 'ready'
    } catch (error) {
      if (stageId.value !== id) return
      console.warn(`Stage ${id} is not available`, error)
      status.value = 'error'
    }
  }
  async function retry() {
    if (stageId.value) await open(stageId.value, substageId.value)
  }
  function leave() {
    active.value = false
    playing.value = false
    taskView.value = null
  }
  /** Ticks the step on or off. */
  function tickStep(step: string, done: boolean) {
    if (!stage.value) return
    // Another tab may have reset everything: the record with the number of steps must be there.
    learning.visit(stage.value, substageId.value)
    learning.tickStep(stage.value.manifest.id, step, done)
  }
  function resetStage() {
    if (!stage.value) return
    learning.resetStage(stage.value.manifest.id)
    drafts.clear(stage.value.manifest.id)
    learning.visit(stage.value, substageId.value)
  }
  function showTaskView(taskId: string, view: StageView | null) {
    taskView.value = view && { key: `task-${taskId}`, view }
  }

  return {
    active,
    stageId,
    substageId,
    stage,
    status,
    playing,
    manifest,
    steps,
    stepIndex,
    substage,
    stepKey,
    nextStep,
    theory,
    nextStage,
    closingPart,
    previousStage,
    rules,
    taskView,
    open,
    retry,
    leave,
    tickStep,
    resetStage,
    showTaskView,
  }
})
