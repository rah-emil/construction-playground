import type { Room } from '@/domain/building'
import type { Primitive, Vec3 } from '@/domain/geometry'
import type { BuildContext } from '../context'
import { rect, rectArea, type Rect } from '../elements/rects'
import { tube, v3 } from '../elements/shapes'
import { columnNibs, facingPoint, type Side } from '../plan'
import type { Spot } from './layout'

/** Distance of a ceiling run from the wall or from a column that sticks out of it, m. */
const CLEAR = 0.1
const R = 0.0055
/** Depth of the vertical chase in front of the masonry, inside the plaster, m. */
const CHASE = 0.008

/** Rectangle above the ceiling that keeps clear of walls and columns: cables run along it, parallel to the walls. */
function ringOf(ctx: BuildContext, room: Room, inset: number): Rect {
  const deepest: Record<Side, number> = { west: 0, east: 0, south: 0, north: 0 }
  for (const nib of columnNibs(ctx.plan, room)) {
    const depth: Record<Side, number> = {
      west: nib.u1 - room.x0,
      east: room.x1 - nib.u0,
      south: nib.v1 - room.z0,
      north: room.z1 - nib.v0,
    }
    // A column belongs to the wall it sticks out of least; in a corner that keeps it clear of both runs.
    const side = (Object.keys(depth) as Side[]).reduce((a, b) => (depth[b] < depth[a] ? b : a))
    deepest[side] = Math.max(deepest[side], depth[side])
  }
  const d = CLEAR + inset
  return rect(
    room.x0 + deepest.west + d,
    room.z0 + deepest.south + d,
    room.x1 - deepest.east - d,
    room.z1 - deepest.north - d,
  )
}

/** Position along the ring, counted from its south-west corner to the east, north, west and back. */
function along(r: Rect, side: Side, u: number): number {
  const w = r.u1 - r.u0
  const h = r.v1 - r.v0
  const x = Math.min(w, Math.max(0, u - r.u0))
  const z = Math.min(h, Math.max(0, u - r.v0))
  return { south: x, east: w + z, north: 2 * w + h - x, west: 2 * (w + h) - z }[side]
}

function ringPoint(r: Rect, t: number): [number, number] {
  const w = r.u1 - r.u0
  const h = r.v1 - r.v0
  const p = ((t % (2 * (w + h))) + 2 * (w + h)) % (2 * (w + h))
  if (p <= w) return [r.u0 + p, r.v0]
  if (p <= w + h) return [r.u1, r.v0 + p - w]
  if (p <= 2 * w + h) return [r.u1 - (p - w - h), r.v1]
  return [r.u0, r.v1 - (p - 2 * w - h)]
}

/** Run along the ring from one position by a signed distance, with all corners on the way. */
function ringRun(r: Rect, from: number, distance: number, y: number): Vec3[] {
  const w = r.u1 - r.u0
  const h = r.v1 - r.v0
  const total = 2 * (w + h)
  const corners = [-1, 0, 1, 2].flatMap((k) => [0, w, w + h, 2 * w + h].map((c) => c + k * total))
  const to = from + distance
  const between = corners
    .filter((c) => c > Math.min(from, to) + 1e-6 && c < Math.max(from, to) - 1e-6)
    .sort((a, b) => (distance > 0 ? a - b : b - a))
  return [from, ...between, to].map((t) => {
    const [x, z] = ringPoint(r, t)
    return v3(x, y, z)
  })
}

export interface Drop {
  spot: Spot
  /** Height of the device. */
  y: number
}

/** The side of a room where its cables come in from the corridor, and the position on it. */
export function roomEntry(room: Room, corridor: Room, start: Vec3): { side: Side; u: number } {
  if (room.x0 >= corridor.x1) return { side: 'west', u: start.z }
  // The lines of the corridor itself go to its south side: the lines of the other rooms pass on the north.
  return { side: room.z0 >= corridor.z1 || room.id === corridor.id ? 'south' : 'north', u: start.x }
}

/**
 * Cables of one group: from the corridor into the room, along its walls above the ceiling in both directions, then
 * square to the wall and straight down to every device. No part is diagonal.
 */
export function wallGroup(
  ctx: BuildContext,
  room: Room,
  entry: { side: Side; u: number },
  start: Vec3,
  drops: Drop[],
  inset = 0,
): Primitive[] {
  if (!drops.length) return []
  const ring = ringOf(ctx, room, inset)
  if (rectArea(ring) <= 0) return []
  const total = 2 * (ring.u1 - ring.u0 + ring.v1 - ring.v0)
  const from = along(ring, entry.side, entry.u)
  const [ex, ez] = ringPoint(ring, from)
  // The longest part of the ring without devices stays empty.
  const stops = drops
    .map((d) => (along(ring, d.spot.side.side, d.spot.u) - from + total) % total)
    .sort((a, b) => a - b)
  const ends = [0, ...stops, total]
  let gap = 0
  for (let i = 1; i + 1 < ends.length; i++) if (ends[i + 1]! - ends[i]! > ends[gap + 1]! - ends[gap]!) gap = i
  const runs = [ends[gap]!, ends[gap + 1]! - total].filter((d) => Math.abs(d) > 1e-6)
  const enter = [start, v3(ex, start.y, start.z), v3(ex, start.y, ez)].filter(
    (p, i, all) => i === 0 || Math.hypot(p.x - all[i - 1]!.x, p.z - all[i - 1]!.z) > 1e-6,
  )
  return [
    ...(enter.length > 1 ? [tube(enter, R)] : []),
    ...runs.map((d) => tube(ringRun(ring, from, d, start.y), R)),
    ...drops.map(({ spot, y }) => {
      const [x, z] = ringPoint(ring, along(ring, spot.side.side, spot.u))
      const wall = facingPoint(spot.side, spot.u, start.y, CHASE)
      // A device closer to the corner than the run needs one more bend.
      const bend = spot.side.axis === 'x' ? v3(wall.x, start.y, z) : v3(x, start.y, wall.z)
      const bent = Math.hypot(bend.x - x, bend.z - z) > 1e-6
      return tube([v3(x, start.y, z), ...(bent ? [bend] : []), wall, { ...wall, y }], R)
    }),
  ]
}

/** Ceiling lights: one run along the first row and square branches to the other rows. */
export function lightGroup(
  entry: { side: Side; u: number },
  start: Vec3,
  lights: { x: number; z: number }[],
): Primitive[] {
  const y = start.y
  const xs = [...new Set(lights.map((l) => l.x))].sort((a, b) => a - b)
  const zs = [...new Set(lights.map((l) => l.z))].sort(
    (a, b) => Math.abs(a - start.z) - Math.abs(b - start.z),
  )
  const row = zs[0]!
  const last = zs[zs.length - 1]!
  const joint = entry.side === 'west' ? xs[0]! : start.x
  const points = [start, v3(joint, y, start.z), v3(joint, y, row)]
  const from = Math.min(joint, xs[0]!)
  const to = Math.max(joint, xs[xs.length - 1]!)
  return [
    tube(
      points.filter((p, i) => i === 0 || Math.hypot(p.x - points[i - 1]!.x, p.z - points[i - 1]!.z) > 1e-6),
      R,
    ),
    ...(to - from > 1e-6 ? [tube([v3(from, y, row), v3(to, y, row)], R)] : []),
    ...(Math.abs(last - row) > 1e-6 ? xs.map((x) => tube([v3(x, y, row), v3(x, y, last)], R)) : []),
  ].filter((t) => t.points.length > 1)
}
