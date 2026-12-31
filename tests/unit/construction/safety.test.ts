import { describe, expect, it } from 'vitest'
import { elementsAt, OPERATIONS, operationIndex, validateModel } from '@/construction'
import type { BoxPrimitive, TubePrimitive } from '@/domain/geometry'
import { PLOT } from '@/construction/params'
import { build, byId, quantity } from './helpers'

const from = operationIndex('slab.formwork')

describe('edge of the roof', () => {
  it('has a guard from the first step on the deck to the last work on the roof', () => {
    const model = build()
    for (const { id } of OPERATIONS.slice(from, operationIndex('solar.pv') + 1)) {
      const now = elementsAt(model, { operation: id }).map((e) => e.id)
      const guards = now.filter((e) => e === 'slab.edge-guard' || e === 'scaffold.guard-rail')
      expect(guards, id).toHaveLength(1)
    }
    const after = elementsAt(model, { operation: 'fac.scaffold-down' }).map((e) => e.id)
    expect(after.filter((e) => e.startsWith('scaffold.'))).toEqual([])
  })

  it('keeps the scaffold for the whole facade', () => {
    expect(operationIndex('fac.scaffold-down')).toBeGreaterThan(operationIndex('fac.finish'))
  })
})

const sizes = [13, 15, 16.2, 17, 18].flatMap((length) => [8.6, 9.6, 12].map((width) => ({ length, width })))

describe.each(sizes)('soakaways of a $length x $width house', (size) => {
  it.each([0, 3, 15, 35])('slope %d: 5 m from the house, in the plot, under the ground', (slope) => {
    const model = build({ ...size, pool: true }, { slope })
    const pits = byId(model, 'rain.soakaways').geometry as BoxPrimitive[]
    expect(pits).toHaveLength(2)
    const ground = (z: number) => -0.3 + Math.tan((slope * Math.PI) / 180) * (z - size.width / 2)
    for (const { center: c, size: s } of pits) {
      const dx = Math.max(-(c.x + s.x / 2), c.x - s.x / 2 - size.length, 0)
      const dz = Math.max(-(c.z + s.z / 2), c.z - s.z / 2 - size.width, 0)
      expect(Math.hypot(dx, dz)).toBeGreaterThanOrEqual(5)
      expect(c.x - s.x / 2).toBeGreaterThanOrEqual(PLOT.x0 + 0.5 - 1e-9)
      expect(c.x + s.x / 2).toBeLessThanOrEqual(PLOT.x1 - 0.5 + 1e-9)
      expect(c.z - s.z / 2).toBeGreaterThan(PLOT.z0 + 0.5)
      // The parking starts north of the house, the pool ends at x = 9.2.
      expect(c.z + s.z / 2).toBeLessThan(size.width)
      expect(c.x < 0 || c.x > 9.7).toBe(true)
      if (slope <= 3) expect(c.y + s.y / 2).toBeLessThan(ground(c.z - s.z / 2) - 0.2)
    }
    for (const pipe of byId(model, 'rain.downpipes').geometry as TubePrimitive[])
      pipe.points.slice(1).forEach((p, i) => expect(p.y).toBeLessThanOrEqual(pipe.points[i]!.y + 1e-9))
    expect(validateModel(model).filter((i) => i.id.startsWith('rain.'))).toEqual([])
  })
})

it('measures the pipes to the soakaways', () => {
  const model = build()
  const drawn = (byId(model, 'rain.downpipes').geometry as TubePrimitive[]).reduce(
    (sum, { points }) =>
      points.slice(1).reduce((s, p, i) => {
        const q = points[i]!
        return s + Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)
      }, sum),
    0,
  )
  expect(quantity(model, 'pvc-sewer-pipe', 'rain.downpipes')).toBeCloseTo(drawn, 6)
})
