import type { MaterialLook } from '@/domain/catalog'
import type { GridSolidPrimitive } from '@/domain/geometry'
import type { SoilLayer } from '@/domain/environment'
import { degToRad } from '@/utils/units'
import { PLOT, SIZE } from '../params'
import type { Plan } from '../plan'
import type { FoundationLayout, Region } from './foundation-layout'
import { grow, intersect, partition, rect, rectArea, type Rect } from './rects'
import { gridSolid, type Surface } from './shapes'

export const PLOT_RECT: Rect = rect(PLOT.x0, PLOT.z0, PLOT.x1, PLOT.z1)
export const POOL = { x0: 2, z0: -8.4, x1: 9, z1: -4.9, depth: 1.5, wall: 0.2 } as const
const BANK = 1 / 1.5 // slope of cut and fill banks: 1 up for 1.5 along

export interface Terrain {
  slope: number
  /** Undisturbed ground with grass. */
  natural: Surface
  /** Level part around the house. */
  platform: Rect
  /** Area where the topsoil is removed: platform and banks. */
  zone: Rect
  /** Bare soil after grading. */
  graded: Surface
  /** Finished ground with topsoil put back. */
  finished: Surface
  /** Soil cut and filled by grading, without the pit, m3. */
  cut: number
  fill: number
}

export function createTerrain(
  slopeDegrees: number,
  plan: Plan,
  platformLevel: number,
  pool: boolean,
): Terrain {
  const tan = Math.tan(degToRad(Math.max(0, slopeDegrees)))
  const { length: L, width: W } = plan
  const natural: Surface = (_x, z) => platformLevel + SIZE.topsoil + tan * (z - W / 2)
  const bare: Surface = (x, z) => natural(x, z) - SIZE.topsoil
  const platform = rect(-2.8, pool ? -9 : -7, Math.min(L + 2.5, 18.7), W + 2.8)
  const fillHeight = platformLevel - bare(0, platform.v0)
  const cutHeight = bare(0, platform.v1) - platformLevel
  // Length of the bank until it meets the natural slope, limited by the plot border.
  const bank = (height: number, along: number, available: number) => {
    if (height < 1e-6) return { length: 0, k: BANK }
    const wanted = BANK > along + 0.05 ? height / (BANK - along) : Infinity
    const length = Math.min(wanted, available)
    return { length, k: height / length + along }
  }
  const s = bank(fillHeight, tan, platform.v0 - PLOT.z0)
  const n = bank(cutHeight, tan, PLOT.z1 - platform.v1)
  const worst = Math.max(fillHeight, cutHeight)
  const w = bank(worst, 0, platform.u0 - PLOT.x0)
  const e = bank(worst, 0, PLOT.x1 - platform.u1)
  const zone = rect(
    platform.u0 - w.length,
    platform.v0 - s.length,
    platform.u1 + e.length,
    platform.v1 + n.length,
  )
  const inZone = (x: number, z: number) =>
    x >= zone.u0 - 1e-9 && x <= zone.u1 + 1e-9 && z >= zone.v0 - 1e-9 && z <= zone.v1 + 1e-9
  const graded: Surface = (x, z) => {
    const b = bare(x, z)
    const rise = Math.max(
      (platform.u0 - x) * w.k,
      (x - platform.u1) * e.k,
      (platform.v0 - z) * s.k,
      (z - platform.v1) * n.k,
      0,
    )
    return Math.min(platformLevel + rise, Math.max(platformLevel - rise, b))
  }
  const finished: Surface = (x, z) => (inZone(x, z) ? graded(x, z) + SIZE.topsoil : natural(x, z))

  let cut = 0
  let fill = 0
  if (tan > 0) {
    const nx = 40
    const nz = 60
    const cell = rectArea(zone) / (nx * nz)
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nz; j++) {
        const x = zone.u0 + ((i + 0.5) * (zone.u1 - zone.u0)) / nx
        const z = zone.v0 + ((j + 0.5) * (zone.v1 - zone.v0)) / nz
        const d = bare(x, z) - graded(x, z)
        if (d > 0) cut += d * cell
        else fill -= d * cell
      }
    }
  }
  return { slope: slopeDegrees, natural, platform, zone, graded, finished, cut, fill }
}

/** Each soil layer keeps the colour of its profile, so borders are visible on a cut. */
export function soilLook(layer: SoilLayer): MaterialLook {
  const stony = layer.soil === 'rock' || layer.soil === 'gravel'
  return { color: layer.color, pattern: stony ? 'gravel' : 'soil', scale: 1.5 }
}

/** Grid step where banks bend a surface. Coarser steps let the soil show through the lawn on steep plots, m. */
const CELL = 0.6

