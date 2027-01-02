import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_PARAMS } from '@/construction'
import { OPERATIONS } from '@/construction/operations'
import { STAGES } from '@/education'
import { SCENARIOS } from '@/environment'
import { getContext, getEstimate } from '@/services/model'
import {
  demoParts,
  drawnElements,
  planScene,
  type SceneRequest,
  type UserDisplay,
} from '@/services/scenePlan'
import { useLearningStore } from '@/stores/learning'
import { useProjectStore } from '@/stores/project'
import { useSceneStore } from '@/stores/scene'
import { freshPinia, lessonStub } from './helpers'

beforeEach(freshPinia)

describe('project', () => {
  it('explains what a new scenario changes and forgets it after "ok"', () => {
    const project = useProjectStore()
    const other = SCENARIOS.find((item) => item.id !== project.scenario?.id)!
    project.selectScenario(other.id)
    expect(project.scenario?.id).toBe(other.id)
    expect(project.environmentDiff!.changed.length).toBeGreaterThan(0)
    expect(project.environmentDiff!.rules.length).toBeGreaterThan(0)
    project.acknowledgeChanges()
    expect(project.environmentDiff).toBeNull()
  })

  it('collects single changes into one comparison; changing back leaves nothing', () => {
    const project = useProjectStore()
    const { slope } = project.environment.site
    project.setSite('slope', slope + 5)
    project.setSite('groundwaterDepth', 0.5)
    expect(project.environmentDiff!.changed.map((change) => change.parameter).sort()).toEqual([
      'groundwaterDepth',
      'slope',
    ])
    expect(project.scenario).toBeUndefined()
    project.setSite('slope', slope)
    expect(project.environmentDiff!.changed).toHaveLength(1)
  })

  it('changes climate and soil independently; a new climate drops single overrides', () => {
    const project = useProjectStore()
    const { soilId } = project.environment
    project.setClimateValue({ frostDepth: 1 })
    expect(project.context.environment.climate.frostDepth).toBe(1)
    project.setClimate('hot-arid')
    expect(project.environment.climateOverrides).toBeUndefined()
    expect(project.environment.soilId).toBe(soilId)
  })

  it('recalculates the estimate when the house grows', () => {
    const project = useProjectStore()
    const before = project.estimate.total
    project.setParams({ length: DEFAULT_PARAMS.length + 2 })
    expect(project.estimate.total).toBeGreaterThan(before)
    expect(project.baselineEstimate.total).toBeCloseTo(before)
  })

  it('opens a saved variant as an independent copy', () => {
    const project = useProjectStore()
    project.setParams({ pvPanels: 3 })
    const { id } = project.saveVariant('  ')
    project.resetParams()
    project.openVariant(id)
    project.setParams({ pvPanels: 7 })
    expect(project.saved[0]).toMatchObject({ name: 'Вариант 1', params: { pvPanels: 3 } })
  })
})

describe('model cache', () => {
  it('returns the same objects for equal input', () => {
    const { params, environment } = useProjectStore()
    const first = getContext(params, environment)
    expect(getContext({ ...params }, { ...environment })).toBe(first)
    expect(getEstimate(first.model)).toBe(getEstimate(first.model))
  })
})

describe('learning', () => {
  it('counts only the steps ticked by hand', () => {
    const learning = useLearningStore()
    const stage = lessonStub()
    const { id } = stage.manifest
    for (const step of [null, 'one', 'two', 'summary']) learning.visit(stage, step)
    expect(learning.recordOf(id).steps).toEqual([])
    expect(learning.stateOf(id)).toBe('new')

    learning.tickStep(id, 'one', true)
    learning.tickStep(id, 'one', true)
    expect(learning.fraction(id)).toBeCloseTo(1 / 4)
    expect(learning.stateOf(id)).toBe('started')
    learning.tickStep(id, 'one', false)
    expect(learning.stateOf(id)).toBe('new')

    for (const step of ['overview', 'one', 'two', 'summary']) learning.tickStep(id, step, true)
    expect(learning.stateOf(id)).toBe('done')
    expect(learning.overall).toBeCloseTo(1 / STAGES.length)
  })

  it('shows a stage with answers as started, but does not count them', () => {
    const learning = useLearningStore()
    const { id } = lessonStub().manifest
    learning.recordTask(id, 'order', true)
    expect(learning.stateOf(id)).toBe('started')
    expect(learning.fraction(id)).toBe(0)
  })

  it('forgets ticks of steps that the lesson does not have any more', () => {
    const learning = useLearningStore()
    const stage = lessonStub()
    learning.tickStep(stage.manifest.id, 'removed', true)
    learning.tickStep(stage.manifest.id, 'two', true)
    learning.visit(stage, null)
    expect(learning.recordOf(stage.manifest.id).steps).toEqual(['two'])
  })

  it('does not take credit away after a worse repeat, but a reset does', () => {
    const learning = useLearningStore()
    const { id } = lessonStub().manifest
    learning.recordTask(id, 'order', true)
    learning.recordTask(id, 'order', false)
    learning.recordQuiz(id, { answers: [1], right: 1, total: 1, passed: true })
    learning.recordQuiz(id, { answers: [0], right: 0, total: 1, passed: false })
    expect(learning.recordOf(id)).toMatchObject({ tasks: { order: true }, quiz: { passed: true, right: 0 } })
    learning.resetStage(id)
    expect(learning.stateOf(id)).toBe('new')
  })
})

