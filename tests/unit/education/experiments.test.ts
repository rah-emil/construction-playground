import { describe, expect, it } from 'vitest'
import { DEFAULT_PARAMS } from '@/construction'
import type { Experiment, SceneContext } from '@/domain/education'
import type { EnvironmentState } from '@/domain/environment'
import { EXPERIMENTS, GLOSSARY, STAGES } from '@/education'
import { DEFAULT_ENVIRONMENT, SCENARIOS } from '@/environment'
import { cloneJson } from '@/services/json'
import { getContext } from '@/services/model'

const stageIds = new Set(STAGES.map((stage) => stage.id))

function valuesOf({ control }: Experiment): (number | string)[] {
  if (control.type === 'options') return control.options.map((option) => option.value)
  return [control.min, (control.min + control.max) / 2, control.max]
}

function run(
  experiment: Experiment,
  value: number | string,
  environment: EnvironmentState = DEFAULT_ENVIRONMENT,
) {
  const start = { params: cloneJson(DEFAULT_PARAMS), environment: cloneJson(environment) }
  const { params, environment: env } = experiment.apply(start, value)
  return getContext(params, env)
}

const byId = (id: string) => {
  const experiment = EXPERIMENTS.find((item) => item.id === id)
  if (!experiment) throw new Error(`No experiment ${id}`)
  return experiment
}

/** Values of one metric for growing values of the control. */
const series = (id: string, metric: number, values: (number | string)[]) =>
  values.map((value) => byId(id).metrics[metric]!.value(run(byId(id), value)))

const rises = (list: number[]) => list.every((value, i) => i === 0 || value > list[i - 1]!)
const falls = (list: number[]) => rises(list.map((value) => -value))

