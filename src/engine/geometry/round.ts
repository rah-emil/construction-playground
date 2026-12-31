import type { CylinderPrimitive, SpherePrimitive, TubePrimitive, Vec3 } from '@/domain/geometry'
import { NO_EDGE, type EdgeDistances, type MeshWriter, type Triple } from './writer'

/** Bars and pipes are drawn by the hundred, so thin ones get few sides. */
export function sidesFor(radius: number): number {
  if (radius < 0.02) return 6
  if (radius < 0.06) return 10
  if (radius < 0.2) return 18
  return 32
}

/** Below this radius edge lines only add noise. */
const EDGE_RADIUS = 0.04

const sub = (a: Triple, b: Triple): Triple => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a: Triple, b: Triple, k = 1): Triple => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const dot = (a: Triple, b: Triple): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Triple, b: Triple): Triple => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const length = (a: Triple): number => Math.hypot(a[0], a[1], a[2])
const unit = (a: Triple): Triple => {
  const l = length(a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
const triple = (p: Vec3): Triple => [p.x, p.y, p.z]

function perpendicular(direction: Triple): Triple {
  const helper: Triple = Math.abs(direction[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
  return unit(cross(helper, direction))
}

function writeCap(
  writer: MeshWriter,
  centre: Triple,
  normal: Triple,
  a: Triple,
  b: Triple,
  radius: number,
  sides: number,
): void {
  if (radius < 1e-6) return
  const edged = radius >= EDGE_RADIUS
  const edge = (d: number): EdgeDistances => [edged ? d : NO_EDGE, NO_EDGE, NO_EDGE, NO_EDGE]
  const middle = writer.vertex(centre, normal, 0, 0, edge(radius))
  const rim: number[] = []
  for (let i = 0; i < sides; i++) {
    const t = (i / sides) * Math.PI * 2
    const c = Math.cos(t) * radius
    const s = Math.sin(t) * radius
    rim.push(writer.vertex(add(add(centre, a, c), b, s), normal, c, s, edge(0)))
  }
  for (let i = 0; i < sides; i++) writer.triangle(middle, rim[i]!, rim[(i + 1) % sides]!)
}

export function writeCylinder(writer: MeshWriter, cylinder: CylinderPrimitive): void {
  const from = triple(cylinder.from)
  const to = triple(cylinder.to)
  const axis = sub(to, from)
  const height = length(axis)
  if (height < 1e-6) return
  const direction = unit(axis)
  const r0 = cylinder.radius
  const r1 = cylinder.radiusTo ?? r0
  const sides = sidesFor(Math.max(r0, r1))
  const a = perpendicular(direction)
  const b = cross(direction, a)
  const edged = Math.max(r0, r1) >= EDGE_RADIUS
  // Slanted normal of a cone.
  const slope = (r0 - r1) / height
  const rings: number[][] = [[], []]
  for (let end = 0; end < 2; end++) {
    const centre = end === 0 ? from : to
    const radius = end === 0 ? r0 : r1
    for (let i = 0; i <= sides; i++) {
      const t = (i / sides) * Math.PI * 2
      const radial = add([a[0] * Math.cos(t), a[1] * Math.cos(t), a[2] * Math.cos(t)], b, Math.sin(t))
      rings[end]!.push(
        writer.vertex(
          add(centre, radial, radius),
          unit(add(radial, direction, slope)),
          end * height,
          (i / sides) * Math.PI * 2 * Math.max(r0, r1),
          edged ? [NO_EDGE, NO_EDGE, end * height, (1 - end) * height] : undefined,
        ),
      )
    }
  }
  for (let i = 0; i < sides; i++) {
    writer.quad(rings[0]![i]!, rings[0]![i + 1]!, rings[1]![i + 1]!, rings[1]![i]!)
  }
  writeCap(writer, from, [-direction[0], -direction[1], -direction[2]], a, b, r0, sides)
  writeCap(writer, to, direction, a, b, r1, sides)
}

/** Replaces sharp corners by short arcs, like the elbow fittings of real pipes. */
function roundCorners(points: Triple[], radius: number): Triple[] {
  const result: Triple[] = [points[0]!]
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i]!
    const before = sub(points[i - 1]!, p)
    const after = sub(points[i + 1]!, p)
    const cosine = dot(unit(before), unit(after))
    const turn = Math.PI - Math.acos(Math.max(-1, Math.min(1, cosine)))
    if (turn < 0.12) {
      result.push(p)
      continue
    }
    const reach = Math.min(
      radius * 2.2 * Math.tan(Math.min(turn, 2.4) / 2),
      length(before) * 0.45,
      length(after) * 0.45,
    )
    const start = add(p, unit(before), reach)
    const end = add(p, unit(after), reach)
    const steps = Math.max(2, Math.ceil(turn / 0.4))
    for (let s = 0; s <= steps; s++) {
      const t = s / steps
      // Quadratic Bezier with the corner as its control point.
      const q = add(add([0, 0, 0], start, (1 - t) * (1 - t)), p, 2 * t * (1 - t))
      result.push(add(q, end, t * t))
    }
  }
  result.push(points[points.length - 1]!)
  return result
}

export function writeTube(writer: MeshWriter, tube: TubePrimitive): void {
  const source: Triple[] = []
  for (const point of tube.points) {
    const p = triple(point)
    const last = source[source.length - 1]
    if (!last || length(sub(p, last)) > 1e-5) source.push(p)
  }
  if (source.length < 2) return
  const { radius } = tube
  const points = source.length > 2 ? roundCorners(source, radius) : source
  const sides = sidesFor(radius)
  const count = points.length

  let side = perpendicular(unit(sub(points[1]!, points[0]!)))
  let travelled = 0
  let previous: number[] = []
  let first: { a: Triple; b: Triple } | undefined
  let frame = { a: side, b: side }
  for (let i = 0; i < count; i++) {
    const into = unit(sub(points[i]!, points[Math.max(0, i - 1)]!))
    const out = unit(sub(points[Math.min(count - 1, i + 1)]!, points[i]!))
    const tangent = i === 0 ? out : i === count - 1 ? into : unit(add(into, out))
    // Parallel transport: carry the previous side vector along, so the pipe never twists.
    side = unit(add(side, tangent, -dot(side, tangent)))
    const up = cross(tangent, side)
    frame = { a: side, b: up }
    first ??= frame
    if (i > 0) travelled += length(sub(points[i]!, points[i - 1]!))
    // Mitre: stretch the ring in the plane of the turn to keep the pipe diameter.
    const half = Math.max(0.5, dot(tangent, i === 0 ? out : into))
    const bend = i > 0 && i < count - 1 ? sub(out, into) : ([0, 0, 0] as Triple)
    const bendAxis = length(bend) > 1e-6 ? unit(bend) : undefined
    const ring: number[] = []
    for (let k = 0; k <= sides; k++) {
      const t = (k / sides) * Math.PI * 2
      const radial = add(
        [side[0] * Math.cos(t), side[1] * Math.cos(t), side[2] * Math.cos(t)],
        up,
        Math.sin(t),
      )
      const stretch = bendAxis ? dot(radial, bendAxis) * (1 / half - 1) : 0
      const offset = bendAxis ? add(radial, bendAxis, stretch) : radial
      ring.push(
        writer.vertex(add(points[i]!, offset, radius), radial, travelled, (k / sides) * Math.PI * 2 * radius),
      )
    }
    if (i > 0) {
      for (let k = 0; k < sides; k++) writer.quad(previous[k]!, previous[k + 1]!, ring[k + 1]!, ring[k]!)
    }
    previous = ring
  }
  const start = unit(sub(points[0]!, points[1]!))
  const finish = unit(sub(points[count - 1]!, points[count - 2]!))
  writeCap(writer, points[0]!, start, first!.a, first!.b, radius, sides)
  writeCap(writer, points[count - 1]!, finish, frame.a, frame.b, radius, sides)
}

export function writeSphere(writer: MeshWriter, sphere: SpherePrimitive): void {
  const { center, radius } = sphere
  const around = radius < 0.1 ? 12 : 24
  const down = around / 2
  const rows: number[][] = []
  for (let j = 0; j <= down; j++) {
    const polar = (j / down) * Math.PI
    const row: number[] = []
    for (let i = 0; i <= around; i++) {
      const t = (i / around) * Math.PI * 2
      const n: Triple = [Math.sin(polar) * Math.cos(t), Math.cos(polar), Math.sin(polar) * Math.sin(t)]
      row.push(
        writer.vertex(
          [center.x + n[0] * radius, center.y + n[1] * radius, center.z + n[2] * radius],
          n,
          t * radius,
          (Math.PI - polar) * radius,
        ),
      )
    }
    rows.push(row)
  }
  for (let j = 0; j < down; j++) {
    for (let i = 0; i < around; i++) {
      writer.quad(rows[j]![i]!, rows[j]![i + 1]!, rows[j + 1]![i + 1]!, rows[j + 1]![i]!)
    }
  }
}