/** Plan cells that keep a surface: one cell for a plane, a grid where banks bend it. */
function cells(r: Rect, bent: boolean): [number, number] {
  if (!bent) return [1, 1]
  return [Math.max(1, Math.ceil((r.u1 - r.u0) / CELL)), Math.max(1, Math.ceil((r.v1 - r.v0) / CELL))]
}

/** Solid of constant or varying thickness under a surface, outside the given rectangles. */
export function blanket(
  area: Rect,
  holes: Rect[],
  top: Surface,
  bottom: Surface,
  bent = false,
): GridSolidPrimitive[] {
  const parts = partition<1>(
    area,
    holes.map((h) => ({ rect: h, value: null })),
    1,
  )
  return parts.map(({ rect: r }) => {
    const [nx, nz] = cells(r, bent)
    return gridSolid(r, nx, nz, top, bottom)
  })
}

export interface SoilBody {
  layer: SoilLayer
  index: number
  geometry: GridSolidPrimitive[]
}

/** Soil layers follow the natural slope; everything above the current surface is cut off. */
export function soilBodies(
  layers: SoilLayer[],
  depth: number,
  terrain: Terrain,
  pit: Region[] | null,
): SoilBody[] {
  const areas = pit
    ? partition<number>(
        PLOT_RECT,
        pit.map((p) => ({ rect: p.rect, value: p.under - 0.01 })),
        Infinity,
      )
    : [{ rect: PLOT_RECT, value: Infinity }]
  // The profile starts at the grass, the stripped topsoil is already drawn by the terrain.
  let above = -SIZE.topsoil
  let first = -1
  return layers.flatMap((layer, index) => {
    const from = Math.max(0, above)
    const to = index === layers.length - 1 ? depth : Math.min(depth, above + layer.thickness)
    above = to
    if (to - from < 0.01) return []
    if (first < 0) first = index
    const geometry = areas.flatMap(({ rect: r, value }) => {
      const bare: Surface = (x, z) => terrain.natural(x, z) - SIZE.topsoil
      const surface: Surface =
        value !== Infinity ? () => value : pit && intersect(r, terrain.zone) ? terrain.graded : bare
      // Fill on the low side of the slope is drawn as a part of the top layer.
      const topOf: Surface = (x, z) => (index === first ? surface(x, z) : bare(x, z) - from)
      const bottomOf: Surface = (x, z) => bare(x, z) - to
      const top: Surface = (x, z) => {
        const y = Math.min(topOf(x, z), surface(x, z))
        return bottomOf(x, z) >= surface(x, z) - 1e-6 ? surface(x, z) - 0.03 : y
      }
      const bottom: Surface = (x, z) => Math.min(bottomOf(x, z), top(x, z))
      const [nx, nz] = cells(r, terrain.slope > 0 && (value === Infinity ? pit !== null : true))
      const solid = gridSolid(r, nx, nz, top, bottom)
      return solid.top.some((t, i) => t - solid.bottom[i]! > 0.005) ? [solid] : []
    })
    return geometry.length ? [{ layer, index, geometry }] : []
  })
}

/** Groundwater under the natural surface, or lowered below the pit once it is dug. */
export function waterBody(
  terrain: Terrain,
  waterDepth: number,
  depth: number,
  pit: Region[] | null,
): GridSolidPrimitive[] {
  const area = grow(PLOT_RECT, -0.03)
  const level: Surface = (x, z) => terrain.natural(x, z) - Math.max(waterDepth, 0.05)
  const bottom: Surface = (x, z) => terrain.natural(x, z) - SIZE.topsoil - depth - 0.02
  if (!pit) return [gridSolid(area, 1, 1, level, bottom)]
  return partition<number>(
    area,
    pit.map((p) => ({ rect: p.rect, value: p.under - 0.06 })),
    Infinity,
  ).map(({ rect: r, value }) => {
    const bent = terrain.slope > 0
    const [nx, nz] = cells(r, bent)
    const surface: Surface =
      value !== Infinity
        ? () => value
        : (x, z) => (intersect(r, terrain.zone) ? terrain.graded(x, z) - 0.05 : Infinity)
    const top: Surface = (x, z) => Math.max(bottom(x, z), Math.min(level(x, z), surface(x, z)))
    return gridSolid(r, nx, nz, top, bottom)
  })
}

/** Soil taken out of the pit below the platform, m3. */
export function pitVolume(foundation: FoundationLayout, platformLevel: number): number {
  return foundation.soilLevels.reduce((sum, r) => sum + rectArea(r.rect) * (platformLevel - r.under), 0)
}

export const poolRect = (): Rect => grow(rect(POOL.x0, POOL.z0, POOL.x1, POOL.z1), POOL.wall)
