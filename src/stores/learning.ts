/** Progress of the learner. Stage totals are remembered, so progress is known without loading the lessons. */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { LoadedStage, StageId } from '@/domain/education'
import { STAGES } from '@/education'
import { isRecord } from '@/services/json'
import { mergeRecords, mergeSets, mergeValue } from '@/services/merge'
import { isPassed } from '@/services/tasks'

/** Step id of the lesson overview, the one before the first substage. */
export const OVERVIEW = 'overview'

export interface StageRecord {
  /** Viewed steps: OVERVIEW and substage ids. */
  steps: string[]
  /** Task id -> solved at least once. Tried but not solved = false. */
  tasks: Record<string, boolean>
  quiz: { answers: (number | null)[]; right: number; total: number; passed: boolean } | null
  /** Steps + tasks + quiz; 0 until the lesson has been opened once. */
  parts: number
  /** The learner knows it already and skips the checks. */
  skipped: boolean
}
export type StageState = 'new' | 'started' | 'done' | 'skipped'

const emptyRecord = (): StageRecord => ({ steps: [], tasks: {}, quiz: null, parts: 0, skipped: false })

function readRecord(value: unknown): StageRecord {
  const record = emptyRecord()
  if (!isRecord(value)) return record
  if (Array.isArray(value.steps)) {
    record.steps = value.steps.filter((step): step is string => typeof step === 'string')
  }
  if (isRecord(value.tasks)) {
    record.tasks = Object.fromEntries(
      Object.entries(value.tasks).map(([id, solved]) => [id, solved === true]),
    )
  }
  const { quiz } = value
  if (isRecord(quiz) && Array.isArray(quiz.answers)) {
    record.quiz = {
      answers: quiz.answers.map((answer) => (typeof answer === 'number' ? answer : null)),
      right: Number(quiz.right) || 0,
      total: Number(quiz.total) || 0,
      passed: quiz.passed === true,
    }
  }
  record.parts = Number(value.parts) || 0
  record.skipped = value.skipped === true
  return record
}

export interface LearningData {
  records: Record<string, StageRecord>
  lastPlace: { stageId: string; substageId: string | null } | null
}

function readLearning(data: unknown): LearningData {
  const source = isRecord(data) ? data : {}
  const place = source.lastPlace
  return {
    records: Object.fromEntries(
      Object.entries(isRecord(source.records) ? source.records : {}).map(([id, record]) => [
        id,
        readRecord(record),
      ]),
    ),
    lastPlace:
      isRecord(place) && typeof place.stageId === 'string'
        ? {
            stageId: place.stageId,
            substageId: typeof place.substageId === 'string' ? place.substageId : null,
          }
        : null,
  }
}

type Quiz = StageRecord['quiz']
const shareOf = (quiz: NonNullable<Quiz>) => quiz.right / Math.max(1, quiz.total)
/** Both sides changed the result: the better one stays, the one of this tab when they are equal. */
function betterQuiz(mine: Quiz, theirs: Quiz): Quiz {
  if (mine && theirs)
    return { ...(shareOf(mine) >= shareOf(theirs) ? mine : theirs), passed: mine.passed || theirs.passed }
  // Reset on one side, repeated on the other: a pass earned before the reset does not count any more.
  const repeated = mine ?? theirs
  return repeated && { ...repeated, passed: isPassed(repeated.right, repeated.total) }
}

/** A record that one side has reset and the other has extended keeps only what was added since `base`. */
function mergeStage(
  base: StageRecord = emptyRecord(),
  mine: StageRecord | undefined,
  theirs: StageRecord | undefined,
): StageRecord | undefined {
  const [a, b] = [mine ?? emptyRecord(), theirs ?? emptyRecord()]
  const merged: StageRecord = {
    steps: mergeSets(base.steps, a.steps, b.steps),
    tasks: mergeRecords(base.tasks, a.tasks, b.tasks, (_, x, y) => x || y),
    quiz: mergeValue(base.quiz, a.quiz, b.quiz, betterQuiz),
    // The size of the lesson, not something learned.
    parts: mine && theirs ? mergeValue(base.parts, a.parts, b.parts) : a.parts || b.parts,
    skipped: mergeValue(base.skipped, a.skipped, b.skipped),
  }
  const empty = !merged.steps.length && !Object.keys(merged.tasks).length && !merged.quiz && !merged.skipped
  return empty && !(mine && theirs) ? undefined : merged
}

