import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cloneJson } from '@/services/json'
import { emptyTest, HISTORY_SIZE, mergeTest, readTest, type TestRecord } from '@/services/partTestRecord'
import { mergeLearning, useLearningStore } from '@/stores/learning'
import { freshPinia, partBank } from './helpers'

const bank = partBank({ '01-house-overview': 24, '02-building-physics': 24, '03-drawings': 24 })

beforeEach(freshPinia)

/** Answers the open attempt: the first `right` questions right, the others wrong. */
function finish(right: number) {
  const learning = useLearningStore()
  for (const [index, { key }] of learning.testOf('A').attempt!.questions.entries()) {
    const { correct } = bank.find((question) => question.key === key)!
    learning.answerTest('A', key, index < right ? correct : (correct + 1) % 4)
  }
  learning.finishTest('A', bank)
}
function take(right: number) {
  useLearningStore().startTest('A', bank)
  finish(right)
}
const snapshot = () => cloneJson(useLearningStore().testOf('A'))
/** Goes on from a saved state, like another tab. */
function continueFrom(test: TestRecord, action: () => void): TestRecord {
  const learning = useLearningStore()
  learning.restore({ records: {}, tests: { A: test } })
  action()
  return snapshot()
}

describe('a part test', () => {
  it('goes from not taken to passed and counts only passes', () => {
    const learning = useLearningStore()
    expect(learning.testStateOf('A')).toBe('new')
    learning.startTest('A', bank)
    expect(learning.testStateOf('A')).toBe('open')
    finish(9)
    expect(learning.testStateOf('A')).toBe('failed')
    take(10)
    take(12)
    take(3)
    expect(learning.testStateOf('A')).toBe('passed')
    expect(learning.testOf('A')).toMatchObject({ taken: 4, passed: 2, best: { right: 12, total: 12 } })
    expect(learning.testOf('A').history.map(({ right }) => right)).toEqual([9, 10, 12, 3])
    expect(Object.values(learning.testOf('A').seen).filter(({ right }) => !right)).toHaveLength(3 + 2 + 9)
  })

  it('is not checked before the last answer and cannot be changed after it', () => {
    const learning = useLearningStore()
    learning.startTest('A', bank)
    learning.finishTest('A', bank)
    expect(learning.testStateOf('A')).toBe('open')
    finish(12)
    const before = snapshot()
    learning.answerTest('A', before.attempt!.questions[0]!.key, 0)
    learning.finishTest('A', bank)
    expect(snapshot()).toEqual(before)
  })

  it('does not count for the progress of the programme', () => {
    take(12)
    expect(useLearningStore()).toMatchObject({ overall: 0, doneCount: 0 })
  })

  it('survives the reset of a stage and goes with a full one', () => {
    const learning = useLearningStore()
    take(12)
    learning.resetStage('01-house-overview')
    expect(learning.testOf('A').passed).toBe(1)
    learning.reset()
    expect(learning.testOf('A')).toEqual({ ...emptyTest(), resets: 1 })
  })

  it('keeps the number of passes when old results are dropped', () => {
    for (let i = 0; i < HISTORY_SIZE + 5; i++) take(i === 0 ? 12 : 10)
    const test = useLearningStore().testOf('A')
    expect(test.history).toHaveLength(HISTORY_SIZE)
    expect(test).toMatchObject({ taken: 25, passed: 25, best: { right: 12 } })
    expect(readTest(snapshot())).toEqual(test)
  })

  it('is checked without the questions that the bank has lost', () => {
    const learning = useLearningStore()
    learning.startTest('A', bank)
    const [gone] = learning.testOf('A').attempt!.questions
    const smaller = bank.filter(({ key }) => key !== gone!.key)
    for (const { key } of learning.testOf('A').attempt!.questions.slice(1))
      learning.answerTest('A', key, bank.find((question) => question.key === key)!.correct)
    learning.finishTest('A', smaller)
    expect(learning.testOf('A')).toMatchObject({ passed: 1, best: { right: 11, total: 11 } })
  })
})

describe('reading a save', () => {
  it('accepts one without tests', () => {
    const learning = useLearningStore()
    learning.restore({ records: { '17-foundation': { steps: ['gravel'] } }, lastPlace: null })
    expect(learning.tests).toEqual({})
    expect(learning.recordOf('17-foundation').steps).toEqual(['gravel'])
  })

  it('repairs what is damaged and keeps the rest', () => {
    take(12)
    const good = snapshot()
    const damaged = {
      ...good,
      attempt: { id: 'x', questions: [{ key: 5 }, { key: 'a', print: 1, order: ['b'] }] },
      history: [...good.history, { right: 5, total: 3, id: 'y', at: 1 }, null, 'text'],
      taken: -4,
      passed: 'many',
      best: { right: 99, total: 12 },
      seen: { ...good.seen, broken: 7, late: { at: null } },
      resets: 1.5,
    }
    expect(readTest(damaged)).toEqual({ ...good, attempt: null })
    for (const value of [null, 5, 'x', [], {}]) expect(readTest(value)).toEqual(emptyTest())
  })
})

