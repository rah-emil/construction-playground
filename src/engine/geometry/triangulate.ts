import type { PlanPoint } from '@/domain/geometry'

export interface Triangulation {
  /** Cleaned rings: the outline counter-clockwise in the x-z plane, holes clockwise. */
  rings: PlanPoint[][]
  points: PlanPoint[]
  /** Index triples into `points`. */
  triangles: [number, number, number][]
  /** True when a-b is a side of the outline or of a hole, not an inner cut of the triangulation. */
  isBoundary: (a: number, b: number) => boolean
}

const EPS = 1e-9

export function signedArea(ring: PlanPoint[]): number {
  let sum = 0
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i]!
    const q = ring[(i + 1) % ring.length]!
    sum += p.x * q.z - q.x * p.z
  }
  return sum / 2
}

const turn = (a: PlanPoint, b: PlanPoint, c: PlanPoint): number =>
  (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)
const same = (a: PlanPoint, b: PlanPoint): boolean => Math.abs(a.x - b.x) < 1e-7 && Math.abs(a.z - b.z) < 1e-7

function clean(ring: PlanPoint[], clockwise: boolean): PlanPoint[] {
  const result = ring.filter((p, i) => !same(p, ring[(i + ring.length - 1) % ring.length]!))
  if (signedArea(result) > 0 === clockwise) result.reverse()
  return result
}

function crosses(a: PlanPoint, b: PlanPoint, c: PlanPoint, d: PlanPoint): boolean {
  if (same(a, c) || same(a, d) || same(b, c) || same(b, d)) return false
  const t1 = turn(a, b, c)
  const t2 = turn(a, b, d)
  const t3 = turn(c, d, a)
  const t4 = turn(c, d, b)
  return t1 * t2 <= EPS * EPS && t3 * t4 <= EPS * EPS && !(Math.abs(t1) < EPS && Math.abs(t2) < EPS)
}

/** Is the direction p -> target inside the corner prev-p-next? Decides between copies of a bridged vertex. */
function opensTo(prev: PlanPoint, p: PlanPoint, next: PlanPoint, target: PlanPoint): boolean {
  const afterPrev = turn(prev, p, target) > EPS
  const beforeNext = turn(p, next, target) > EPS
  return turn(prev, p, next) > EPS ? afterPrev && beforeNext : afterPrev || beforeNext
}

/** Ear clipping; holes are first joined to the outline by bridges. Meant for plans with up to some hundred points. */
export function triangulate(polygon: PlanPoint[], holes: PlanPoint[][] = []): Triangulation {
  const rings = [clean(polygon, false), ...holes.map((hole) => clean(hole, true))].filter((r) => r.length > 2)
  const points = rings.flat()
  const next = new Map<number, number>()
  const loops: number[][] = []
  let offset = 0
  for (const ring of rings) {
    const loop = ring.map((_, i) => offset + i)
    loop.forEach((index, i) => next.set(index, loop[(i + 1) % loop.length]!))
    loops.push(loop)
    offset += ring.length
  }
  const at = (index: number): PlanPoint => points[index]!
  const isBoundary = (a: number, b: number): boolean => next.get(a) === b || next.get(b) === a

  let outline = loops[0] ?? []
  const pending = loops.slice(1)
  while (pending.length > 0) {
    let best: { hole: number; from: number; to: number; distance: number } | undefined
    for (let h = 0; h < pending.length; h++) {
      for (let j = 0; j < pending[h]!.length; j++) {
        for (let i = 0; i < outline.length; i++) {
          const a = at(outline[i]!)
          const b = at(pending[h]![j]!)
          const distance = (a.x - b.x) ** 2 + (a.z - b.z) ** 2
          if (best && distance >= best.distance) continue
          const around = (loop: number[], k: number, target: PlanPoint): boolean =>
            opensTo(
              at(loop[(k + loop.length - 1) % loop.length]!),
              at(loop[k]!),
              at(loop[(k + 1) % loop.length]!),
              target,
            )
          if (!around(outline, i, b) || !around(pending[h]!, j, a)) continue
          const blocked = [outline, ...pending].some((loop) =>
            loop.some((index, k) => crosses(a, b, at(index), at(loop[(k + 1) % loop.length]!))),
          )
          if (!blocked) best = { hole: h, from: i, to: j, distance }
        }
      }
    }
    if (!best) break
    const [hole] = pending.splice(best.hole, 1)
    outline = [
      ...outline.slice(0, best.from + 1),
      ...hole!.slice(best.to),
      ...hole!.slice(0, best.to + 1),
      ...outline.slice(best.from),
    ]
  }

  const triangles: [number, number, number][] = []
  const left = [...outline]
  while (left.length > 3) {
    let ear = -1
    let fallback = 0
    let fallbackArea = -Infinity
    for (let i = 0; i < left.length; i++) {
      const ia = left[(i + left.length - 1) % left.length]!
      const ib = left[i]!
      const ic = left[(i + 1) % left.length]!
      const a = at(ia)
      const b = at(ib)
      const c = at(ic)
      const area = turn(a, b, c)
      if (area > fallbackArea) {
        fallbackArea = area
        fallback = i
      }
      // Flat corners are left for the end: clipping one early would leave a gap between cap and sides.
      if (area <= EPS) continue
      const occupied = left.some((index) => {
        const p = at(index)
        if (same(p, a) || same(p, b) || same(p, c)) return false
        return turn(a, b, p) >= -EPS && turn(b, c, p) >= -EPS && turn(c, a, p) >= -EPS
      })
      if (!occupied) {
        ear = i
        break
      }
    }
    if (ear < 0) ear = fallback
    const ia = left[(ear + left.length - 1) % left.length]!
    const ib = left[ear]!
    const ic = left[(ear + 1) % left.length]!
    if (turn(at(ia), at(ib), at(ic)) > EPS) triangles.push([ia, ib, ic])
    left.splice(ear, 1)
  }
  if (left.length === 3 && turn(at(left[0]!), at(left[1]!), at(left[2]!)) > EPS) {
    triangles.push([left[0]!, left[1]!, left[2]!])
  }
  return { rings, points, triangles, isBoundary }
}
