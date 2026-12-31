import { MeshWriter, type MeshData, type Triple } from './writer'

export type Axis = 'x' | 'y' | 'z'

interface Segment {
  u0: number
  v0: number
  u1: number
  v1: number
}

const THIN = 1e-7

/**
 * The face that appears when a closed body is cut by `axis = position`; it looks to the positive (removed) side.
 * Every primitive is cut on its own: a closed surface gives closed outlines, which are filled by horizontal bands
 * with the even-odd rule. `lift` moves the face off the plane, so a bar inside concrete is drawn above the concrete.
 */
export function buildSectionCap(data: MeshData, axis: Axis, position: number, lift = 0): MeshData | null {
  const n = axis === 'x' ? 0 : axis === 'y' ? 1 : 2
  const uAxis = axis === 'x' ? 2 : 0
  const vAxis = axis === 'y' ? 2 : 1
  const normal = [0, 0, 0].map((_, i) => (i === n ? 1 : 0)) as unknown as Triple
  const { positions, indices, groups } = data
  const writer = new MeshWriter()
  let written = false

  const put = (u: number, v: number): number => {
    const p = [0, 0, 0]
    p[n] = position + lift
    p[uAxis] = u
    p[vAxis] = v
    return writer.vertex(p as unknown as Triple, normal, u, v)
  }

  for (let g = 0; g < groups.length; g++) {
    const segments: Segment[] = []
    const end = groups[g + 1] ?? indices.length
    for (let i = groups[g]!; i < end; i += 3) {
      const corners = [indices[i]! * 3, indices[i + 1]! * 3, indices[i + 2]! * 3]
      // A point in the plane counts as kept. The same rule for all triangles keeps the outline closed.
      const cut = corners.map((c) => positions[c + n]! > position)
      if (cut[0] === cut[1] && cut[1] === cut[2]) continue
      const ends: number[] = []
      for (let k = 0; k < 3; k++) {
        const next = (k + 1) % 3
        if (cut[k] === cut[next]) continue
        const a = corners[k]!
        const b = corners[next]!
        const t = (position - positions[a + n]!) / (positions[b + n]! - positions[a + n]!)
        ends.push(
          positions[a + uAxis]! + (positions[b + uAxis]! - positions[a + uAxis]!) * t,
          positions[a + vAxis]! + (positions[b + vAxis]! - positions[a + vAxis]!) * t,
        )
      }
      segments.push({ u0: ends[0]!, v0: ends[1]!, u1: ends[2]!, v1: ends[3]! })
    }
    if (segments.length === 0) continue
    written = fill(segments, put, writer) || written
  }
  return written ? writer.finish() : null
}

function fill(segments: Segment[], put: (u: number, v: number) => number, writer: MeshWriter): boolean {
  const rising = segments
    .map((s) => (s.v0 <= s.v1 ? s : { u0: s.u1, v0: s.v1, u1: s.u0, v1: s.v0 }))
    .filter((s) => s.v1 - s.v0 > THIN)
    .sort((a, b) => a.v0 - b.v0)
  const levels = [...new Set(rising.flatMap((s) => [s.v0, s.v1]))].sort((a, b) => a - b)
  const uAt = (s: Segment, v: number): number =>
    s.u0 + (s.u1 - s.u0) * Math.max(0, Math.min(1, (v - s.v0) / (s.v1 - s.v0)))
  let active: Segment[] = []
  let next = 0
  let written = false
  for (let i = 0; i + 1 < levels.length; i++) {
    const low = levels[i]!
    const high = levels[i + 1]!
    if (high - low < THIN) continue
    const middle = (low + high) / 2
    while (next < rising.length && rising[next]!.v0 < middle) active.push(rising[next++]!)
    active = active.filter((s) => s.v1 > middle)
    const row = [...active].sort((a, b) => uAt(a, middle) - uAt(b, middle))
    for (let k = 0; k + 1 < row.length; k += 2) {
      const left = row[k]!
      const right = row[k + 1]!
      writer.quad(
        put(uAt(left, low), low),
        put(uAt(right, low), low),
        put(uAt(right, high), high),
        put(uAt(left, high), high),
      )
      written = true
    }
  }
  return written
}