/** Stages whose progress in `before` is gone in `after`: they were reset. */
export function resetStages(before: unknown, after: unknown): string[] {
  const next = readLearning(after).records
  return Object.entries(readLearning(before).records).flatMap(([id, record]) => {
    const now = next[id]
    const kept =
      now &&
      record.steps.every((step) => now.steps.includes(step)) &&
      Object.keys(record.tasks).every((task) => task in now.tasks) &&
      (!record.quiz || now.quiz)
    return kept ? [] : [id]
  })
}

/** Progress of two tabs together: nothing learned in one of them is lost, a reset in one of them stays a reset. */
export function mergeLearning(base: unknown, mine: unknown, theirs: unknown): LearningData {
  const [a, b, c] = [readLearning(base), readLearning(mine), readLearning(theirs)]
  return {
    records: mergeRecords(a.records, b.records, c.records, mergeStage),
    lastPlace: mergeValue(a.lastPlace, b.lastPlace, c.lastPlace),
  }
}

export const useLearningStore = defineStore('learning', () => {
  const records = ref<Record<string, StageRecord>>({})
  const lastPlace = ref<LearningData['lastPlace']>(null)

  const recordOf = (stageId: string): StageRecord => records.value[stageId] ?? emptyRecord()
  const editRecord = (stageId: string): StageRecord => {
    records.value[stageId] ??= emptyRecord()
    return records.value[stageId]
  }

  function fraction(stageId: string): number {
    const record = recordOf(stageId)
    if (record.skipped) return 1
    if (!record.parts) return 0
    const done =
      record.steps.length + Object.values(record.tasks).filter(Boolean).length + (record.quiz?.passed ? 1 : 0)
    return Math.min(1, done / record.parts)
  }
  function stateOf(stageId: string): StageState {
    const record = records.value[stageId]
    if (!record) return 'new'
    if (record.skipped) return 'skipped'
    const share = fraction(stageId)
    return share >= 1 ? 'done' : share > 0 ? 'started' : 'new'
  }
  const overall = computed(
    () => STAGES.reduce((sum, stage) => sum + fraction(stage.id), 0) / Math.max(1, STAGES.length),
  )
  const doneCount = computed(
    () => STAGES.filter((stage) => ['done', 'skipped'].includes(stateOf(stage.id))).length,
  )

  function visit(stage: LoadedStage, substageId: string | null) {
    const { id } = stage.manifest
    const record = editRecord(id)
    const steps = [OVERVIEW, ...stage.module.substages.map((substage) => substage.id)]
    // The lesson may have changed since the last visit: forget steps and tasks that no longer exist.
    record.steps = record.steps.filter((step) => steps.includes(step))
    const taskIds = new Set(stage.module.tasks.map((task) => task.id))
    record.tasks = Object.fromEntries(Object.entries(record.tasks).filter(([task]) => taskIds.has(task)))
    record.parts = steps.length + taskIds.size + (stage.quiz.length > 0 ? 1 : 0)
    const step = substageId ?? OVERVIEW
    if (steps.includes(step) && !record.steps.includes(step)) record.steps.push(step)
    lastPlace.value = { stageId: id, substageId }
  }
  function recordTask(stageId: StageId, taskId: string, solved: boolean) {
    const record = editRecord(stageId)
    record.tasks[taskId] = solved || record.tasks[taskId] === true
  }
  function recordQuiz(stageId: StageId, result: NonNullable<StageRecord['quiz']>) {
    const record = editRecord(stageId)
    // A worse repeat does not take the credit away.
    record.quiz = { ...result, passed: result.passed || record.quiz?.passed === true }
  }
  function toggleSkipped(stageId: StageId) {
    const record = editRecord(stageId)
    record.skipped = !record.skipped
  }
  function resetStage(stageId: StageId) {
    delete records.value[stageId]
  }
  function reset() {
    records.value = {}
    lastPlace.value = null
  }

  function serialize() {
    return { records: records.value, lastPlace: lastPlace.value }
  }
  function restore(data: unknown) {
    const next = readLearning(data)
    records.value = next.records
    lastPlace.value = next.lastPlace
  }

  return {
    records,
    lastPlace,
    overall,
    doneCount,
    recordOf,
    fraction,
    stateOf,
    visit,
    recordTask,
    recordQuiz,
    toggleSkipped,
    resetStage,
    reset,
    serialize,
    restore,
  }
})
