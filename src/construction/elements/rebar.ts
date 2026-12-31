import { CONSUMPTION } from '@/catalog/units'
import type { TakeoffLine } from '@/domain/estimate'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { formatNumber } from '@/utils/units'
import { barCount, rebarKgPerMetre } from '../calculators'
import type { Rect } from './rects'
import { cyl, runLength, tube, v3 } from './shapes'
import { byRate, pair, type Inputs } from './takeoff'

/** Bars drawn and counted by the same call: the mass is always the mass of what is visible. */
export class RebarSet {
  readonly primitives: Primitive[] = []
  private readonly lengths = new Map<number, number>()

  /** `d` in millimetres. */
  bar(d: number, ...points: Vec3[]): void {
    const primitive = points.length === 2 ? cyl(points[0]!, points[1]!, d / 2000) : tube(points, d / 2000)
    this.primitives.push(primitive)
    this.lengths.set(d, (this.lengths.get(d) ?? 0) + runLength([primitive]))
  }

  get mass(): number {
    let sum = 0
    for (const [d, length] of this.lengths) sum += length * rebarKgPerMetre(d)
    return sum
  }

  get count(): number {
    return this.primitives.length
  }

  /** `reinforcedArea` gives the number of spacers. */
  takeoff(reinforcedArea: number): TakeoffLine[] {
    const inputs: Inputs = {}
    for (const [d, length] of [...this.lengths].sort((a, b) => b[0] - a[0])) {
      inputs[`Ø${d}, общая длина`] = [length, 'м']
      inputs[`Ø${d}, масса 1 м`] = [rebarKgPerMetre(d), 'кг/м']
    }
    const formula = 'Σ длина стержней на сцене × масса 1 м (d² × 0,00617), без других нахлёстов и анкеровки'
    return [
      ...pair('rebar-b500', 'work-rebar', this.mass, formula, inputs),
      byRate('tie-wire', this.mass, CONSUMPTION.tieWirePerKgRebar, 'Масса арматуры', 'кг'),
      byRate('rebar-spacer', reinforcedArea, CONSUMPTION.spacersPerM2, 'Армируемая площадь'),
    ]
  }

  facts(): Record<string, string> {
    return { Стержней: String(this.count), Масса: `${formatNumber(this.mass, 0)} кг` }
  }
}

/** Straight beam in plan: `u` along, `v` across. */
export interface CageLine {
  axis: 'x' | 'z'
  u0: number
  u1: number
  v0: number
  v1: number
}

export interface CageOptions {
  main: number
  /** Longitudinal bars in the top and in the bottom row. */
  perFace: number
  stirrup: number
  spacing: number
  cover: number
  /** Positions of the stirrups along `u`; by default they are `spacing` apart from end to end. */
  stirrupsAt?: number[]
  /** Offsets of the longitudinal bars from the axis, instead of `perFace` bars spread evenly, m. */
  across?: number[]
  /** From the top face to the stirrups, when other bars lie above them; `cover` by default, m. */
  coverTop?: number
  /** From the bottom face to the stirrups; `cover` by default, m. */
  coverBottom?: number
  /** Closed stirrups end with two 135-degree hooks. */
  hooks?: boolean
}

/** Straight end of a hook inside the core: 10 diameters of an 8 mm hoop, m. */
const HOOK = 0.08
/** The closing side leaves the plane of the hoop this far from the corner, m. */
const HOOK_STEP = 0.06

/**
 * Closed hoop `width` x `depth`. The hooks embrace the bar in the corner (0, 0). The two ends lie side by side there,
 * `aside` apart along the member: the third argument of `at`. Only the last centimetres before the hook step aside, so
 * the spacing of the hoops is the same along the whole face.
 */
export function hoopPoints(
  at: (a: number, b: number, c: number) => Vec3,
  width: number,
  depth: number,
  aside: number,
): Vec3[] {
  const [turn, tail] = [0.02, HOOK * Math.SQRT1_2]
  return [
    at(tail, turn + tail, 0),
    at(0, turn, 0),
    at(0, 0, 0),
    at(width, 0, 0),
    at(width, depth, 0),
    at(0, depth, 0),
    at(0, HOOK_STEP, 0),
    at(0, turn + aside, aside),
    at(0, 0, aside),
    at(turn, 0, aside),
    at(turn + tail, tail, aside),
  ]
}

/** Rectangular cage: longitudinal bars and closed stirrups. */
export function cage(set: RebarSet, line: CageLine, y0: number, y1: number, o: CageOptions): void {
  const at = (u: number, y: number, v: number) => (line.axis === 'x' ? v3(u, y, v) : v3(v, y, u))
  const [a0, a1] = [line.u0 + o.cover, line.u1 - o.cover]
  const [b0, b1] = [line.v0 + o.cover, line.v1 - o.cover]
  const [c0, c1] = [y0 + (o.coverBottom ?? o.cover), y1 - (o.coverTop ?? o.cover)]
  const inset = (o.stirrup / 2 + o.main / 2) / 1000
  const across =
    o.across?.map((v) => (line.v0 + line.v1) / 2 + v) ??
    Array.from({ length: o.perFace }, (_, i) => b0 + inset + ((b1 - b0 - 2 * inset) * i) / (o.perFace - 1))
  for (const y of [c0 + inset, c1 - inset])
    for (const v of across) set.bar(o.main, at(a0, y, v), at(a1, y, v))
  const stirrups =
    o.stirrupsAt ?? Array.from({ length: barCount(a1 - a0, o.spacing) }, (_, i) => a0 + i * o.spacing)
  for (const u of stirrups) {
    if (o.hooks) {
      const corner = (down: number, v: number, along: number) => at(u + along, c1 - down, b0 + v)
      set.bar(o.stirrup, ...hoopPoints(corner, c1 - c0, b1 - b0, o.stirrup / 1000))
    } else set.bar(o.stirrup, at(u, c0, b0), at(u, c0, b1), at(u, c1, b1), at(u, c1, b0), at(u, c0, b0))
  }
}

/** Flat mesh: bars along x at `y`, bars along z on top of them. */
export function mesh(set: RebarSet, r: Rect, y: number, d: number, spacing: number, cover: number): void {
  const alongX = barCount(r.v1 - r.v0 - 2 * cover, spacing)
  for (let i = 0; i < alongX; i++) {
    const z = r.v0 + cover + i * spacing
    set.bar(d, v3(r.u0 + cover, y, z), v3(r.u1 - cover, y, z))
  }
  const alongZ = barCount(r.u1 - r.u0 - 2 * cover, spacing)
  for (let i = 0; i < alongZ; i++) {
    const x = r.u0 + cover + i * spacing
    set.bar(d, v3(x, y + d / 1000, r.v0 + cover), v3(x, y + d / 1000, r.v1 - cover))
  }
}
