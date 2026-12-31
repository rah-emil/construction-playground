import { describe, expect, it } from 'vitest'
import { hoopPoints } from '@/construction/elements/rebar'
import { build } from './helpers'
import type { Vec3 } from '@/domain/geometry'

const minus = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z })
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z
const clamp = (value: number) => Math.min(1, Math.max(0, value))

/** Shortest distance between two segments. */
function distance(p1: Vec3, q1: Vec3, p2: Vec3, q2: Vec3): number {
  const [d1, d2, r] = [minus(q1, p1), minus(q2, p2), minus(p1, p2)]
  const [a, b, c, e, f] = [dot(d1, d1), dot(d1, d2), dot(d1, r), dot(d2, d2), dot(d2, r)]
  const den = a * e - b * b
  let s = den > 1e-12 ? clamp((b * f - c * e) / den) : 0
  let t = (b * s + f) / e
  if (t < 0) [s, t] = [clamp(-c / a), 0]
  else if (t > 1) [s, t] = [clamp((b - c) / a), 1]
  const gap = minus(
    { x: p1.x + d1.x * s, y: p1.y + d1.y * s, z: p1.z + d1.z * s },
    { x: p2.x + d2.x * t, y: p2.y + d2.y * t, z: p2.z + d2.z * t },
  )
  return Math.sqrt(dot(gap, gap))
}

interface Piece {
  owner: string
  bar: number
  part: number
  radius: number
  from: Vec3
  to: Vec3
}

const AXES = ['x', 'y', 'z'] as const
const far = (a: Piece, b: Piece) =>
  AXES.some(
    (axis) =>
      Math.min(a.from[axis], a.to[axis]) - 0.03 > Math.max(b.from[axis], b.to[axis]) ||
      Math.min(b.from[axis], b.to[axis]) - 0.03 > Math.max(a.from[axis], a.to[axis]),
  )

describe('steel of the frame corner', () => {
  it.each([3.3, 4])('has no two bars in one place, storey %s m', (storeyHeight) => {
    const pieces: Piece[] = build({ storeyHeight })
      .elements.filter(({ id }) => /^rebar\.(column|beam|roof-slab)/.test(id))
      .flatMap(({ id, geometry }) =>
        geometry.flatMap((g, bar): Piece[] => {
          if (g.type === 'cylinder')
            return [{ owner: id, bar, part: 0, radius: g.radius, from: g.from, to: g.to }]
          if (g.type !== 'tube') return []
          return g.points
            .slice(1)
            .map((to, part) => ({ owner: id, bar, part, radius: g.radius, from: g.points[part]!, to }))
        }),
      )
      .filter(({ from, to }) => Math.min(from.x, to.x) < 5.3 && Math.min(from.z, to.z) < 1)
    expect(pieces.length).toBeGreaterThan(500)
    // The lower slab mesh is a plain grid: on site its bars are moved aside around vertical steel.
    const lowerMesh = ({ owner, from }: Piece) => owner === 'rebar.roof-slab' && from.y < storeyHeight - 0.1
    const clashes = new Set<string>()
    pieces.forEach((a, i) => {
      for (const b of pieces.slice(i + 1)) {
        if (a.owner === b.owner && a.bar === b.bar && Math.abs(a.part - b.part) < 2) continue
        if (lowerMesh(a) || lowerMesh(b) || far(a, b)) continue
        if (distance(a.from, a.to, b.from, b.to) < a.radius + b.radius - 0.0005)
          clashes.add(`${a.owner} × ${b.owner}`)
      }
    })
    expect([...clashes]).toEqual([])
  })
  it('keeps every hoop level except beside its hook', () => {
    const points = hoopPoints((a, b, c) => ({ x: a, y: c, z: b }), 0.22, 0.22, 0.008)
    const corner = points[2]!
    const raised = points.filter((p) => p.y !== corner.y)
    expect(raised.length).toBeGreaterThan(0)
    for (const p of points.slice(3, 7)) expect(p.y).toBe(corner.y)
  })
})
