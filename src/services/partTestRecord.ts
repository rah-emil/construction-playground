/** Saved results of a part test: reading, adding a result, merging two tabs. Plain JSON only. */
import { isRecord } from './json'
import { mergeRecords, mergeSets, mergeValue } from './merge'
import { isTestPassed, type SeenQuestions, type TestQuestion, type TestScore } from './partTest'

/** Results kept one by one; older ones live on in the counters. */
export const HISTORY_SIZE = 20

export interface TestAttempt {
  id: string
  startedAt: number
  questions: TestQuestion[]
  /** null until the answers are checked. A checked attempt stays to be looked at until the next one starts. */
  result: TestScore | null
}
export interface TestResult extends TestScore {
  /** Id of the attempt: the same one may come from two tabs. */
  id: string
  at: number
}
export interface TestRecord {
  attempt: TestAttempt | null
  /** The latest results, the oldest first. */
  history: TestResult[]
  taken: number
  passed: number
  best: TestScore | null
  seen: SeenQuestions
  /** As in StageRecord: tells a reset when two tabs are merged. */
  resets: number
}
export const emptyTest = (): TestRecord => ({
  attempt: null,
  history: [],
  taken: 0,
  passed: 0,
  best: null,
  seen: {},
  resets: 0,
})

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0
const countOf = (value: unknown) => (isCount(value) ? value : 0)

function readScore(value: unknown): TestScore | null {
  if (!isRecord(value) || !isCount(value.right) || !isCount(value.total)) return null
  return value.total > 0 && value.right <= value.total ? { right: value.right, total: value.total } : null
}
function readAttempt(value: unknown): TestAttempt | null {
  if (!isRecord(value) || typeof value.id !== 'string' || !Array.isArray(value.questions)) return null
  const questions = value.questions.flatMap((item: unknown): TestQuestion[] => {
    if (!isRecord(item) || typeof item.key !== 'string' || typeof item.print !== 'number') return []
    if (!Array.isArray(item.order) || !item.order.every(isCount)) return []
    return [
      {
        key: item.key,
        print: item.print,
        order: item.order,
        answer: isCount(item.answer) ? item.answer : null,
      },
    ]
  })
  const result = readScore(value.result)
  // Checked, but the score is damaged: as an open attempt it would be counted twice.
  const damaged = !result && value.result !== null && value.result !== undefined
  if (!questions.length || damaged) return null
  return { id: value.id, startedAt: countOf(value.startedAt), questions, result }
}
export function readTest(value: unknown): TestRecord {
  if (!isRecord(value)) return emptyTest()
  const history = (Array.isArray(value.history) ? value.history : [])
    .flatMap((item: unknown): TestResult[] => {
      const score = readScore(item)
      if (!score || !isRecord(item) || typeof item.id !== 'string' || !isCount(item.at)) return []
      return [{ id: item.id, at: item.at, ...score }]
    })
    .slice(-HISTORY_SIZE)
  return {
    attempt: readAttempt(value.attempt),
    history,
    taken: Math.max(countOf(value.taken), history.length),
    passed: Math.max(countOf(value.passed), history.filter(isTestPassed).length),
    best: bestOf([readScore(value.best), ...history]),
    seen: Object.fromEntries(
      Object.entries(isRecord(value.seen) ? value.seen : {}).flatMap(([key, entry]) =>
        isRecord(entry) && isCount(entry.at) ? [[key, { at: entry.at, right: entry.right === true }]] : [],
      ),
    ),
    resets: countOf(value.resets),
  }
}

function bestOf(scores: readonly (TestScore | null)[]): TestScore | null {
  const share = ({ right, total }: TestScore) => right / total
  const best = scores.reduce((a, b) => (!a || (b && share(b) > share(a)) ? b : a), null)
  return best && { right: best.right, total: best.total }
}

export function addResult(record: TestRecord, result: TestResult) {
  record.history = [...record.history, result].slice(-HISTORY_SIZE)
  record.taken++
  if (isTestPassed(result)) record.passed++
  record.best = bestOf([record.best, result])
}

function mergeAttempt(
  base: TestAttempt | null,
  mine: TestAttempt | null,
  theirs: TestAttempt | null,
): TestAttempt | null {
  if (!mine || !theirs) {
    // Reset on one side: an attempt that began before it does not come back.
    const left = mine ?? theirs
    return left?.id === base?.id ? null : left
  }
  if (mine.id !== theirs.id) return theirs.startedAt > mine.startedAt ? theirs : mine
  if (mine.result || theirs.result) return mine.result ? mine : theirs
  const answers = (attempt: TestAttempt | null) =>
    new Map(attempt?.questions.map(({ key, answer }) => [key, answer]))
  const before = answers(base?.id === mine.id ? base : null)
  const other = answers(theirs)
  return {
    ...mine,
    questions: mine.questions.map((question) => {
      const { key, answer } = question
      return { ...question, answer: mergeValue(before.get(key) ?? null, answer, other.get(key) ?? null) }
    }),
  }
}

/** Both sides changed the test. What was done since `base` adds up, also when one side has reset it. */
export function mergeTest(
  base: TestRecord = emptyTest(),
  mine: TestRecord = emptyTest(),
  theirs: TestRecord = emptyTest(),
): TestRecord {
  const sides = [mine, theirs]
  const isReset = (side: TestRecord) => side.resets > base.resets
  const reset = sides.some(isReset)

  const before = new Set(base.history.map(({ id }) => id))
  const own = new Map(mine.history.map((result) => [result.id, result]))
  const ids = mergeSets(
    [...before],
    [...own.keys()],
    theirs.history.map(({ id }) => id),
  )
  const all = new Map([...theirs.history.map((result) => [result.id, result] as const), ...own])
  const history = ids.map((id) => all.get(id)!).sort((a, b) => a.at - b.at)
  /** One attempt checked in both tabs is one result. */
  const twice = theirs.history.filter(({ id }) => own.has(id) && !before.has(id))

  const sum = (field: 'taken' | 'passed', counted: number) =>
    sides.reduce(
      (total, side) => total + side[field] - (isReset(side) ? 0 : base[field]),
      (reset ? 0 : base[field]) - counted,
    )
  /**
   * The base is lost and both sides come from one record. Common results may have left the histories, so the counters
   * cannot be added: the longer side counts, with what only the other one has.
   */
  const longer = theirs.taken > mine.taken ? theirs : mine
  const known = new Set(longer.history.map(({ id }) => id))
  const oldest = longer.taken > longer.history.length ? (longer.history[0]?.at ?? 0) : 0
  const single = history.filter(({ id, at }) => !known.has(id) && at > oldest)
  const counts =
    !base.taken && twice.length
      ? {
          taken: longer.taken + single.length,
          passed: longer.passed + single.filter(isTestPassed).length,
        }
      : { taken: sum('taken', twice.length), passed: sum('passed', twice.filter(isTestPassed).length) }
  return {
    attempt: mergeValue(base.attempt, mine.attempt, theirs.attempt, (a, b) =>
      mergeAttempt(base.attempt, a, b),
    ),
    history: history.slice(-HISTORY_SIZE),
    taken: Math.max(counts.taken, history.length),
    passed: Math.max(counts.passed, history.filter(isTestPassed).length),
    best: bestOf([...sides.filter((side) => !reset || isReset(side)).map(({ best }) => best), ...history]),
    seen: mergeRecords(base.seen, mine.seen, theirs.seen, (_, a, b) =>
      a && b ? (b.at > a.at ? b : a) : (a ?? b),
    ),
    resets: Math.max(mine.resets, theirs.resets),
  }
}
