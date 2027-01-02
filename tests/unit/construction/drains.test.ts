import { describe, expect, it } from 'vitest'
import type { HouseParams } from '@/domain/building'
import type { Vec3 } from '@/domain/geometry'
import { build, byId } from './helpers'

const houses: [string, Partial<HouseParams>][] = [
  ['default', {}],
  ['small', { length: 13, width: 8.6 }],
  ['large', { length: 18, width: 12 }],
  ['long and narrow', { length: 18, width: 8.6 }],
]

const minus = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z })
const size = (a: Vec3) => Math.hypot(a.x, a.y, a.z)
const angle = (a: Vec3, b: Vec3) =>
  (Math.acos((a.x * b.x + a.y * b.y + a.z * b.z) / size(a) / size(b)) * 180) / Math.PI

describe.each(houses)('drains under the slab of the %s house', (_name, params) => {
  const model = build(params)
  const drains = byId(model, 'sewer.under-slab').geometry.flatMap((g) =>
    g.type === 'tube' ? [g.points] : [],
  )
  const steps = drains.map((points) => points.slice(1).map((p, i) => minus(p, points[i]!)))

  it('never turn more than 45° in one bend', () => {
    expect(drains).toHaveLength(5)
    for (const pipe of steps)
      for (const [i, step] of pipe.slice(1).entries())
        expect(angle(pipe[i]!, step)).toBeLessThanOrEqual(45.01)
  })

  it('have 25 cm between the two bends at the foot of each drop', () => {
    for (const [down, between] of steps) {
      expect(down).toMatchObject({ x: 0, z: 0 })
      expect(size(between!)).toBeCloseTo(0.25, 6)
    }
  })

  it('fall 2 % after the bends and end on the axis of the trunk', () => {
    const [start, end] = drains[0]!.slice(-2) as [Vec3, Vec3]
    for (const pipe of steps)
      for (const s of pipe.slice(2)) expect(-s.y / Math.hypot(s.x, s.z)).toBeCloseTo(0.02, 6)
    for (const points of drains.slice(1)) {
      const join = points.at(-1)!
      expect(join.x).toBeCloseTo(start.x, 6)
      expect(join.y).toBeCloseTo(start.y + ((end.y - start.y) * (join.z - start.z)) / (end.z - start.z), 6)
    }
  })
})
