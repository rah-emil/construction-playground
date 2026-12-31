import type { Vec3 } from '@/domain/geometry'

/** Conditional height of the ground next to the house: y = -0.3 is written as 100.00. */
export const DATUM = { y: -0.3, height: 100 }
export const heightOf = (y: number) => DATUM.height + y - DATUM.y

export type Relief = (x: number, z: number) => number

/** Natural ground of the plot: an inclined plane through the middle of the house. */
export function plotRelief(slope: number, houseWidth: number): Relief {
  const tan = Math.tan((slope * Math.PI) / 180)
  return (_, z) => DATUM.y + tan * (z - houseWidth / 2)
}

interface Area {
  x0: number
  z0: number
  x1: number
  z1: number
}

/** Contour of one level as short segments: marching squares over a regular grid. */
export function contour(
  relief: Relief,
  { x0, z0, x1, z1 }: Area,
  level: number,
  cells: number,
): [Vec3, Vec3][] {
  const segments: [Vec3, Vec3][] = []
  const dx = (x1 - x0) / cells
  const dz = (z1 - z0) / cells
  for (let i = 0; i < cells; i++)
    for (let j = 0; j < cells; j++) {
      const corners = [
        [x0 + i * dx, z0 + j * dz],
        [x0 + (i + 1) * dx, z0 + j * dz],
        [x0 + (i + 1) * dx, z0 + (j + 1) * dz],
        [x0 + i * dx, z0 + (j + 1) * dz],
      ] as const
      const hits: Vec3[] = []
      corners.forEach(([ax, az], k) => {
        const [bx, bz] = corners[(k + 1) % 4]!
        const a = relief(ax, az) - level
        const b = relief(bx, bz) - level
        if (a >= 0 === b >= 0) return
        const t = a / (a - b)
        hits.push({ x: ax + (bx - ax) * t, y: level, z: az + (bz - az) * t })
      })
      for (let k = 0; k + 1 < hits.length; k += 2) segments.push([hits[k]!, hits[k + 1]!])
    }
  return segments
}

/** A round step that gives a readable number of contours for the height difference. */
export function contourStep(difference: number): number {
  return [0.1, 0.25, 0.5, 1, 2].find((step) => difference / step <= 9) ?? 5
}

/**
 * Cut and fill of a level platform on an even slope, m3. `offset` is the height of the platform above the ground
 * in the middle of it, `depth` its size along the slope, `length` across it.
 */
export function cutAndFill(slope: number, offset: number, depth: number, length: number) {
  const tan = Math.tan((slope * Math.PI) / 180)
  if (tan < 1e-6)
    return { cut: Math.max(0, -offset) * depth * length, fill: Math.max(0, offset) * depth * length }
  /** Distance from the middle to the line where the platform meets the ground. */
  const shift = Math.min(depth / 2, Math.max(-depth / 2, offset / tan))
  const strip = (from: number, to: number) => (tan * (to * to - from * from)) / 2 - offset * (to - from)
  return {
    cut: strip(shift, depth / 2) * length,
    fill: -strip(-depth / 2, shift) * length,
  }
}
