import { describe, expect, it } from 'vitest'
import type { PartQuestion, StageId } from '@/domain/education'
import {
  askedQuestions,
  canContinue,
  drawTest,
  isTestPassed,
  passMark,
  scoreTest,
  TEST_SIZE,
  type SeenQuestions,
  type TestQuestion,
} from '@/services/partTest'
import { partBank } from '../../integration/ui/helpers'

const [A, B, C] = ['01-house-overview', '02-building-physics', '03-drawings'] as const
const stageOf = (key: string) => key.split('/')[0]!
const count = <T>(items: readonly T[], test: (item: T) => boolean) => items.filter(test).length

/** Takes the test many times; `isRight` says how the learner answers. */
function takeTests(
  questions: PartQuestion[],
  times: number,
  isRight: (key: string, attempt: number) => boolean = () => true,
  name = 'seed',
) {
  const seen: SeenQuestions = {}
  return Array.from({ length: times }, (_, taken) => {
    const drawn = drawTest({ questions, seen, taken, seed: `${name}-${taken}` })
    for (const { key } of drawn) seen[key] = { at: taken + 1, right: isRight(key, taken) }
    return drawn.map(({ key }) => key)
  })
}

describe('questions of an attempt', () => {
  it('are the same for the same seed and different for another one', () => {
    const input = { questions: partBank({ [A]: 24, [B]: 24 }), seen: {}, taken: 0 }
    expect(drawTest({ ...input, seed: 'x' })).toEqual(drawTest({ ...input, seed: 'x' }))
    expect(drawTest({ ...input, seed: 'x' })).not.toEqual(drawTest({ ...input, seed: 'y' }))
  })

  it('do not repeat until the whole bank has been asked', () => {
    const attempts = takeTests(partBank({ [A]: 24, [B]: 24 }), 4)
    for (const keys of attempts) expect(new Set(keys).size).toBe(TEST_SIZE)
    expect(new Set(attempts.flat()).size).toBe(48)
  })

  it.each([
    ['24 in one stage', { [A]: 24 }],
    ['24 in two stages', { [A]: 12, [B]: 12 }],
    ['24, uneven', { [A]: 4, [B]: 20 }],
    ['three stages', { [A]: 24, [B]: 30, [C]: 26 }],
  ] as [string, Partial<Record<StageId, number>>][])(
    'never come back in the next attempt: %s',
    (_, counts) => {
      const attempts = takeTests(partBank(counts), 60, (key, attempt) => (key.length + attempt) % 3 > 0)
      for (const [index, keys] of attempts.entries()) {
        expect(keys).toHaveLength(TEST_SIZE)
        const before = attempts[index - 1] ?? []
        expect(keys.filter((key) => before.includes(key))).toEqual([])
      }
    },
  )

  it('are spread evenly, the odd ones go to every stage in turn', () => {
    const ids = [A, B, C, '04-land-selection', '05-survey-relief'] as const
    const questions = partBank(Object.fromEntries(ids.map((id) => [id, 200])))
    const attempts = takeTests(questions, 50)
    for (const keys of attempts)
      for (const id of ids) expect([2, 3]).toContain(count(keys, (key) => stageOf(key) === id))
    for (const id of ids) expect(count(attempts.flat(), (key) => stageOf(key) === id)).toBe(120)
  })

  it('are new ones of another stage before a repetition, but no stage is left out', () => {
    const attempts = takeTests(partBank({ [A]: 12, [B]: 60 }), 6)
    for (const keys of attempts.slice(2)) {
      const repeated = count(keys, (key) => stageOf(key) === A)
      expect(repeated).toBe(3)
    }
    expect(new Set(attempts.flat()).size).toBe(12 + 6 + 6 + 4 * 9)
  })

  it('bring back first what was answered wrong, then what was seen longest ago', () => {
    const questions = partBank({ [A]: 48 })
    const wrong = ['q3', 'q11', 'q20', 'q30', 'q41'].map((id) => `${A}/${id}`)
    const attempts = takeTests(questions, 5, (key) => !wrong.includes(key))
    // The last attempt before is not repeated at once, its mistakes wait for the next one.
    const due = wrong.filter((key) => !attempts[3]!.includes(key))
    expect(attempts[4]).toEqual(expect.arrayContaining(due))
    const others = attempts[4]!.filter((key) => !due.includes(key))
    expect(others.every((key) => attempts[0]!.includes(key))).toBe(true)
  })

  it.each([1, 5, 12, 18])('fit a small bank of %i', (size) => {
    const attempts = takeTests(partBank({ [A]: 1, [B]: size - 1 }), 5)
    for (const keys of attempts) {
      expect(keys).toHaveLength(Math.min(size, TEST_SIZE))
      expect(new Set(keys).size).toBe(keys.length)
    }
    expect(new Set(attempts.flat()).size).toBe(size)
  })

  it('of an empty bank are none', () => {
    expect(drawTest({ questions: [], seen: {}, taken: 0, seed: 'x' })).toEqual([])
  })
})

