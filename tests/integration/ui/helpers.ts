import { createPinia, setActivePinia } from 'pinia'
import type { LoadedStage, OrderTask, PartQuestion, StageId } from '@/domain/education'
import { STAGES } from '@/education'

export function freshPinia() {
  setActivePinia(createPinia())
}

export const ORDER_TASK: OrderTask = {
  type: 'order',
  id: 'order',
  title: '',
  intro: '',
  items: ['a', 'b', 'c', 'd'].map((id) => ({ id, label: id, why: id })),
}

/** A tiny lesson: the stores must not depend on the content of real ones. */
export function lessonStub(id: StageId = '17-foundation'): LoadedStage {
  const step = (stepId: string) => ({
    id: stepId,
    title: stepId,
    purpose: '',
    inputs: [],
    materials: [],
    tools: [],
    equipment: [],
    people: [],
    visualChange: '',
    doneWhen: [],
    commonMistakes: [],
    view: { at: 'complete' as const },
  })
  return {
    manifest: STAGES.find((stage) => stage.id === id)!,
    theory: '',
    references: [],
    mistakes: {},
    cases: [],
    quiz: [{ id: 'q', question: '?', options: ['1', '2'], correct: 1, explanations: ['нет', 'да'] }],
    module: {
      id,
      view: { at: 'complete' },
      substages: [step('one'), step('two')],
      overlays: () => [],
      tasks: [ORDER_TASK],
      quality: [],
      economics: { drivers: [], alternatives: [], extraCosts: [] },
      keyClaims: [],
    },
  }
}

/** A bank of made-up questions: `counts` = questions per stage. The right option is always the one called "right". */
export function partBank(counts: { [stage in StageId]?: number }): PartQuestion[] {
  return Object.entries(counts).flatMap(([stageId, count]) =>
    Array.from({ length: count ?? 0 }, (_, index) => {
      const options = ['wrong 1', 'wrong 2', 'wrong 3', 'wrong 4']
      const correct = index % 4
      options[correct] = 'right'
      return {
        key: `${stageId}/q${index}`,
        stageId: stageId as StageId,
        id: `q${index}`,
        step: 'overview',
        basis: '',
        question: `${stageId} question ${index}`,
        options,
        correct,
        explanations: options.map((option) => `why ${option}`),
      }
    }),
  )
}
