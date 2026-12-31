import type { EnvironmentAdjustments } from '@/domain/environment'
import type { FoundationType } from '@/domain/building'
import type { Plan } from '../plan'
import { SIZE } from '../params'
import { grow, intersect, partition, rect, type Rect } from './rects'

/** Thin layers under the concrete, m. */
export const UNDER = { membrane: 0.005, blinding: 0.08 } as const

/** Part of the foundation plan with one level of the concrete underside. */
export interface Region {
  rect: Rect
  under: number
}

export interface BeamLine {
  id: string
  axis: 'x' | 'z'
  /** Along the beam. */
  u0: number
  u1: number
  /** Across the beam. */
  v0: number
  v1: number
}

export interface FoundationLayout {
  type: FoundationType
  slabThickness: number
  /** Underside of ribs, strips, tie beams or grillage. */
  beamUnder: number
  beamWidth: number
  beamLines: BeamLine[]
  /** Beams and pile caps without overlaps, plan rectangles. */
  beamRects: Rect[]
  regions: Region[]
  pads: { columnId: string; rect: Rect; under: number; top: number; pedestal: Rect }[]
  /** Fill above the pads, poured in before the slab. */
  padFill: { rect: Rect; y0: number; y1: number }[]
  piles: { columnId: string; x: number; z: number; radius: number; top: number; bottom: number }[]
  gravel: number
  /** Bottom of the working strip around the foundation. */
  ringLevel: number
  /** Outer edge of the whole pit. */
  pit: Rect
  /** Bare soil levels inside the pit. */
  soilLevels: Region[]
}

/** Teaching sizes of the four concepts, m. */
export const FOUNDATION_SIZES = {
  raft: { slab: 0.25, beam: 0.5, under: -0.6 },
  strip: { slab: 0.15, beam: 0.5, under: 0 },
  pad: { slab: 0.15, beam: 0.3, under: -0.5 },
  pile: { slab: 0.15, beam: 0.4, under: -0.65 },
  padSide: 1.5,
  padHeight: 0.4,
  pedestal: 0.4,
  capSide: 0.9,
  pileRadius: 0.2,
  pileLength: 8,
} as const

const GROUND = -0.3

export function foundationLayout(
  type: FoundationType,
  plan: Plan,
  adj: EnvironmentAdjustments,
): FoundationLayout {
  const { length: L, width: W, axesX, axesZ, columns } = plan
  const size = FOUNDATION_SIZES[type]
  const gravel = Math.min(0.5, Math.max(0.1, adj.gravelBed))
  const under = type === 'strip' ? Math.min(GROUND - adj.footingDepth, -0.7) : size.under
  const house = rect(0, 0, L, W)
  const across = (axis: number, max: number): [number, number] =>
    axis < 1
      ? [0, size.beam]
      : axis > max - 1
        ? [max - size.beam, max]
        : [axis - size.beam / 2, axis + size.beam / 2]
  const beamLines: BeamLine[] = [
    ...axesZ.map((z, i): BeamLine => {
      const [v0, v1] = across(z, W)
      return { id: `${i + 1}`, axis: 'x', u0: 0, u1: L, v0, v1 }
    }),
    ...axesX.map((x, i): BeamLine => {
      const [v0, v1] = across(x, L)
      return { id: 'ABCD'[i]!, axis: 'z', u0: 0, u1: W, v0, v1 }
    }),
  ]
  const beamShapes = beamLines.map((b) =>
    b.axis === 'x' ? rect(b.u0, b.v0, b.u1, b.v1) : rect(b.v0, b.u0, b.v1, b.u1),
  )
  const around = (c: { x: number; z: number }, side: number) =>
    rect(c.x - side / 2, c.z - side / 2, c.x + side / 2, c.z + side / 2)
  const caps =
    type === 'pile' ? columns.map((c) => intersect(around(c, FOUNDATION_SIZES.capSide), house)!) : []
  const beamRects = partition<1>(
    house,
    [...beamShapes, ...caps].map((r) => ({ rect: r, value: 1 })),
    null,
  ).map((p) => p.rect)

  const below = UNDER.membrane + UNDER.blinding + gravel
  const ringLevel = under - below
  const padUnder = Math.min(GROUND - adj.footingDepth, ringLevel - FOUNDATION_SIZES.padHeight - 0.05)
  const padTop = padUnder + FOUNDATION_SIZES.padHeight
  const pads =
    type === 'pad'
      ? columns.map((c) => ({
          columnId: c.id,
          rect: around(c, FOUNDATION_SIZES.padSide),
          under: padUnder,
          top: padTop,
          pedestal: around(c, FOUNDATION_SIZES.pedestal),
        }))
      : []

  const pit = grow(house, SIZE.pitMargin)
  const deepest = (a: number | null, b: number | null) => (a === null ? b : b === null ? a : Math.min(a, b))
  const concreteShapes = [
    { rect: house, value: -size.slab },
    ...beamRects.map((r) => ({ rect: r, value: under })),
    ...pads.map((p) => ({ rect: p.rect, value: p.under })),
  ]
  const regions = partition<number>(pit, concreteShapes, null, deepest).map((p) => ({
    rect: p.rect,
    under: p.value,
  }))
  const soilLevels = partition<number>(
    pit,
    concreteShapes.map((s) => ({ rect: s.rect, value: s.value - below })),
    ringLevel,
    // The working strip is the base level, so the house area first replaces it and then only gets deeper.
    (current, next) => (current === ringLevel && next === -size.slab - below ? next : deepest(current, next)),
  ).map((p) => ({ rect: p.rect, under: p.value }))

  const padFill = pads.flatMap((pad) =>
    partition<number>(
      pad.rect,
      [
        { rect: house, value: -size.slab },
        ...beamShapes.map((r) => ({ rect: r, value: under })),
        { rect: pad.pedestal, value: null },
      ],
      ringLevel,
      (_current, next) => next,
    )
      .filter((cell) => cell.value > padTop + 1e-6)
      .map((cell) => ({ rect: cell.rect, y0: padTop, y1: cell.value })),
  )

  const piles =
    type === 'pile'
      ? columns.map((c, i) => ({
          columnId: c.id,
          x: (caps[i]!.u0 + caps[i]!.u1) / 2,
          z: (caps[i]!.v0 + caps[i]!.v1) / 2,
          radius: FOUNDATION_SIZES.pileRadius,
          top: under,
          bottom: under - FOUNDATION_SIZES.pileLength,
        }))
      : []

  return {
    type,
    slabThickness: size.slab,
    beamUnder: under,
    beamWidth: size.beam,
    beamLines,
    beamRects,
    regions,
    pads,
    padFill,
    piles,
    gravel,
    ringLevel,
    pit,
    soilLevels,
  }
}
