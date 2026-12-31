import type { PlanPoint, PrismPrimitive } from '@/domain/geometry'
import { triangulate } from './triangulate'
import { NO_EDGE, TRIANGLE_FACE, type MeshWriter, type Triple } from './writer'

/** Corners flatter than this belong to a curve: smooth shading, no edge line. */
const CURVE = Math.cos((28 * Math.PI) / 180)

function outward(a: PlanPoint, b: PlanPoint): { x: number; z: number; length: number } {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const length = Math.hypot(dx, dz) || 1
  return { x: dz / length, z: -dx / length, length }
}

export function writePrism(writer: MeshWriter, prism: PrismPrimitive, grain = false): void {
  const y0 = Math.min(prism.y0, prism.y1)
  const y1 = Math.max(prism.y0, prism.y1)
  const height = y1 - y0
  if (height < 1e-6) return
  const { rings, points, triangles, isBoundary } = triangulate(prism.polygon, prism.holes)
  if (rings.length === 0) return

  for (const ring of rings) {
    const count = ring.length
    const normals = ring.map((p, i) => outward(p, ring[(i + 1) % count]!))
    let along = 0
    for (let i = 0; i < count; i++) {
      const a = ring[i]!
      const b = ring[(i + 1) % count]!
      const n = normals[i]!
      const before = normals[(i + count - 1) % count]!
      const after = normals[(i + 1) % count]!
      const smoothStart = n.x * before.x + n.z * before.z > CURVE
      const smoothEnd = n.x * after.x + n.z * after.z > CURVE
      const blend = (m: { x: number; z: number }): Triple => {
        const l = Math.hypot(n.x + m.x, n.z + m.z)
        return [(n.x + m.x) / l, 0, (n.z + m.z) / l]
      }
      const flat: Triple = [n.x, 0, n.z]
      const na = smoothStart ? blend(before) : flat
      const nb = smoothEnd ? blend(after) : flat
      // On axis-aligned walls u is the world coordinate, so patterns line up between neighbouring elements.
      const axisX = Math.abs(n.z) > 0.999
      const axisZ = Math.abs(n.x) > 0.999
      const ua = axisX ? a.x : axisZ ? a.z : along
      const ub = axisX ? b.x : axisZ ? b.z : along + n.length
      const put = (p: PlanPoint, normal: Triple, u: number, y: number, fromA: number): number =>
        writer.vertex(
          [p.x, y, p.z],
          normal,
          grain && height > n.length ? y : u,
          grain && height > n.length ? u : y,
          [smoothStart ? NO_EDGE : fromA, smoothEnd ? NO_EDGE : n.length - fromA, y - y0, y1 - y],
        )
      writer.quad(
        put(a, na, ua, y0, 0),
        put(b, nb, ub, y0, n.length),
        put(b, nb, ub, y1, n.length),
        put(a, na, ua, y1, 0),
      )
      along += n.length
    }
  }

  for (const [ia, ib, ic] of triangles) {
    const a = points[ia]!
    const b = points[ib]!
    const c = points[ic]!
    const area2 = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x))
    // Height of each corner above the opposite side, when that side is a real edge of the plate.
    const heightOver = (p: number, q: number): number =>
      isBoundary(p, q) ? area2 / Math.hypot(points[p]!.x - points[q]!.x, points[p]!.z - points[q]!.z) : -1
    const ha = heightOver(ib, ic)
    const hb = heightOver(ic, ia)
    const hc = heightOver(ia, ib)
    for (const [y, ny] of [
      [y0, -1],
      [y1, 1],
    ] as const) {
      const normal: Triple = [0, ny, 0]
      const slot = (h: number, own: boolean): number => (h < 0 ? NO_EDGE : own ? h : 0)
      const put = (p: PlanPoint, corner: 0 | 1 | 2): number =>
        writer.vertex([p.x, y, p.z], normal, p.x, p.z, [
          slot(ha, corner === 0),
          slot(hb, corner === 1),
          slot(hc, corner === 2),
          TRIANGLE_FACE,
        ])
      writer.triangle(put(a, 0), put(b, 1), put(c, 2))
    }
  }
}
