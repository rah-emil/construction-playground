import { describe, expect, it } from 'vitest'
import type { LoadedStage } from '@/domain/education'
import { BLOCKS, loadPartQuestions, loadStage, STAGES } from '@/education'
import { OVERVIEW, splitTheory, SUMMARY } from '@/services/lessonText'

/** Gate for the questions of the part tests: rules in docs/part-tests.md. */
const only = process.env.STAGE
const stages = only ? STAGES.filter((stage) => only.split(',').includes(stage.id)) : STAGES

/** Only the words: no Markdown marks, sources, kinds of claims or differences in spaces. */
const plain = (text: string) =>
  text
    .replace(/\[\[[^\]]*\]\]|\{\{[^}]*\}\}/g, ' ')
    .replace(/[*_`#|]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/ ([.,:;!?)])/g, '$1')
    .trim()

const strings = (value: unknown): string[] =>
  typeof value === 'string'
    ? [value]
    : value && typeof value === 'object'
      ? Object.values(value).flatMap(strings)
      : []

/** Everything a page of the lesson states. What a mistaken person says and invented examples are not statements. */
function textOf(stage: LoadedStage, step: string): string {
  const { module, manifest, mistakes } = stage
  const notes = (mistakes[step] ?? []).map(({ mistake, why, right, unless, check }) => [
    mistake,
    why,
    right,
    unless ?? '',
    check,
  ])
  const own =
    step === OVERVIEW
      ? [manifest.summary, manifest.goal, manifest.outcomes, manifest.placeInProcess]
      : step === SUMMARY
        ? [module.quality, module.economics, module.keyClaims]
        : module.substages.find((item) => item.id === step)
  return [splitTheory(stage.theory).get(step) ?? '', ...strings(own), ...strings(notes)].map(plain).join('\n')
}

describe.each(stages.map((stage) => [stage.id, stage.block] as const))('%s', (id, block) => {
  const load = async () => (await loadPartQuestions(block)).filter((question) => question.stageId === id)

  it('has enough complete questions about every step', async () => {
    const questions = await load()
    const stage = await loadStage(id)
    expect(questions.length).toBeGreaterThanOrEqual(24)
    for (const field of ['id', 'question', 'basis'] as const)
      expect(new Set(questions.map((question) => question[field])).size, `unique ${field}`).toBe(
        questions.length,
      )
    const steps = new Set(questions.map((question) => question.step))
    for (const { id: step } of stage.module.substages)
      expect(steps, 'step without a question').toContain(step)
    const asked = stage.quiz.map((question) => question.question)
    for (const question of questions) {
      expect(question.id, 'id').toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      expect(asked, question.id).not.toContain(question.question)
      expect(new Set(question.options).size, question.id).toBe(4)
      expect(question.options, question.id).toHaveLength(4)
      expect(question.explanations, question.id).toHaveLength(4)
      for (const text of question.explanations) expect(text.length, question.id).toBeGreaterThan(15)
      expect(question.explanations[question.correct], question.id).toMatch(/^Верно\./)
      expect(
        question.explanations.filter((text) => text.startsWith('Верно.')),
        question.id,
      ).toHaveLength(1)
    }
  })

  it('rests on the words of the lesson', async () => {
    const stage = await loadStage(id)
    const wrong: string[] = []
    for (const question of await load()) {
      const basis = plain(question.basis)
      if (basis.length < 25 || basis.length > 300 || !textOf(stage, question.step).includes(basis))
        wrong.push(`${question.id} (${question.step}): ${question.basis}`)
    }
    expect(wrong, 'not in the lesson').toEqual([])
  })

  it('does not give the answer away', async () => {
    const questions = await load()
    const share = (test: (right: number, others: number[]) => boolean) =>
      questions.filter(({ options, correct }) =>
        test(
          options[correct]!.length,
          options.filter((_, index) => index !== correct).map((option) => option.length),
        ),
      ).length / questions.length
    // By chance a quarter of the right answers would be the longest and a quarter the shortest.
    expect(
      share((right, others) => right > Math.max(...others)),
      'right = longest',
    ).toBeLessThanOrEqual(0.35)
    expect(
      share((right, others) => right < Math.min(...others)),
      'right = shortest',
    ).toBeLessThanOrEqual(0.35)
    for (const { id: question, options, explanations } of questions) {
      const lengths = options.map((option) => option.length)
      expect(Math.max(...lengths) / Math.min(...lengths), `${question}: lengths`).toBeLessThanOrEqual(2.5)
      // Options are shuffled: nothing may point to their places.
      for (const text of [...options, ...explanations])
        expect(text, question).not.toMatch(
          /(перв|втор|трет|четв[её]рт)\S* (вариант|ответ)|все (варианты|ответы)|ни один из/i,
        )
    }
  })
})

it('every part has questions for several different attempts', async () => {
  if (only) return
  for (const { id } of BLOCKS) {
    const keys = (await loadPartQuestions(id)).map((question) => question.key)
    expect(new Set(keys).size, id).toBe(keys.length)
    expect(keys.length, id).toBeGreaterThanOrEqual(48)
  }
})
