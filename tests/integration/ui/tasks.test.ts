import { describe, expect, it } from 'vitest'
import type { CalculationTask, QuizQuestion, SceneContext, SortTask } from '@/domain/education'
import { formatDelta, parseNumber, plural } from '@/services/format'
import { matchesSearch } from '@/services/search'
import { sunForHouse, sunPosition } from '@/services/sun'
import {
  checkCalculation,
  checkOrder,
  checkSort,
  matchesTarget,
  moveItem,
  scoreQuiz,
  shuffle,
} from '@/services/tasks'
import { ORDER_TASK } from './helpers'

const context = {} as SceneContext

describe('tasks', () => {
  it('never deals an already solved order', () => {
    const items = [1, 2, 3]
    for (let seed = 0; seed < 200; seed++) {
      const dealt = shuffle(items, String(seed))
      expect(dealt).not.toEqual(items)
      expect([...dealt].sort()).toEqual(items)
    }
    expect(shuffle(items, 'x')).toEqual(shuffle(items, 'x'))
  })

  it('checks the order and names wrong places', () => {
    expect(checkOrder(ORDER_TASK, ['a', 'b', 'c', 'd']).solved).toBe(true)
    expect(checkOrder(ORDER_TASK, ['b', 'a', 'c', 'd'])).toEqual({
      correct: [false, false, true, true],
      solved: false,
    })
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a'])
    expect(moveItem(['a', 'b'], 0, 5)).toEqual(['a', 'b'])
  })

  it('checks sorting', () => {
    const task: SortTask = {
      type: 'sort',
      id: 's',
      title: '',
      intro: '',
      buckets: [],
      items: [
        { id: 'x', label: '', bucketId: '1', why: '' },
        { id: 'y', label: '', bucketId: '2', why: '' },
      ],
    }
    expect(checkSort(task, { x: '1', y: '2' }).solved).toBe(true)
    expect(checkSort(task, { x: '1' })).toEqual({ correct: { x: true, y: false }, solved: false })
  })

  it('accepts a comma and an absolute tolerance', () => {
    const task: CalculationTask = {
      type: 'calculation',
      id: 'c',
      title: '',
      intro: '',
      givens: () => [],
      answer: () => ({ value: 43.2, unit: 'м³', tolerance: 0.5, solution: '' }),
    }
    expect(checkCalculation(task, '43,7', context).solved).toBe(true)
    expect(checkCalculation(task, '43.8', context).solved).toBe(false)
    expect(checkCalculation(task, 'много', context)).toMatchObject({ value: null, solved: false })
  })

  it('matches an element by every given condition', () => {
    const column = { id: 'column.A1', kind: 'column', layer: 'frame' } as Parameters<typeof matchesTarget>[0]
    expect(matchesTarget(column, { kind: 'column' })).toBe(true)
    expect(matchesTarget(column, { kind: 'column', idPrefix: 'column.B' })).toBe(false)
  })

  it('passes the quiz from two thirds', () => {
    const question = { correct: 0 } as QuizQuestion
    expect(scoreQuiz([question, question, question], [0, 0, 1])).toEqual({ right: 2, total: 3, passed: true })
    expect(scoreQuiz([question, question, question], [0, 1, null]).passed).toBe(false)
    expect(scoreQuiz([], []).passed).toBe(false)
  })
})

describe('helpers', () => {
  it('reads and writes numbers the Russian way', () => {
    expect(parseNumber(' 1 250,5 ')).toBe(1250.5)
    expect(parseNumber('−3')).toBe(-3)
    expect(parseNumber('1,2,3')).toBeNull()
    expect(formatDelta(-0.001)).toBe('±0')
    expect([1, 3, 11, 22].map((n) => plural(n, 'этап', 'этапа', 'этапов'))).toEqual([
      'этап',
      'этапа',
      'этапов',
      'этапа',
    ])
  })

  it('searches in both languages', () => {
    expect(matchesSearch('чёрн', 'Черный щебень')).toBe(true)
    expect(matchesSearch('rebar b5', 'Арматура', 'Rebar B500')).toBe(true)
    expect(matchesSearch('бетон', 'Песок')).toBe(false)
  })

  it('puts the noon sun in the south at the known height', () => {
    const noon = sunPosition(6, 12)
    expect(noon.azimuth).toBeCloseTo(180)
    // 90 - 34.7 + 23.4
    expect(noon.altitude).toBeCloseTo(78.7, 0)
    expect(sunPosition(12, 12).altitude).toBeCloseTo(31.9, 0)
    expect(sunPosition(6, 8).azimuth).toBeLessThan(180)
    expect(sunForHouse(6, 12, 90).azimuth).toBeCloseTo(90)
  })
})