it('drops a checked attempt whose score is damaged instead of opening it again', () => {
  take(12)
  const good = snapshot()
  for (const result of [{ right: 'x', total: 12 }, 'text', { right: 13, total: 12 }])
    expect(readTest({ ...good, attempt: { ...good.attempt, result } })).toEqual({ ...good, attempt: null })
})

describe('two tabs', () => {
  it('add up their results', () => {
    take(9)
    const base = snapshot()
    const mine = continueFrom(base, () => (take(12), take(10)))
    const theirs = continueFrom(base, () => take(11))
    for (const merged of [mergeTest(base, mine, theirs), mergeTest(base, theirs, mine)]) {
      expect(merged).toMatchObject({ taken: 4, passed: 3, best: { right: 12 } })
      expect(merged.history).toHaveLength(4)
      expect(Object.keys(merged.seen).sort()).toEqual(
        [...new Set([...Object.keys(mine.seen), ...Object.keys(theirs.seen)])].sort(),
      )
    }
  })

  it('count an attempt checked in both once', () => {
    useLearningStore().startTest('A', bank)
    const base = snapshot()
    const mine = continueFrom(base, () => finish(12))
    const theirs = continueFrom(base, () => finish(10))
    expect(mergeTest(base, mine, theirs)).toMatchObject({ taken: 1, passed: 1, history: [{ right: 12 }] })
  })

  it('do not double the counters when the common base is lost', () => {
    // Clock in the store: results of one millisecond would have no order.
    let now = Date.now()
    vi.spyOn(Date, 'now').mockImplementation(() => (now += 1000))
    for (let i = 0; i < 25; i++) take(i % 5 ? 12 : 3)
    const base = snapshot()
    const mine = continueFrom(base, () => take(12))
    const theirs = continueFrom(base, () => take(11))
    vi.restoreAllMocks()
    expect(mergeTest(undefined, base, mine)).toMatchObject({ taken: 26, passed: 21 })
    expect(mergeTest(undefined, mine, base)).toMatchObject({ taken: 26, passed: 21 })
    expect(mergeTest(undefined, mine, theirs)).toMatchObject({ taken: 27, passed: 22 })
    expect(mergeTest(undefined, mine, theirs).history).toHaveLength(HISTORY_SIZE)
  })

  it('join the answers of an open attempt; a checked one wins', () => {
    const learning = useLearningStore()
    learning.startTest('A', bank)
    const base = snapshot()
    const [first, second] = base.attempt!.questions
    const mine = continueFrom(base, () => learning.answerTest('A', first!.key, 1))
    const theirs = continueFrom(base, () => learning.answerTest('A', second!.key, 2))
    const { attempt } = mergeTest(base, mine, theirs)
    expect(attempt!.questions.slice(0, 2).map(({ answer }) => answer)).toEqual([1, 2])
    const checked = continueFrom(base, () => finish(12))
    expect(mergeTest(base, mine, checked).attempt).toEqual(checked.attempt)
  })

  it('keep a reset and only what was added since', () => {
    take(12)
    useLearningStore().startTest('A', bank)
    const base = snapshot()
    const reset = continueFrom(base, () => useLearningStore().reset())
    const answered = continueFrom(base, () =>
      useLearningStore().answerTest('A', base.attempt!.questions[0]!.key, 1),
    )
    expect(mergeTest(base, reset, answered)).toEqual(reset)
    const more = continueFrom(base, () => (finish(3), take(10)))
    for (const merged of [mergeTest(base, reset, more), mergeTest(base, more, reset)]) {
      expect(merged).toMatchObject({ taken: 2, passed: 1, best: { right: 10 }, resets: 1 })
      expect(merged.history.map(({ right }) => right)).toEqual([3, 10])
    }
    const again = continueFrom(reset, () => take(11))
    expect(mergeTest(base, again, reset)).toMatchObject({ taken: 1, passed: 1, history: [{ right: 11 }] })
  })

  it('do not lose the tests to a save of an older app', () => {
    take(12)
    const mine = cloneJson(useLearningStore().serialize())
    const old = { records: {}, lastPlace: null }
    expect(mergeLearning(mine, mine, old).tests).toEqual(mine.tests)
    expect(mergeLearning(old, old, mine).tests).toEqual(mine.tests)
  })
})
