/** Progress of the learner. Stage totals are remembered, so progress is known without loading the lessons. */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { BlockId, LoadedStage, PartQuestion, StageId } from '@/domain/education'
import { STAGES } from '@/education'
import { isRecord } from '@/services/json'
import { OVERVIEW, SUMMARY } from '@/services/lessonText'
import { mergeRecords, mergeSets, mergeValue } from '@/services/merge'
import { askedQuestions, drawTest, isRight, scoreTest } from '@/services/partTest'
import { addResult, emptyTest, mergeTest, readTest, type TestRecord } from '@/services/partTestRecord'
import { isPassed } from '@/services/tasks'

export interface StageRecord {
  /** Steps the learner has ticked: OVERVIEW, substage ids and SUMMARY. Opening a step never ticks it. */
  steps: string[]
  /** Task id -> solved at least once. Tried but not solved = false. */
  tasks: Record<string, boolean>
  quiz: { answers: (number | null)[]; right: number; total: number; passed: boolean } | null
  /** Number of steps that can be ticked; 0 until the lesson has been opened once. */
  parts: number
  /** The learner knows it already and skips the stage. */
  skipped: boolean
  /** How many times the stage was reset: tells a reset from a tick taken off when two tabs are merged. */
  resets: number
}
export type StageState = 'new' | 'started' | 'done' | 'skipped'
/** `failed` = tried, not passed yet. An open attempt comes first: it waits for the learner. */
export type TestState = 'new' | 'open' | 'failed' | 'passed'

const emptyRecord = (): StageRecord => ({
  steps: [],
  tasks: {},
  quiz: null,
  parts: 0,
  skipped: false,
  resets: 0,
})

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
  record.resets = Number(value.resets) || 0
  return record
}

export interface LearningData {
  records: Record<string, StageRecord>
  /** Block id -> the test at the end of this part. */
  tests: Record<string, TestRecord>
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
    tests: Object.fromEntries(
      Object.entries(isRecord(source.tests) ? source.tests : {}).map(([id, test]) => [id, readTest(test)]),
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
    parts: mergeValue(base.parts, a.parts || b.parts, b.parts || a.parts),
    skipped: mergeValue(base.skipped, a.skipped, b.skipped),
    resets: Math.max(a.resets, b.resets),
  }
  const empty = !merged.steps.length && !Object.keys(merged.tasks).length && !merged.quiz && !merged.skipped
  return empty && !(mine && theirs) ? undefined : merged
}

/** Stages that were reset between `before` and `after`. */
export function resetStages(before: unknown, after: unknown): string[] {
  const next = readLearning(after).records
  return Object.entries(readLearning(before).records).flatMap(([id, record]) =>
    next[id]?.resets === record.resets ? [] : [id],
  )
}

/** Progress of two tabs together: nothing learned in one of them is lost, a reset in one of them stays a reset. */
export function mergeLearning(base: unknown, mine: unknown, theirs: unknown): LearningData {
  const [a, b, c] = [readLearning(base), readLearning(mine), readLearning(theirs)]
  // Saved by an app without part tests, which drops what it does not know: that is not a deletion.
  const unaware = !isRecord(theirs) || !isRecord(theirs.tests)
  return {
    records: mergeRecords(a.records, b.records, c.records, mergeStage),
    tests: mergeRecords(a.tests, b.tests, unaware ? a.tests : c.tests, mergeTest),
    lastPlace: mergeValue(a.lastPlace, b.lastPlace, c.lastPlace),
  }
}