describe('experiments', () => {
  it('covers all examples of the brief with unique ids', () => {
    expect(EXPERIMENTS).toHaveLength(13)
    expect(new Set(EXPERIMENTS.map((item) => item.id)).size).toBe(13)
    for (const { stageIds: ids } of EXPERIMENTS) for (const id of ids) expect(stageIds).toContain(id)
  })

  describe.each(EXPERIMENTS.map((item) => [item.id, item] as const))('%s', (_id, experiment) => {
    const scene = (context: SceneContext) =>
      JSON.stringify([context.model.elements.map((e) => [e.id, e.geometry]), experiment.overlays?.(context)])

    it('starts at a valid value and explains its limits', () => {
      const { control } = experiment
      if (control.type === 'range') {
        expect(control.initial).toBeGreaterThanOrEqual(control.min)
        expect(control.initial).toBeLessThanOrEqual(control.max)
      } else expect(control.options.map((option) => option.value)).toContain(control.initial)
      expect(experiment.limits.length).toBeGreaterThan(40)
      for (const metric of experiment.metrics) expect(metric.formula).not.toBe('')
    })

    it('does not change the state it receives', () => {
      const start = { params: cloneJson(DEFAULT_PARAMS), environment: cloneJson(DEFAULT_ENVIRONMENT) }
      const copy = cloneJson(start)
      experiment.apply(start, experiment.control.initial)
      expect(start).toEqual(copy)
    })

    it('changes both the picture or its overlays and at least one metric', () => {
      // The first two: a full turn of the house ends where it started.
      const [first, last] = valuesOf(experiment)
        .slice(0, 2)
        .map((value) => run(experiment, value)) as [SceneContext, SceneContext]
      expect(scene(first)).not.toBe(scene(last))
      expect(experiment.metrics.some((m) => Math.abs(m.value(first) - m.value(last)) > 1e-6)).toBe(true)
    })

    it('differs from the default house at the initial value', () => {
      const before = getContext(DEFAULT_PARAMS, DEFAULT_ENVIRONMENT)
      const after = run(experiment, experiment.control.initial)
      expect(experiment.metrics.some((m) => Math.abs(m.value(before) - m.value(after)) > 1e-6)).toBe(true)
    })

    it('gives finite numbers and texts in every environment', () => {
      for (const { environment } of SCENARIOS) {
        const before = getContext(DEFAULT_PARAMS, environment)
        for (const value of valuesOf(experiment)) {
          const after = run(experiment, value, environment)
          for (const metric of experiment.metrics) {
            expect(Number.isFinite(metric.value(before)), metric.label).toBe(true)
            expect(Number.isFinite(metric.value(after)), metric.label).toBe(true)
          }
          expect(JSON.stringify(experiment.overlays?.(after) ?? [])).not.toContain('null')
          for (const text of [experiment.explain(before, after), experiment.explain(after, after)]) {
            expect(text.length).toBeGreaterThan(20)
            expect(text).not.toMatch(/NaN|undefined|null|∞/)
          }
        }
      }
    }, 30_000)
  })

  it('follows physics', () => {
    const thickness = [0, 0.05, 0.1, 0.15, 0.2]
    expect(rises(series('insulation-thickness', 0, thickness))).toBe(true)
    expect(falls(series('insulation-thickness', 1, thickness))).toBe(true)
    // Every next layer saves less heat than the previous one.
    const flow = series('insulation-thickness', 2, thickness)
    expect(falls(flow.slice(1).map((value, i) => flow[i]! - value))).toBe(true)

    const [wall, column] = [2, 3].map((metric) => series('thermal-bridges', metric, thickness))
    expect(rises(column!)).toBe(true)
    expect(falls(column!.map((value, i) => wall![i]! - value))).toBe(true)

    expect(rises(series('house-size', 0, [13, 15, 18]))).toBe(true)
    expect(falls(series('house-size', 2, [13, 15, 18]))).toBe(true)
    expect(rises(series('concrete-geometry', 0, [8.6, 10, 12]))).toBe(true)
    expect(rises(series('window-area', 0, [0.6, 1, 1.5]))).toBe(true)
    expect(falls(series('window-area', 2, [0.6, 1, 1.5]))).toBe(true)
    expect(rises(series('wall-mass', 0, ['aac', 'hollow-clay', 'concrete-block']))).toBe(true)
    expect(falls(series('groundwater-level', 1, [0.5, 0.6, 0.7]))).toBe(true)
    expect(falls(series('tile-format', 0, [0.2, 0.4, 0.8, 1.2]))).toBe(true)
    expect(falls(series('tile-format', 2, [0.2, 0.4, 0.8, 1.2]))).toBe(true)
  })

  it('knows how the sun moves', () => {
    const [south, west, north] = [0, 90, 180]
    const winter = series('orientation-sun', 0, [south, west, north])
    const summer = series('orientation-sun', 1, [south, west, north])
    expect(falls(winter)).toBe(true)
    // The high summer sun only grazes a south wall, the low winter sun looks straight at it.
    expect(winter[0]!).toBeGreaterThan(summer[0]!)
    expect(summer[1]!).toBeGreaterThan(summer[0]!)
  })

  it('makes a cold house thicker and puts frost into the ground', () => {
    const warm = run(byId('cold-climate'), 'mediterranean-coast')
    const cold = run(byId('cold-climate'), 'cold-continental')
    expect(cold.model.params.wallInsulationThickness).toBeGreaterThan(
      warm.model.params.wallInsulationThickness,
    )
    expect(cold.environment.climate.frostDepth).toBeGreaterThan(warm.environment.climate.frostDepth)
  })
})

describe('glossary', () => {
  const ids = GLOSSARY.map((term) => term.id)

  it('has at least 150 unique terms', () => {
    expect(ids.length).toBeGreaterThanOrEqual(150)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(GLOSSARY.map((term) => term.ru.toLowerCase())).size).toBe(ids.length)
  })

  it('links only to existing terms and stages', () => {
    for (const term of GLOSSARY) {
      expect(term.definition.length, term.id).toBeGreaterThan(20)
      expect(term.stageIds.length, term.id).toBeGreaterThan(0)
      for (const id of term.related) {
        expect(ids, term.id).toContain(id)
        expect(id).not.toBe(term.id)
      }
      for (const id of term.stageIds) expect(stageIds, term.id).toContain(id)
    }
  })

  it('has terms for every stage', () => {
    for (const id of stageIds)
      expect(
        GLOSSARY.some((term) => term.stageIds.includes(id)),
        id,
      ).toBe(true)
  })
})
