/** Elastic response of buildings by the Cyprus national annex to EN 1998-1, Type 1 spectrum. For lessons only. */
import type { SoilType } from '@/domain/environment'

export type GroundType = 'A' | 'B' | 'C' | 'D'

/** Table 3.2 (CYS): soil factor and corner periods, s. */
export const GROUND_TYPES: Record<GroundType, { s: number; tb: number; tc: number; td: number }> = {
  A: { s: 1, tb: 0.15, tc: 0.4, td: 2 },
  B: { s: 1.2, tb: 0.15, tc: 0.5, td: 2 },
  C: { s: 1.15, tb: 0.2, tc: 0.6, td: 2 },
  D: { s: 1.35, tb: 0.2, tc: 0.8, td: 2 },
}

/** Which ground type a soil of the lesson stands for. A real site is classified by a geotechnical report. */
const TEACHING_GROUND: Record<SoilType, GroundType> = {
  rock: 'A',
  gravel: 'B',
  sand: 'C',
  clay: 'C',
  loam: 'C',
  mixed: 'C',
  'expansive-clay': 'C',
  'soft-saturated': 'D',
  fill: 'D',
  organic: 'D',
}

export const groundTypeOf = (soil: SoilType): GroundType => TEACHING_GROUND[soil]

/** Approximate first period of a concrete frame building of the given height in metres: 0.075 H^(3/4), s. */
export const framePeriod = (height: number) => 0.075 * height ** 0.75

/** Elastic spectral acceleration for 5 % damping, in g. `ag` is the design acceleration on rock, in g. */
export function spectralAcceleration(period: number, ground: GroundType, ag = 0.25): number {
  const { s, tb, tc, td } = GROUND_TYPES[ground]
  if (period < tb) return ag * s * (1 + (period / tb) * 1.5)
  if (period <= tc) return ag * s * 2.5
  if (period <= td) return (ag * s * 2.5 * tc) / period
  return (ag * s * 2.5 * tc * td) / period ** 2
}
