import type { PlanPoint } from '@/domain/geometry'

/** Surface resistances of a wall, m2K/W (heat flow horizontal). */
export const RSI = 0.13
export const RSE = 0.04

/** Sum of thickness / conductivity of the layers, m2K/W. Surfaces are not included. */
export function thermalResistance(layers: { thickness: number; conductivity: number }[]): number {
  return layers.reduce(
    (sum, layer) => sum + (layer.thickness > 0 ? layer.thickness / layer.conductivity : 0),
    0,
  )
}

/** Thermal transmittance of plain parallel layers, W/(m2K). Thermal bridges are not included. */
export function uValue(
  layers: { thickness: number; conductivity: number }[],
  surfaces: { rsi: number; rse: number } = { rsi: RSI, rse: RSE },
): number {
  return 1 / (surfaces.rsi + thermalResistance(layers) + surfaces.rse)
}

/** Mass of 1 m of a round steel bar, kg. Diameter in millimetres. 7850 kg/m3 * pi/4 = 0.00617 * d2. */
export function rebarKgPerMetre(diameterMm: number): number {
  return diameterMm * diameterMm * 0.00617
}

/** Area of a simple polygon (shoelace formula), m2. */
export function polygonArea(points: PlanPoint[]): number {
  let twice = 0
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length]!
    twice += a.x * b.z - b.x * a.z
  })
  return Math.abs(twice) / 2
}

export function polygonPerimeter(points: PlanPoint[]): number {
  return points.reduce((sum, a, i) => {
    const b = points[(i + 1) % points.length]!
    return sum + Math.hypot(b.x - a.x, b.z - a.z)
  }, 0)
}

export function prismVolume(points: PlanPoint[], height: number, holes: PlanPoint[][] = []): number {
  return (polygonArea(points) - holes.reduce((sum, hole) => sum + polygonArea(hole), 0)) * height
}

/** Whole purchase packs that cover the quantity. The tiny tolerance absorbs floating point noise. */
export function packsFor(quantity: number, packSize: number): number {
  return quantity <= 0 ? 0 : Math.ceil(quantity / packSize - 1e-9)
}

/** Bars at a given spacing over a width, both edge bars included. */
export function barCount(width: number, spacing: number): number {
  return Math.floor(width / spacing + 1e-9) + 1
}

/** Pieces along one side of a room when cut pieces are not reused. */
export function piecesAlong(length: number, piece: number): number {
  return Math.ceil(length / piece - 1e-9)
}
