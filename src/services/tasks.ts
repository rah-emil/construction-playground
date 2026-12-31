/** Checking of tasks and quizzes. Pure: components only draw the results. */
import type { BuildingElement } from '@/domain/building'
import type {
  CalculationTask,
  FindTask,
  OrderTask,
  QuizQuestion,
  SceneContext,
  SortTask,
} from '@/domain/education'
import { parseNumber } from './format'

/** Repeatable shuffle: the same seed gives the same order, so a redraw does not reshuffle the task. */
export function shuffle<T>(items: readonly T[], seed: string): T[] {
  let state = 2166136261
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619)
  const random = () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  // An already solved order is not a task.
  if (result.length > 1 && result.every((item, index) => item === items[index])) result.push(result.shift()!)
  return result
}

export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const result = [...items]
  if (from < 0 || to < 0 || from >= items.length || to >= items.length) return result
  result.splice(to, 0, ...result.splice(from, 1))
  return result
}

export function checkOrder(task: OrderTask, order: readonly string[]) {
  const correct = task.items.map((item, index) => order[index] === item.id)
  return { correct, solved: order.length === task.items.length && correct.every(Boolean) }
}

export function checkSort(task: SortTask, placement: Readonly<Record<string, string>>) {
  const correct: Record<string, boolean> = {}
  for (const item of task.items) correct[item.id] = placement[item.id] === item.bucketId
  return { correct, solved: Object.values(correct).every(Boolean) }
}

export function matchesTarget(
  element: BuildingElement,
  match: FindTask['targets'][number]['match'],
): boolean {
  return (
    (!match.kind || element.kind === match.kind) &&
    (!match.layer || element.layer === match.layer) &&
    (!match.idPrefix || element.id.startsWith(match.idPrefix))
  )
}

export function checkCalculation(task: CalculationTask, input: string, context: SceneContext) {
  const value = parseNumber(input)
  const answer = task.answer(context)
  const solved = value !== null && Math.abs(value - answer.value) <= answer.tolerance + 1e-9
  return { value, answer, solved }
}

export const isPassed = (right: number, total: number) => total > 0 && right / total >= 0.66

export function scoreQuiz(questions: readonly QuizQuestion[], answers: readonly (number | null)[]) {
  const right = questions.filter((question, index) => answers[index] === question.correct).length
  return { right, total: questions.length, passed: isPassed(right, questions.length) }
}
