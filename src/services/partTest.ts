/**
 * The test at the end of a part: which questions an attempt gets and how it is scored. Pure: the seed and the time come
 * from the caller. Rules: docs/part-tests.md.
 */
import type { PartQuestion } from '@/domain/education'
import { hashText, permute, seededRandom } from './random'

export const TEST_SIZE = 12
/** 80 % rounded up: 10 of 12. */
export const passMark = (total: number) => Math.ceil((total * 4) / 5)
export const isTestPassed = ({ right, total }: TestScore) => total > 0 && right >= passMark(total)

export interface TestScore {
  right: number
  total: number
}
export interface TestQuestion {
  key: string
  /** Fingerprint of the options: saved indices mean nothing once the bank has other ones. */
  print: number
  /** Places on the screen -> indices of `options`. */
  order: number[]
  /** Index of `options`, not a place on the screen. */
  answer: number | null
}
/** `at` = the time of the attempt (ms), the same for all its questions. */
export type SeenQuestions = Record<string, { at: number; right: boolean }>

const printOf = ({ options, correct }: PartQuestion) => hashText(JSON.stringify([options, correct]))

export interface DrawInput {
  questions: readonly PartQuestion[]
  seen: SeenQuestions
  /** Number of earlier attempts: turns the stages that get one question more. */
  taken: number
  seed: string
}

export function drawTest({ questions, seen, taken, seed }: DrawInput): TestQuestion[] {
  const random = seededRandom(seed)
  const size = Math.min(TEST_SIZE, questions.length)
  const lastTime = Math.max(0, ...questions.map(({ key }) => seen[key]?.at ?? 0))
  /** 0 = not seen yet, then answered wrong, then right; the previous attempt is the last resort. */
  const rank = ({ key }: PartQuestion) => {
    const entry = seen[key]
    if (!entry) return 0
    return entry.at === lastTime ? 3 : entry.right ? 2 : 1
  }
  const sorted = permute(questions, random).sort(
    (a, b) => rank(a) - rank(b) || (seen[a.key]?.at ?? 0) - (seen[b.key]?.at ?? 0),
  )
  const pool = sorted.slice(0, Math.max(size, sorted.filter((question) => rank(question) < 3).length))

  const ids = [...new Set(questions.map((question) => question.stageId))]
  const extra = size % ids.length
  const stages = ids.map((id, index) => {
    const queue = pool.filter((question) => question.stageId === id)
    const turn = (index + ids.length - ((taken * extra) % ids.length)) % ids.length
    const share = Math.floor(size / ids.length) + (turn < extra ? 1 : 0)
    return { queue, share, count: Math.min(share, queue.length) }
  })
  type Stage = (typeof stages)[number]
  const fewest = (list: Stage[]) => list.sort((a, b) => a.count - b.count)[0]
  const drawn = () => stages.reduce((sum, stage) => sum + stage.count, 0)
  // A small bank: the other stages fill the gap.
  while (drawn() < size) fewest(stages.filter(({ queue, count }) => count < queue.length))!.count++
  // New questions of another stage are better than a repetition, but every stage keeps half of its share.
  for (;;) {
    const giver = stages.find(
      ({ queue, share, count }) => count > Math.ceil(share / 2) && rank(queue[count - 1]!) > 0,
    )
    const taker = fewest(
      stages.filter(({ queue, count }) => count < queue.length && rank(queue[count]!) === 0),
    )
    if (!giver || !taker) break
    giver.count--
    taker.count++
  }
  const chosen = stages.flatMap(({ queue, count }) => queue.slice(0, count))
  return permute(chosen, random).map((question) => ({
    key: question.key,
    print: printOf(question),
    order: permute([...question.options.keys()], random),
    answer: null,
  }))
}

export interface AskedQuestion {
  question: PartQuestion
  order: number[]
  answer: number | null
}
/** Saved questions with their texts. Those that the bank has lost or changed since are left out. */
export function askedQuestions(
  saved: readonly TestQuestion[],
  questions: readonly PartQuestion[],
): AskedQuestion[] {
  const byKey = new Map(questions.map((question) => [question.key, question]))
  return saved.flatMap(({ key, print, order, answer }) => {
    const question = byKey.get(key)
    if (!question || print !== printOf(question)) return []
    const { options } = question
    const complete = order.length === options.length && options.every((_, index) => order.includes(index))
    if (!complete) return []
    return [{ question, order, answer: answer !== null && answer in options ? answer : null }]
  })
}

/** An unfinished attempt that has lost more than half of its questions is not a test any more. */
export const canContinue = (asked: readonly AskedQuestion[], saved: readonly TestQuestion[]) =>
  asked.length > 0 && asked.length * 2 >= saved.length

export const isRight = ({ question, answer }: AskedQuestion) => answer === question.correct

export function scoreTest(asked: readonly AskedQuestion[]): TestScore {
  return { right: asked.filter(isRight).length, total: asked.length }
}
