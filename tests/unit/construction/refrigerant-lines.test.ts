import { describe, expect, it } from 'vitest'
import type { HouseParams } from '@/domain/building'
import type { TubePrimitive, Vec3 } from '@/domain/geometry'
import { build, byId, quantity } from './helpers'

const houses: [string, Partial<HouseParams>][] = [
  ['default', {}],
  ['small', { length: 13, width: 8.6 }],
  ['large', { length: 18, width: 12 }],
  ['long and narrow', { length: 18, width: 8.6 }],
]

const AXES = ['x', 'y', 'z'] as const
const runs = (tube: TubePrimitive): [Vec3, Vec3][] => tube.points.slice(1).map((p, i) => [tube.points[i]!, p])
const length = (tube: TubePrimitive) =>
  runs(tube).reduce((sum, [a, b]) => sum + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), 0)

/** Distance between two runs parallel to the axes: that of their bounding boxes. */
const distance = ([a, b]: [Vec3, Vec3], [c, d]: [Vec3, Vec3]) =>
  Math.hypot(
    ...AXES.map((k) =>
      Math.max(0, Math.min(a[k], b[k]) - Math.max(c[k], d[k]), Math.min(c[k], d[k]) - Math.max(a[k], b[k])),
    ),
  )

describe.each(houses)('refrigerant lines of the %s house', (_name, params) => {
  const model = build(params)
  const pipes = byId(model, 'ac.lines').geometry.filter((g) => g.type === 'tube')
  const units = model.elements.filter((e) => e.id.startsWith('ac.indoor.')).length

  it('are two pipes for each indoor unit, the gas pipe thicker', () => {
    expect(units).toBe(4)
    expect(pipes).toHaveLength(units * 2)
    for (let i = 0; i < pipes.length; i += 2) expect(pipes[i]!.radius).toBeGreaterThan(pipes[i + 1]!.radius)
  })

  it('run along the axes and never touch each other', () => {
    for (const pipe of pipes)
      for (const [a, b] of runs(pipe)) {
        expect(AXES.every((k) => Number.isFinite(a[k]) && Number.isFinite(b[k]))).toBe(true)
        expect(AXES.filter((k) => Math.abs(a[k] - b[k]) > 1e-6)).toHaveLength(1)
      }
    pipes.forEach((pipe, i) => {
      for (const other of pipes.slice(i + 1)) {
        const gap = Math.min(...runs(pipe).flatMap((p) => runs(other).map((q) => distance(p, q))))
        expect(gap).toBeGreaterThan(pipe.radius + other.radius)
      }
    })
  })

  it('end at the back of the outdoor units', () => {
    const backs = byId(model, 'ac.outdoor').geometry.flatMap((g) =>
      g.type === 'box' && g.size.x > 0.5 ? [g.center.z - g.size.z / 2] : [],
    )
    for (const pipe of pipes) expect(pipe.points.at(-1)!.z).toBeCloseTo(backs[0]!, 6)
  })

  it('are bought as metres of the pair, not of both pipes', () => {
    const both = pipes.reduce((sum, pipe) => sum + length(pipe), 0)
    // The two pipes of a pair differ by a few centimetres on the bends.
    expect(Math.abs(quantity(model, 'refrigerant-pipe') - both / 2)).toBeLessThan(0.2)
  })
})
