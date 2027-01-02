import { expect, it } from 'vitest'
import { DEFAULT_PARAMS, generateBuilding } from '@/construction'
import type { HouseParams } from '@/domain/building'
import { tasks } from '@/education/stages/02-building-physics/tasks'
import { DEFAULT_ENVIRONMENT, resolveEnvironment } from '@/environment'

const environment = resolveEnvironment(DEFAULT_ENVIRONMENT)
const task = tasks.find((item) => item.id === 'dry-corner')!
if (task.type !== 'parameter') throw new Error('no task of the dry corner')
const { compute, controls } = task
const contextOf = (params: Partial<HouseParams> = {}) => ({
  model: generateBuilding({ ...DEFAULT_PARAMS, ...params }, environment),
  environment,
})
const house = contextOf()
const run = (thickness: number, humidity: number, outside: number, context = house) =>
  compute({ thickness, humidity, outside }, context)

it('blames the humidity when no insulation can reach the goal', () => {
  const { outputs, solved, feedback } = run(15, 85, 3)
  // By hand: R = 0.13 + 0.3 / 2 + 0.15 / 0.038 + 0.04 = 4.267; 20 − 17 / 4.267 × 0.13 = 19.48.
  expect(outputs[1]!.value).toBeCloseTo(19.5, 1)
  expect(outputs[2]!.value).toBeCloseTo(17.4, 1)
  expect(solved).toBe(false)
  expect(feedback).toContain('Причина во влажности')
  expect(feedback).toContain('20,4 °C')
  expect(feedback).not.toContain('Добавьте утеплителя')
})

it('says that the slider has ended when more insulation would be needed', () => {
  const { solved, feedback } = run(15, 80, -10)
  expect(solved).toBe(false)
  expect(feedback).toContain('а это конец ползунка, дадут только 19,1 °C')
  expect(run(15, 80, 3).solved).toBe(true)
})

it('warns about damp air also when the goal is reached', () => {
  expect(run(9, 75, 3).feedback).toContain('всё ещё многовато')
  expect(run(9, 60, 3).feedback).toContain('всё ещё многовато')
  expect(run(9, 55, 3).feedback).toContain('Попробуйте поднять влажность')
})

it('names both causes when the wall is bare and the air is damp', () => {
  const { feedback } = run(0, 85, 3)
  expect(feedback).toContain('сразу две вещи')
  expect(feedback).toContain('и добавьте утеплителя')
  expect(run(2, 75, -10).feedback).toContain('остыла до точки росы')
})

const houses = (['hollow-clay', 'aac', 'concrete-block'] as const).flatMap((wallBlock) =>
  (['eps', 'xps', 'mineral-wool'] as const).map((wallInsulation) => ({ wallBlock, wallInsulation })),
)
it.each(houses)('never gives dead-end advice: $wallBlock, $wallInsulation', (params) => {
  const context = contextOf(params)
  const range = (id: string) => {
    const { min, max, step } = controls.find((control) => control.id === id)!
    return Array.from({ length: (max - min) / step + 1 }, (_, index) => min + index * step)
  }
  for (const outside of range('outside')) {
    const solves = (thickness: number, humidity: number) => run(thickness, humidity, outside, context).solved
    for (const humidity of range('humidity'))
      for (const thickness of range('thickness')) {
        const where = `${thickness} cm, ${humidity} %, ${outside} °C`
        const { solved, feedback } = run(thickness, humidity, outside, context)
        if (solved) continue
        const more = range('thickness').some((value) => value > thickness && solves(value, humidity))
        const drier = range('humidity').some((value) => value < humidity && solves(thickness, value))
        expect(feedback, where).toMatch(/Добавьте утеплителя|Уменьшите влажность/)
        if (feedback.includes('Добавьте утеплителя')) expect(more, where).toBe(true)
        if (feedback.includes('или уменьшите влажность')) expect(drier, where).toBe(true)
        if (feedback.includes('Уменьшите влажность')) {
          expect(more, where).toBe(false)
          expect(feedback.includes('и добавьте утеплителя'), where).toBe(!drier)
          expect(solves(15, 55), where).toBe(true)
        }
        if (feedback.includes('Причина во влажности')) expect(drier, where).toBe(true)
        const [, needed, got] = feedback.match(/нужно ([\d,]+) °C.*(?:на ней|дадут только) ([\d,]+) °C/) ?? []
        if (got) expect(got, where).not.toBe(needed)
      }
  }
})
