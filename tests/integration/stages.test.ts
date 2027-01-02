import { describe, expect, it } from 'vitest'
import { MATERIAL_IDS, TOOL_IDS } from '@/catalog/ids'
import { DEFAULT_PARAMS, elementsAt, generateBuilding, type TimelinePoint } from '@/construction'
import { OPERATIONS } from '@/construction/operations'
import type { FindTask, SceneContext, StageId, StageTask, StageView } from '@/domain/education'
import { GLOSSARY, loadStage, REFERENCES, ROLES, STAGES } from '@/education'
import { CASES } from '@/education/cases'
import { OVERVIEW, splitTheory, SUMMARY } from '@/services/lessonText'
import { DEFAULT_ENVIRONMENT, resolveEnvironment, SCENARIOS } from '@/environment'

/** Structure and content gate for every stage. A new stage is covered without touching this file. */
const environment = resolveEnvironment(DEFAULT_ENVIRONMENT)
const model = generateBuilding(DEFAULT_PARAMS, environment)
const context: SceneContext = { model, environment }
const contexts: SceneContext[] = SCENARIOS.map((scenario) => {
  const env = resolveEnvironment(scenario.environment)
  return { environment: env, model: generateBuilding(DEFAULT_PARAMS, env) }
})
const only = process.env.STAGE
const stages = only ? STAGES.filter((stage) => only.split(',').includes(stage.id)) : STAGES

const matches = (id: string, pattern: string) =>
  pattern.endsWith('*') ? id.startsWith(pattern.slice(0, -1)) : id === pattern

function checkView(view: StageView, overlayIds: Set<string>, where: string) {
  for (const id of view.overlays ?? []) expect(overlayIds, `${where}: overlay`).toContain(id)
  const point: TimelinePoint = typeof view.at === 'string' ? view.at : view.at
  const shown = elementsAt(
    view.params ? generateBuilding({ ...DEFAULT_PARAMS, ...view.params }, environment) : model,
    point,
  ).filter((element) => !view.layers || view.layers.includes(element.layer))
  expect(shown.length + (view.overlays?.length ?? 0), `${where}: empty scene`).toBeGreaterThan(0)
  for (const pattern of view.highlight ?? [])
    expect(
      shown.some((element) => matches(element.id, pattern)),
      `${where}: highlight "${pattern}" matches nothing visible`,
    ).toBe(true)
}

function taskViews(task: StageTask): StageView[] {
  if (task.type === 'choice') return task.options.flatMap((option) => (option.view ? [option.view] : []))
  if (task.type === 'find') return [task.view]
  return task.type === 'parameter' && task.view ? [task.view] : []
}

describe('programme', () => {
  it('covers all 107 topics exactly once in 35 ordered stages', () => {
    expect(STAGES).toHaveLength(35)
    expect(STAGES.map((stage) => stage.order)).toEqual(STAGES.map((_, index) => index + 1))
    expect(STAGES.flatMap((stage) => stage.topics).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 107 }, (_, index) => index),
    )
  })

  it('has an acyclic dependency graph of known stages', () => {
    const order = new Map(STAGES.map((stage) => [stage.id, stage.order]))
    for (const stage of STAGES)
      for (const dependency of stage.dependsOn) expect(order.get(dependency)).toBeLessThan(stage.order)
  })

  it('assigns every operation to an existing stage', () => {
    const ids = new Set(STAGES.map((stage) => stage.id))
    for (const operation of OPERATIONS) expect(ids).toContain(operation.stageId)
  })

  it('gives the work of an operation to one step at most', async () => {
    const owner = new Map<string, string>()
    for (const { id } of STAGES)
      for (const step of (await loadStage(id)).module.substages)
        for (const operation of step.operations ?? []) {
          expect(owner.get(operation), operation).toBeUndefined()
          owner.set(operation, step.id)
          expect(OPERATIONS.find((item) => item.id === operation)?.stageId, operation).toBe(id)
        }
    // The stage of the handover has no step about the cleaning itself.
    expect(OPERATIONS.filter(({ id }) => !owner.has(id)).map(({ id }) => id)).toEqual(['handover.cleanup'])
  })

  it('has a consistent glossary', () => {
    const ids = GLOSSARY.map((term) => term.id)
    expect(new Set(ids).size).toBe(ids.length)
    const stageIds = new Set(STAGES.map((stage) => stage.id))
    for (const term of GLOSSARY) {
      for (const related of term.related) expect(ids, `${term.id} related`).toContain(related)
      for (const stageId of term.stageIds) expect(stageIds, term.id).toContain(stageId)
    }
  })
})

