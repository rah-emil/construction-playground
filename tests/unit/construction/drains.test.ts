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

  it('leave the kitchen bend inside the middle sleeve, not through its wall', () => {
    const sleeve = byId(model, 'sewer.sleeves').geometry[1]!
    if (sleeve.type !== 'cylinder') throw new Error('The sleeve is not a cylinder')
    const [, a, b] = drains[0] as [Vec3, Vec3, Vec3]
    // The corner at b is rounded, so the pipe is a little lower than this line and never higher.
    const above = (z: number) => (z < b.z ? ((b.z - z) / (b.z - a.z)) * (a.y - b.y) : 0)
    expect(above(sleeve.from.z) + 0.055).toBeLessThan(sleeve.radius)
  })

  // A strip foundation is deeper than the trunk: there the pipes do cross it.
  it.each(['raft', 'pad', 'pile'] as const)('keep clear of the ribs of a %s foundation', (foundation) => {
    const house = build({ ...params, foundation })
    const ribs = byId(house, 'foundation.beams').geometry.flatMap((g) => (g.type === 'box' ? [g] : []))
    expect(ribs.length).toBeGreaterThan(0)
    const hits = byId(house, 'sewer.under-slab').geometry.flatMap((g) =>
      g.type !== 'tube'
        ? []
        : g.points.slice(1).flatMap((end, i) => {
            const start = g.points[i]!
            const step = minus(end, start)
            const count = Math.ceil(size(step) / 0.02)
            return Array.from({ length: count + 1 }, (_, k) => k / count)
              .map((t) => ({ x: start.x + step.x * t, y: start.y + step.y * t, z: start.z + step.z * t }))
              .filter((p) =>
                ribs.some((r) => {
                  const gap = (axis: 'x' | 'y' | 'z') =>
                    Math.max(0, Math.abs(p[axis] - r.center[axis]) - r.size[axis] / 2)
                  return Math.hypot(gap('x'), gap('y'), gap('z')) < g.radius
                }),
              )
          }),
    )
    expect(hits).toEqual([])
  })
})