export const useLearningStore = defineStore('learning', () => {
  const records = ref<Record<string, StageRecord>>({})
  const tests = ref<Record<string, TestRecord>>({})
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
    return Math.min(1, record.steps.length / record.parts)
  }
  function stateOf(stageId: string): StageState {
    const record = records.value[stageId]
    if (!record) return 'new'
    if (record.skipped) return 'skipped'
    const share = fraction(stageId)
    if (share >= 1) return 'done'
    return share > 0 || record.quiz || Object.keys(record.tasks).length ? 'started' : 'new'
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
    const steps = [OVERVIEW, ...stage.module.substages.map((substage) => substage.id), SUMMARY]
    // The lesson may have changed since the last visit: forget steps and tasks that no longer exist.
    record.steps = record.steps.filter((step) => steps.includes(step))
    const taskIds = new Set(stage.module.tasks.map((task) => task.id))
    record.tasks = Object.fromEntries(Object.entries(record.tasks).filter(([task]) => taskIds.has(task)))
    record.parts = steps.length
    lastPlace.value = { stageId: id, substageId }
  }
  function tickStep(stageId: string, step: string, done: boolean) {
    const record = editRecord(stageId)
    record.steps = record.steps.filter((item) => item !== step)
    if (done) record.steps.push(step)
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
    records.value[stageId] = { ...emptyRecord(), resets: recordOf(stageId).resets + 1 }
  }

  const testOf = (block: BlockId): TestRecord => tests.value[block] ?? emptyTest()
  const editTest = (block: BlockId): TestRecord => {
    tests.value[block] ??= emptyTest()
    return tests.value[block]
  }
  function testStateOf(block: BlockId): TestState {
    const { attempt, passed, taken } = testOf(block)
    if (attempt && !attempt.result) return 'open'
    return passed ? 'passed' : taken ? 'failed' : 'new'
  }
  function startTest(block: BlockId, questions: readonly PartQuestion[]) {
    const test = editTest(block)
    const startedAt = Date.now()
    const id = `${startedAt.toString(36)}-${Math.random().toString(36).slice(2)}`
    const drawn = drawTest({ questions, seen: test.seen, taken: test.taken, seed: id })
    if (drawn.length) test.attempt = { id, startedAt, questions: drawn, result: null }
  }
  function answerTest(block: BlockId, key: string, answer: number) {
    const { attempt } = testOf(block)
    const question = attempt?.questions.find((item) => item.key === key)
    if (question && !attempt?.result) question.answer = answer
  }
  /** Checks the open attempt once all its questions are answered. */
  function finishTest(block: BlockId, questions: readonly PartQuestion[]) {
    const test = editTest(block)
    const { attempt } = test
    if (!attempt || attempt.result) return
    const asked = askedQuestions(attempt.questions, questions)
    if (!asked.length || asked.some(({ answer }) => answer === null)) return
    const at = Date.now()
    const keys = new Set(asked.map(({ question }) => question.key))
    const result = scoreTest(asked)
    test.attempt = {
      ...attempt,
      questions: attempt.questions.filter(({ key }) => keys.has(key)),
      result,
    }
    addResult(test, { id: attempt.id, at, ...result })
    for (const item of asked) test.seen[item.question.key] = { at, right: isRight(item) }
  }

  function reset() {
    // Empty records stay: their counters tell the other tabs that it was a reset.
    for (const id of Object.keys(records.value)) resetStage(id as StageId)
    for (const [id, { resets }] of Object.entries(tests.value))
      tests.value[id] = { ...emptyTest(), resets: resets + 1 }
    lastPlace.value = null
  }

  function serialize() {
    return { records: records.value, tests: tests.value, lastPlace: lastPlace.value }
  }
  function restore(data: unknown) {
    const next = readLearning(data)
    records.value = next.records
    tests.value = next.tests
    lastPlace.value = next.lastPlace
  }

  return {
    records,
    tests,
    lastPlace,
    overall,
    doneCount,
    recordOf,
    fraction,
    stateOf,
    visit,
    tickStep,
    recordTask,
    recordQuiz,
    toggleSkipped,
    resetStage,
    testOf,
    testStateOf,
    startTest,
    answerTest,
    finishTest,
    reset,
    serialize,
    restore,
  }
})
