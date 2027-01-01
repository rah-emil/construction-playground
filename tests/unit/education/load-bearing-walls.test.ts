import { describe, expect, it } from 'vitest'
import { DEFAULT_PARAMS, generateBuilding } from '@/construction'
import { DEFAULT_ENVIRONMENT, resolveEnvironment } from '@/environment'
import theory from '@/education/stages/01-house-overview/theory.md?raw'

/** The worked example of 01-house-overview/skeleton: one storey, uncracked concrete, rigid base. Units: kN, m. */
const E = 30e6
const G = E / 2.4
const h = 3

describe('worked example of a reinforced concrete wall', () => {
  const wall = { length: 2, thickness: 0.25 }
  const wallInertia = (wall.thickness * wall.length ** 3) / 12
  const columnInertia = 0.3 ** 4 / 12
  const wallStiffness = 1 / (h ** 3 / (3 * E * wallInertia) + (1.2 * h) / (G * wall.length * wall.thickness))
  const columnStiffness = (12 * E * columnInertia) / h ** 3

  it('compares the wall with a column by sway, not by moment of inertia', () => {
    expect(wallInertia / columnInertia).toBeCloseTo(246.9, 1)
    expect(wallStiffness / columnStiffness).toBeCloseTo(46.8, 1)
    expect(theory).toContain('примерно как 45 колонн')
  })

  it('shares 50 t between 12 columns and two walls', () => {
    const force = 200 * ((0.25 * 1.2 * 2.5) / 3)
    const shares = 12 + 2 * 45
    expect(force).toBeCloseTo(50, 6)
    expect(force / 12).toBeCloseTo(4.17, 2)
    expect(force / shares).toBeCloseTo(0.49, 2)
    expect((force * 45) / shares).toBeCloseTo(22.06, 2)
    expect((12 * force) / shares + (2 * 45 * force) / shares).toBeCloseTo(force, 6)
    expect((22 * h) / wall.length).toBe(33)
  })
})

describe('brick or concrete wall, 21-masonry-walls/materials', () => {
  it('adds up the prices of one list', () => {
    const concrete = (perCubicMetre: number, formwork: number) =>
      0.2 * perCubicMetre + 2 * formwork + 0.2 * 80 * 0.72
    expect(concrete(85, 8)).toBeCloseTo(44.5, 1)
    expect(concrete(90, 15)).toBeCloseTo(59.5, 1)
    expect(45 / 35).toBeCloseTo(1.3, 1)
    expect(60 / 35).toBeCloseTo(1.7, 1)
  })

  it('takes the wall area from the model', () => {
    const model = generateBuilding(DEFAULT_PARAMS, resolveEnvironment(DEFAULT_ENVIRONMENT))
    const area = model.elements
      .filter((element) => /^walls\.(first-course|to-)/.test(element.addedBy))
      .flatMap((element) => element.takeoff)
      .filter((line) => line.itemId === 'work-masonry')
      .reduce((sum, line) => sum + line.quantity, 0)
    expect(area).toBeCloseTo(88, 0)
    expect((25 * area) / (800 * model.metrics.grossArea)).toBeLessThan(0.02)
  })
})
