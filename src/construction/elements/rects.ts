/** Splitting of axis-aligned rectangles: walls around openings, pits, slabs around ribs. */
export interface Rect {
  u0: number
  v0: number
  u1: number
  v1: number
}

const EPS = 1e-6

export const rect = (u0: number, v0: number, u1: number, v1: number): Rect => ({ u0, v0, u1, v1 })
export const rectArea = (r: Rect): number => (r.u1 - r.u0) * (r.v1 - r.v0)
export const grow = (r: Rect, d: number): Rect => rect(r.u0 - d, r.v0 - d, r.u1 + d, r.v1 + d)

export function intersect(a: Rect, b: Rect): Rect | null {
  const r = rect(Math.max(a.u0, b.u0), Math.max(a.v0, b.v0), Math.min(a.u1, b.u1), Math.min(a.v1, b.v1))
  return r.u1 - r.u0 > EPS && r.v1 - r.v0 > EPS ? r : null
}

function breaks(from: number, to: number, values: number[]): number[] {
  const inside = values.filter((v) => v > from + EPS && v < to - EPS).sort((a, b) => a - b)
  const result = [from]
  for (const v of [...inside, to]) if (v - result[result.length - 1]! > EPS) result.push(v)
  return result
}

/**
 * Covers `area` with disjoint rectangles of equal value. Shapes are applied in order, `combine` decides what a cell
 * gets when a shape covers it. Cells with `null` are left out.
 */
export function partition<T>(
  area: Rect,
  shapes: { rect: Rect; value: T | null }[],
  base: T | null,
  combine: (current: T | null, next: T | null) => T | null = (_current, next) => next,
): { rect: Rect; value: T }[] {
  const us = breaks(
    area.u0,
    area.u1,
    shapes.flatMap((s) => [s.rect.u0, s.rect.u1]),
  )
  const vs = breaks(
    area.v0,
    area.v1,
    shapes.flatMap((s) => [s.rect.v0, s.rect.v1]),
  )
  const done: { rect: Rect; value: T }[] = []
  let open: { rect: Rect; value: T }[] = []
  for (let j = 0; j + 1 < vs.length; j++) {
    const v0 = vs[j]!
    const v1 = vs[j + 1]!
    const row: { rect: Rect; value: T }[] = []
    for (let i = 0; i + 1 < us.length; i++) {
      const u0 = us[i]!
      const u1 = us[i + 1]!
      const u = (u0 + u1) / 2
      const v = (v0 + v1) / 2
      let value = base
      for (const s of shapes) {
        const r = s.rect
        if (u > r.u0 && u < r.u1 && v > r.v0 && v < r.v1) value = combine(value, s.value)
      }
      const last = row[row.length - 1]
      if (value === null) continue
      if (last && last.value === value && Math.abs(last.rect.u1 - u0) < EPS) last.rect.u1 = u1
      else row.push({ rect: rect(u0, v0, u1, v1), value })
    }
    const next: typeof row = []
    for (const run of row) {
      const above = open.find(
        (o) =>
          o.value === run.value &&
          Math.abs(o.rect.u0 - run.rect.u0) < EPS &&
          Math.abs(o.rect.u1 - run.rect.u1) < EPS,
      )
      if (above) {
        above.rect.v1 = v1
        next.push(above)
      } else next.push(run)
    }
    done.push(...open.filter((o) => !next.includes(o)))
    open = next
  }
  return [...done, ...open]
}

/** Parts of `area` that are not covered by holes. */
export function subtract(area: Rect, holes: Rect[]): Rect[] {
  if (area.u1 - area.u0 < EPS || area.v1 - area.v0 < EPS) return []
  return partition<1>(
    area,
    holes.map((hole) => ({ rect: hole, value: null })),
    1,
  ).map((part) => part.rect)
}