describe('scene', () => {
  const user: UserDisplay = { layers: {}, section: undefined, explode: undefined, dimensions: undefined }
  const request = (view: SceneRequest['view'], key = 'a/1'): SceneRequest => {
    const { params, environment } = useProjectStore()
    return { key, view, overlays: null, params, environment }
  }

  it('translates a lesson view', () => {
    const plan = planScene(
      request({ at: 'complete', layers: ['frame', 'walls'], ghost: ['walls'], highlight: ['column.*'] }),
      user,
    )
    expect(plan.hiddenLayers).not.toContain('frame')
    expect(plan.hiddenLayers).toContain('roof')
    expect(plan.ghostLayers).toEqual(['walls'])
    expect(plan.highlight.length).toBeGreaterThan(1)
    expect(plan.highlight.every((id) => id.startsWith('column.'))).toBe(true)
  })

  it('shows only the overlays a step asks for', () => {
    const overlays = () => [
      { id: 'load', title: '', items: [] },
      { id: 'water', title: '', items: [] },
    ]
    const withOverlays = { ...request({ at: 'complete', overlays: ['water'] }), overlays }
    expect(planScene(withOverlays, user).overlays.map((overlay) => overlay.id)).toEqual(['water'])
    expect(planScene({ ...withOverlays, view: { at: 'complete' } }, user).overlays).toEqual([])
  })

  it('selects a demonstration body without giving it an estimate', () => {
    const geometry = [{ type: 'sphere' as const, center: { x: 0, y: 0, z: 0 }, radius: 1 }]
    const part = { name: { ru: 'Лист', en: 'Board' }, description: '', material: { text: 'OSB' } }
    const overlays = () => [
      {
        id: 'corners',
        title: '',
        items: [
          { id: 'board', geometry, part },
          { id: 'zone', geometry },
          { id: 'label', label: 'A', part },
        ],
      },
    ]
    const scene = useSceneStore()
    scene.show({ ...request({ at: 'empty-plot', overlays: ['corners'] }), overlays })
    expect(demoParts(scene.plan!).map(({ id }) => id)).toEqual(['corners/board'])
    scene.pick('corners/board')
    expect(scene.selectedDemo?.name.ru).toBe('Лист')
    expect(scene.selected).toBeNull()
    expect(scene.selectedEstimate).toBeNull()
    scene.pick('corners/zone')
    expect(scene.selectedDemo).toBeNull()
  })

  it('applies temporary parameters of a step to the scene only', () => {
    const plan = planScene(request({ at: 'complete', params: { length: 17 } }), user)
    expect(plan.context.model.params.length).toBe(17)
    expect(useProjectStore().params.length).toBe(DEFAULT_PARAMS.length)
  })

  it('has elements for every operation of the timeline', () => {
    for (const operation of OPERATIONS) {
      expect(planScene(request({ at: { operation: operation.id } }), user).elements.length).toBeGreaterThan(0)
    }
  })

  it('keeps layer choices inside a lesson and drops the section on every step', () => {
    const scene = useSceneStore()
    scene.show(request({ at: 'complete' }, 'a/1'))
    scene.setLayer('walls', 'hide')
    scene.user.section = { axis: 'x', position: 3 }
    scene.show(request({ at: 'complete' }, 'a/2'))
    expect(scene.modeOfLayer('walls')).toBe('hide')
    expect(scene.plan!.section).toBeNull()
    scene.show(request({ at: 'complete' }, 'b/1'))
    expect(scene.modeOfLayer('walls')).toBe('show')
  })

  it('returns to the lesson after a temporary picture', () => {
    const scene = useSceneStore()
    scene.show(request({ at: 'complete' }, 'a/1'))
    scene.showOverride(request({ at: 'empty-plot' }, 'a/task'))
    expect(scene.request!.key).toBe('a/task')
    scene.showOverride(null)
    expect(scene.request!.key).toBe('a/1')
  })
})

describe('scene plan', () => {
  const display: UserDisplay = { layers: {}, section: undefined, explode: undefined, dimensions: undefined }
  const plan = (view: SceneRequest['view']) =>
    planScene(
      {
        key: 'x',
        view,
        overlays: null,
        params: DEFAULT_PARAMS,
        environment: useProjectStore().environment,
      },
      display,
    )
  it('keeps the content while only the display changes', () => {
    const request: SceneRequest = {
      key: 'x',
      view: { at: { operation: 'fnd.gravel' }, overlays: ['a'] },
      overlays: () => [{ id: 'a', title: 'A', items: [] }],
      params: DEFAULT_PARAMS,
      environment: useProjectStore().environment,
    }
    const first = planScene(request, display)
    const second = planScene(request, { ...display, section: { axis: 'x', position: 2 } })
    expect(second.elements).toBe(first.elements)
    expect(second.overlays).toBe(first.overlays)
    const later = planScene({ ...request, view: { at: 'complete' } }, display)
    expect(later.elements).not.toBe(first.elements)
  })
  it('ends the walk when a view is chosen', () => {
    const scene = useSceneStore()
    scene.tool = 'walk'
    scene.lookFrom('top')
    expect(scene.tool).toBe('orbit')
  })
  it('knows what is really drawn', () => {
    expect(drawnElements(plan({ at: 'complete', layers: [] }))).toEqual([])
    const roofOnly = drawnElements(plan({ at: 'complete', layers: ['roof'] }))
    expect(new Set(roofOnly.map((element) => element.layer))).toEqual(new Set(['roof']))
    // A floor plan at 1 m cuts the whole roof away.
    expect(
      drawnElements(plan({ at: 'complete', layers: ['roof'], section: { axis: 'y', position: 1 } })),
    ).toEqual([])
  })
})
