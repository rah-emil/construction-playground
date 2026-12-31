import { expect, it } from 'vitest'
import { tasks } from '@/education/stages/18-underground-services/tasks'
import { FLOAT_HEAD, SHELL_MASS, uplift } from '@/education/stages/18-underground-services/uplift'
import { blockedDepth, overflowHead } from '@/education/stages/23-flat-roof/water'

it('needs less head when more overflows share the storm', () => {
  expect(overflowHead(1)).toBe(60)
  // Weir law: the same total flow through two equal openings.
  expect(2 * overflowHead(2) ** 1.5).toBeCloseTo(overflowHead(1) ** 1.5)
  expect(blockedDepth(40, 1)).toBe(100)
})

it('lifts an empty pool when ground water rises one metre above its underside', () => {
  expect(SHELL_MASS / 1000).toBeCloseTo(37.08, 2)
  expect(FLOAT_HEAD).toBeCloseTo(1, 1)
  expect(uplift({ groundwater: 0.3, fill: 0 }).factor).toBeLessThan(1)
  expect(uplift({ groundwater: 0.3, fill: 1.5 }).factor).toBeGreaterThan(1.2)
  expect(uplift({ groundwater: 1.7, fill: 0 }).factor).toBe(Infinity)
})

it('does not call the pool drained safely when only the last water keeps it down', () => {
  const task = tasks.find((x) => x.id === 'pool-uplift')
  if (task?.type !== 'parameter') throw new Error('no pool task')
  const run = (groundwater: number, fill: number) =>
    task.compute({ groundwater, fill }, undefined as never).solved
  expect(run(0.8, 0.2)).toBe(false)
  expect(run(0.9, 0.2)).toBe(true)
  expect(run(0.9, 1)).toBe(false)
})