describe('order on the screen', () => {
  it('puts the right option and every stage in every place equally often', () => {
    const questions = partBank({ [A]: 24, [B]: 24 })
    const places = [0, 0, 0, 0]
    const first = { [A]: 0, [B]: 0 } as Record<string, number>
    const rounds = 1000
    for (let round = 0; round < rounds; round++) {
      const drawn = drawTest({ questions, seen: {}, taken: round, seed: `round-${round}` })
      first[stageOf(drawn[0]!.key)]!++
      for (const { key, order } of drawn) {
        expect([...order].sort()).toEqual([0, 1, 2, 3])
        places[order.indexOf(questions.find((question) => question.key === key)!.correct)]!++
      }
    }
    // 3000 expected, standard deviation 47.
    for (const place of places) expect(Math.abs(place - (rounds * TEST_SIZE) / 4)).toBeLessThan(200)
    expect(Math.abs(first[A]! - rounds / 2)).toBeLessThan(70)
  })
})

describe('score', () => {
  const questions = partBank({ [A]: 24 })
  const answer = (saved: TestQuestion[], right: number) =>
    saved.map((item, index) => {
      const { correct } = questions.find(({ key }) => key === item.key)!
      return { ...item, answer: index < right ? correct : (correct + 1) % 4 }
    })
  const draw = () => drawTest({ questions, seen: {}, taken: 0, seed: 'score' })

  it('needs 80 percent, rounded up', () => {
    expect([12, 11, 10, 6, 5, 1].map(passMark)).toEqual([10, 9, 8, 5, 4, 1])
    expect(scoreTest(askedQuestions(answer(draw(), 10), questions))).toEqual({ right: 10, total: 12 })
    expect(isTestPassed({ right: 10, total: 12 })).toBe(true)
    expect(isTestPassed({ right: 9, total: 12 })).toBe(false)
    expect(isTestPassed({ right: 0, total: 0 })).toBe(false)
  })

  it('leaves out questions that the bank has lost or changed', () => {
    const saved = answer(draw(), 12)
    const [lost, changed] = saved.map(({ key }) => key)
    const now = questions
      .filter(({ key }) => key !== lost)
      .map((question) =>
        question.key === changed ? { ...question, correct: (question.correct + 1) % 4 } : question,
      )
    const asked = askedQuestions(saved, now)
    expect(asked.map(({ question }) => question.key)).toEqual(saved.slice(2).map(({ key }) => key))
    expect(canContinue(asked, saved)).toBe(true)
    expect(canContinue(asked.slice(0, 5), saved)).toBe(false)
  })

  it('keeps a question whose explanations were only reworded', () => {
    const saved = draw()
    const now = questions.map((question) => ({ ...question, explanations: ['a', 'b', 'c', 'd'] }))
    expect(askedQuestions(saved, now)).toHaveLength(12)
  })
})