describe('real cases', () => {
  it('have unique ids, known people, opened sources and stated limits', () => {
    expect(new Set(CASES.map((item) => item.id)).size).toBe(CASES.length)
    for (const item of CASES) {
      for (const text of [
        item.title,
        item.place,
        item.year,
        item.happened,
        item.cause,
        item.lesson,
        item.limits,
      ])
        expect(String(text).length, item.id).toBeGreaterThan(3)
      expect(item.who.length, item.id).toBeGreaterThan(0)
      for (const who of item.who) expect(Object.keys(ROLES), item.id).toContain(who)
      expect(item.referenceIds.length, item.id).toBeGreaterThan(0)
      for (const reference of item.referenceIds) {
        expect(REFERENCES.get(reference)?.url, reference).toMatch(/^https?:/)
        expect(REFERENCES.get(reference)?.checkedAt, reference).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      }
    }
  })

  it('point to existing substages', async () => {
    const steps = new Set<string>()
    for (const { id } of STAGES)
      for (const step of (await loadStage(id)).module.substages) steps.add(`${id}/${step.id}`)
    for (const item of CASES) {
      expect(item.steps.length, item.id).toBeGreaterThan(0)
      for (const step of item.steps) expect(steps, item.id).toContain(step)
    }
  })
})

describe.each(stages.map((stage) => [stage.id, stage] as const))('%s', (id, manifest) => {
  it('has a complete manifest', () => {
    for (const text of [manifest.summary, manifest.goal, manifest.placeInProcess])
      expect(text.length).toBeGreaterThan(20)
    expect(manifest.outcomes.length).toBeGreaterThanOrEqual(3)
    expect(manifest.progress.simplifications.length).toBeGreaterThan(0)
    expect(manifest.progress.next.length).toBeGreaterThan(0)
    if (manifest.status === 'reviewed') expect(manifest.progress.reviews.length).toBeGreaterThan(0)
  })

  it('has theory, substages, a quiz, tasks and sources', async () => {
    const stage = await loadStage(id)
    expect(stage.module.id).toBe(id)
    expect(stage.theory.length).toBeGreaterThan(3500)
    expect(stage.theory).not.toMatch(/TODO|Lorem|Coming soon/i)
    expect(stage.module.substages.length).toBeGreaterThanOrEqual(3)
    expect(stage.module.tasks.length).toBeGreaterThanOrEqual(1)
    expect(stage.module.quality.length).toBeGreaterThanOrEqual(2)
    expect(stage.module.keyClaims.length).toBeGreaterThanOrEqual(3)
    expect(stage.references.length).toBeGreaterThanOrEqual(2)
    expect(stage.quiz.length).toBeGreaterThanOrEqual(3)
    for (const question of stage.quiz) {
      expect(question.options.length).toBeGreaterThanOrEqual(3)
      expect(question.explanations).toHaveLength(question.options.length)
      expect(question.options[question.correct]).toBeDefined()
    }
    const referenceIds = stage.references.map((reference) => reference.id)
    for (const claim of stage.module.keyClaims) {
      for (const reference of claim.referenceIds) expect(referenceIds, claim.text).toContain(reference)
      if (claim.kind === 'regulation') expect(claim.referenceIds.length, claim.text).toBeGreaterThan(0)
    }
  })

  it('uses known materials and tools', async () => {
    const { module } = await loadStage(id)
    expect(new Set(module.substages.map((step) => step.id)).size).toBe(module.substages.length)
    for (const step of module.substages) {
      for (const material of step.materials) expect(MATERIAL_IDS as readonly string[]).toContain(material)
      for (const tool of step.tools) expect(TOOL_IDS as readonly string[]).toContain(tool)
      expect(step.doneWhen.length, step.id).toBeGreaterThan(0)
      expect(step.commonMistakes.length, step.id).toBeGreaterThan(0)
    }
  })

  it('explains every common mistake', async () => {
    const { module, mistakes, references } = await loadStage(id)
    const referenceIds = references.map((reference) => reference.id)
    expect(Object.keys(mistakes).sort()).toEqual(module.substages.map((step) => step.id).sort())
    for (const step of module.substages) {
      const notes = mistakes[step.id]!
      // Same texts in the same order: a corrected lesson must not keep an outdated explanation.
      expect(
        notes.map((note) => note.mistake),
        step.id,
      ).toEqual(step.commonMistakes.map((item) => item.mistake))
      for (const note of notes) {
        expect(note.who.length, note.mistake).toBeGreaterThanOrEqual(1)
        expect(note.who.length, note.mistake).toBeLessThanOrEqual(3)
        for (const who of note.who) expect(Object.keys(ROLES), note.mistake).toContain(who)
        for (const text of [note.says, note.why, note.right, note.check])
          expect(text.length, note.mistake).toBeGreaterThan(15)
        for (const reference of note.referenceIds ?? [])
          expect(referenceIds, note.mistake).toContain(reference)
      }
    }
  })

  it('shows something real in every view', async () => {
    const { module } = await loadStage(id)
    const overlayIds = new Set(module.overlays(context).map((overlay) => overlay.id))
    checkView(module.view, overlayIds, `${id} default`)
    for (const step of module.substages) checkView(step.view, overlayIds, `${id}/${step.id}`)
    for (const task of module.tasks)
      for (const view of taskViews(task)) checkView(view, overlayIds, `${id} task ${task.id}`)
    const views = module.substages.map((step) => JSON.stringify(step.view))
    expect(new Set(views).size, 'substages must look different').toBe(views.length)
  })

  it('names a real material for every selectable demonstration body', async () => {
    const { module } = await loadStage(id)
    for (const overlay of module.overlays(context))
      for (const { id: item, part, geometry } of overlay.items) {
        if (!part) continue
        const where = `${id} ${overlay.id}/${item}`
        expect(geometry?.length, where).toBeGreaterThan(0)
        expect(part.description.length, where).toBeGreaterThan(20)
        if ('id' in part.material) expect(MATERIAL_IDS, where).toContain(part.material.id)
        else expect(part.material.text.length, where).toBeGreaterThan(2)
      }
  })

  it('gives different samples of one picture different names', async () => {
    // The list beside the scene shows equal names once, so a second card under the same name would be out of reach.
    const { module } = await loadStage(id)
    for (const overlay of module.overlays(context)) {
      // Foundation and roof slab are both called by their material there; each still opens by a click on the model.
      if (id === '02-building-physics' && overlay.id === 'layers') continue
      const cards = new Map<string, unknown>()
      for (const { part } of overlay.items) {
        if (!part) continue
        const { name } = part
        expect(cards.get(name.ru) ?? part, `${id} ${overlay.id}: ${name.ru}`).toEqual(part)
        cards.set(name.ru, part)
      }
    }
  })

  it('works in every environment scenario', async () => {
    const { module } = await loadStage(id)
    for (const scene of contexts) {
      const serialised = JSON.stringify(module.overlays(scene))
      expect(serialised).not.toMatch(/null|NaN/)
      for (const task of module.tasks) {
        if (task.type === 'calculation') {
          const answer = task.answer(scene)
          expect(Number.isFinite(answer.value) && answer.tolerance > 0, task.id).toBe(true)
        }
        if (task.type === 'parameter') {
          const initial = Object.fromEntries(task.controls.map((control) => [control.id, control.initial]))
          const result = task.compute(initial, scene)
          for (const output of result.outputs) expect(Number.isFinite(output.value), task.id).toBe(true)
        }
      }
    }
  })

  it('splits its theory between its steps', async () => {
    const { module, theory } = await loadStage(id)
    const pieces = splitTheory(theory)
    // These two ids belong to the pages around the steps.
    for (const step of module.substages) expect([OVERVIEW, SUMMARY]).not.toContain(step.id)
    const steps = [OVERVIEW, ...module.substages.map((step) => step.id), SUMMARY]
    for (const step of pieces.keys()) expect(steps, 'step of a theory marker').toContain(step)
    expect(pieces.has(OVERVIEW), 'introduction').toBe(true)
    // A step may do without theory, a stage where many do has lost its markers.
    const without = module.substages.filter((step) => !pieces.has(step.id)).map((step) => step.id)
    expect(without.length, `steps without theory: ${without.join(', ')}`).toBeLessThanOrEqual(1)
    for (const [step, text] of pieces) {
      expect(text, step).not.toContain('<!--')
      // The text of a page must not end with an announcement or a heading of what stands on another page.
      expect(text, step).not.toMatch(/(:|^#+ .*)$/)
      expect(text, step).not.toMatch(/(?:^|\n)#+ [^\n]*$/)
    }
  })

  it('has solvable tasks', async () => {
    const { module } = await loadStage(id)
    for (const task of module.tasks) {
      if (task.type === 'choice') {
        const verdicts = task.options.map((option) => option.verdict)
        expect(verdicts, task.id).toContain('good')
        expect(verdicts.some((verdict) => verdict !== 'good')).toBe(true)
      }
      if (task.type === 'sort') {
        const buckets = task.buckets.map((bucket) => bucket.id)
        for (const item of task.items) expect(buckets).toContain(item.bucketId)
      }
      if (task.type === 'find') checkTargets(task)
      if (task.type === 'parameter') expect(isSolvable(task), `${task.id} cannot be solved`).toBe(true)
    }
  })
})

function checkTargets(task: FindTask) {
  const visible = elementsAt(model, task.view.at).filter(
    (element) => !task.view.layers || task.view.layers.includes(element.layer),
  )
  for (const target of task.targets)
    expect(
      visible.some(
        (element) =>
          (!target.match.kind || element.kind === target.match.kind) &&
          (!target.match.layer || element.layer === target.match.layer) &&
          (!target.match.idPrefix || element.id.startsWith(target.match.idPrefix)),
      ),
      target.prompt,
    ).toBe(true)
}

/** Walks a coarse grid of slider values; the start position must not already be the answer. */
function isSolvable(task: Extract<StageTask, { type: 'parameter' }>): boolean {
  const initial = Object.fromEntries(task.controls.map((control) => [control.id, control.initial]))
  if (task.compute(initial, context).solved) return false
  let states: Record<string, number>[] = [{}]
  for (const control of task.controls) {
    const steps = Math.min(24, Math.round((control.max - control.min) / control.step))
    const stride = Math.max(1, Math.round((control.max - control.min) / control.step / steps))
    const values = Array.from({ length: steps + 1 }, (_, index) =>
      Math.min(control.max, control.min + index * stride * control.step),
    )
    states = states.flatMap((state) => values.map((value) => ({ ...state, [control.id]: value })))
  }
  return states.some((state) => task.compute(state, context).solved)
}

/** Steps that stand samples in the yard to compare them, with the bodies that only mark something and have no card. */
const SAMPLE_OVERLAYS: Record<string, Record<string, string[]>> = {
  '21-masonry-walls': { samples: [], bond: ['crack', 'path'], quake: ['strut', 'x-crack'] },
  '23-flat-roof': {
    'roof-types': [],
    'build-ups': [],
    'falls-guides': ['laser'],
    'falls-load': [],
    outlet: ['puddle'],
    overflow: ['high-water', 'low-water'],
    penetrations: [],
    leak: [],
  },
  '32-facade': { systems: [], adhesive: [], 'finish-sun': [] },
  '33-landscape': { 'paving-layers': [], infiltration: [] },
}

describe.each(stages.filter(({ id }) => id in SAMPLE_OVERLAYS))('$id', ({ id }) => {
  it.each(Object.entries(SAMPLE_OVERLAYS[id]!))(
    'lets the learner select every sample of %s',
    async (overlayId, marks) => {
      const { module } = await loadStage(id)
      const overlay = module.overlays(context).find((item) => item.id === overlayId)!
      const plain = overlay.items.filter(({ geometry, part }) => geometry && !part).map((item) => item.id)
      expect(plain).toEqual(marks)
    },
  )
})

describe.runIf(!only)('right and wrong samples', () => {
  it.each<[StageId, string, string, string]>([
    ['21-masonry-walls', 'bond', 'good', 'Кладка с перевязкой'],
    ['21-masonry-walls', 'bond', 'bad', 'Кладка без перевязки'],
    ['21-masonry-walls', 'quake', 'full-wall', 'Стена на всю высоту'],
    ['21-masonry-walls', 'quake', 'short-wall', 'Стена до середины'],
    ['23-flat-roof', 'outlet', 'good-bowl', 'Воронка, край ниже ковра'],
    ['23-flat-roof', 'outlet', 'bad-bowl', 'Воронка, край выше ковра'],
    ['23-flat-roof', 'overflow', 'high-right', 'Парапет без слива'],
    ['23-flat-roof', 'overflow', 'low-right', 'Парапет с аварийным сливом'],
    ['23-flat-roof', 'penetrations', 'seal-0', 'Целый ковёр'],
    ['23-flat-roof', 'penetrations', 'seal-7.2', 'Пробитый ковёр'],
    ['32-facade', 'adhesive', 'rim', 'Клей рамкой и точками'],
    ['32-facade', 'adhesive', 'dots', 'Клей только точками'],
  ])('%s %s/%s is called «%s»', async (id, overlayId, itemId, name) => {
    const { module } = await loadStage(id)
    const overlay = module.overlays(context).find((item) => item.id === overlayId)!
    expect(overlay.items.find((item) => item.id === itemId)?.part?.name.ru).toBe(name)
  })
})
