import type { SoilLayer, SoilType } from '@/domain/environment'

/** Invented blow counts of the standard penetration test for the layers of the lesson, blows per 0.3 m. */
const BY_SOIL: Record<SoilType, number> = {
  rock: 60,
  gravel: 40,
  sand: 22,
  clay: 12,
  loam: 13,
  'soft-saturated': 3,
  fill: 8,
  organic: 2,
  'expansive-clay': 18,
  mixed: 15,
}
const BY_NAME: Record<string, number> = {
  'Loose sand': 7,
  'Dense sand': 38,
  'Dense gravel': 55,
  'Stiff clay': 24,
  'Stiff loam': 24,
  Marl: 40,
  'Stiff marl': 40,
}
/** The test stops here: the tube does not go further. */
export const REFUSAL = 50
/** Below this count EN 1998-1 speaks of loose or soft ground (type D). */
export const LOOSE = 15

export const blowsOf = (layer: SoilLayer): number =>
  Math.min(REFUSAL, BY_NAME[layer.name.en] ?? BY_SOIL[layer.soil])

/** Depth of the ground investigation under a raft, m: guidance of EN 1997-2, annex B.3. */
export const raftDepth = (width: number) => 1.5 * width

/** Teaching coefficient of consolidation of clay, m² a year. */
export const CLAY_CV = 1

/** Share of the final settlement reached after `years`; `path` is the longest way of the water out of the clay, m. */
export function settledShare(years: number, path: number, cv = CLAY_CV): number {
  const factor = (cv * years) / path ** 2
  const early = Math.sqrt((4 * factor) / Math.PI)
  return early < 0.6 ? early : 1 - (8 / Math.PI ** 2) * Math.exp((-(Math.PI ** 2) / 4) * factor)
}

/** Years until 90 % of the settlement: t = T H² / cv with T = 0.848. */
export const yearsTo90 = (path: number, cv = CLAY_CV) => (0.848 * path ** 2) / cv
