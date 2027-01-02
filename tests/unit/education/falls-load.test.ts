import { expect, it } from 'vitest'
import { DEFAULT_PARAMS, generateBuilding } from '@/construction'
import { DEFAULT_ENVIRONMENT, resolveEnvironment } from '@/environment'
import theory from '@/education/stages/23-flat-roof/theory.md?raw'
import { overlays } from '@/education/stages/23-flat-roof/scene'

const environment = resolveEnvironment(DEFAULT_ENVIRONMENT)
const model = generateBuilding(DEFAULT_PARAMS, environment)
const element = (id: string) => model.elements.find((item) => item.id === id)!

it('weighs the screed to falls as the lesson says', () => {
  const grid = element('roof.falls').geometry[0]!
  if (grid.type !== 'gridSolid') throw new Error('the screed is a grid')
  const volume = element('roof.falls').takeoff[0]!.quantity
  const area = 14.6 * 9.2
  expect(Math.max(...grid.top) - Math.min(...grid.bottom)).toBeCloseTo(0.155, 3)
  expect(volume / area).toBeCloseTo(0.096, 3)
  expect((volume * 2000) / 1000).toBeCloseTo(25.7, 1)
  expect((element('roof-slab').takeoff[0]!.quantity * 2500) / 1000).toBeCloseTo(72, 0)
  for (const words of ['9,6 см | около 190 кг', '15,5 см | около 310 кг', 'около 26 тонн', 'около 72 тонн'])
    expect(theory).toContain(words)
})

it('sets the guides by the thickness and the fall of the house', () => {
  const grid = element('roof.falls').geometry[0]!
  if (grid.type !== 'gridSolid') throw new Error('the screed is a grid')
  // Farthest point: the middle of a long side. Way to a drain = hypot(6.95, 4.6) = 8.33 m.
  expect(Math.max(...grid.top) - grid.bottom[0]!).toBeCloseTo(0.03 + 0.015 * Math.hypot(6.95, 4.6), 4)
  const items = overlays({ model, environment }).find(({ id }) => id === 'falls-guides')!.items
  const marks = items.filter(({ id }) => id.startsWith('mark-')).map(({ dimension }) => dimension!.text)
  expect(marks).toEqual(['3 см', '6 см', '9 см', '12 см', '15 см'])
})

it('names the same height difference in the scheme of the water', () => {
  const items = overlays({ model, environment }).find(({ id }) => id === 'water-flow')!.items
  expect(items.find(({ id }) => id === 'high')!.label).toBe('Высокая точка: +125 мм к воронке')
})

it('draws only vertical weight, larger in the middle of the roof than at the drains', () => {
  const items = overlays({ model, environment }).find(({ id }) => id === 'falls-load')!.items
  const arrows = items.filter(({ id }) => id.startsWith('weight-')).map(({ arrow }) => arrow!)
  expect(arrows.every(({ from, to }) => from.x === to.x && from.z === to.z && from.y > to.y)).toBe(true)
  const size = arrows.map(({ from, to }) => from.y - to.y)
  expect(size[4]!).toBeGreaterThan(2 * size[0]!)
  const labels = items.map(({ label }) => label)
  expect(labels).toContain('У воронки 60 кг/м²')
  expect(labels).toContain('В середине 270 кг/м²')
})
