import type { MaterialLook } from '@/domain/catalog'
import type { GridSolidPrimitive } from '@/domain/geometry'
import type { SoilLayer } from '@/domain/environment'
import { degToRad } from '@/utils/units'
import { PLOT, SIZE } from '../params'
import type { Plan } from '../plan'
import type { FoundationLayout, Region } from './foundation-layout'
import { grow, partition, rect, rectArea, type Rect } from './rects'
import { gridSolid, type Surface } from './shapes'

export const PLOT_RECT: Rect = rect(PLOT.x0, PLOT.z0, PLOT.x1, PLOT.z1)
export const POOL = { x0: 2, z0: -8.4, x1: 9, z1: -4.9, depth: 1.5, wall: 0.2 } as const
const BANK = 1 / 1.5 // slope of cut and fill banks: 1 up for 1.5 along

/** The platform bank is never shorter than this, so its small step stays visible, m. */
const MIN_BANK = 0.3
/** Stripping depth where the profile has no organic top layer: roots and litter, m. */
export const MIN_STRIP = 0.2
/** Deeper organic soil is peat. It is not stripped like a garden soil but replaced or crossed by piles, m. */
export const MAX_STRIP = 0.5

/** Depth of soil to strip from the whole working area: all organic layers at the top of the profile. */
export function stripDepth(layers: SoilLayer[]): number {
  let organic = 0
  for (const layer of layers) {
    if (layer.soil !== 'organic') break
    organic += layer.thickness
  }
  return organic > 0 ? Math.min(MAX_STRIP, organic) : MIN_STRIP
}

export interface Terrain {
  slope: number
  /** Depth of the stripped topsoil, m. */
  strip: number
  /** Undisturbed ground with grass. */
  natural: Surface
  /** Natural ground without the topsoil. */
  bare: Surface
  platformLevel: number
  /** Level part around the house. */
  platform: Rect
  /** Area where the topsoil is removed: platform and banks. */
  zone: Rect
  /** Mineral soil after grading. */
  graded: Surface
  /** Finished ground with topsoil put back. */
  finished: Surface
}

/**
 * The slope falls to the south, so every surface is a profile along z. The banks in the west and in the east blend this
 * profile with the untouched ground along x. All folds therefore lie on the edges of `platform` and `zone`.
 */
export function createTerrain(
  slopeDegrees: number,
  strip: number,
  plan: Plan,
  platformLevel: number,
  pool: boolean,
): Terrain {
  const tan = Math.tan(degToRad(Math.max(0, slopeDegrees)))
  const { length: L, width: W } = plan
  const ground = platformLevel + SIZE.topsoil
  const natural: Surface = (_x, z) => ground + tan * (z - W / 2)
  const bare: Surface = (x, z) => natural(x, z) - strip
  const platform = rect(-2.8, pool ? -9 : -7, Math.min(L + 2.5, 18.7), W + 2.8)
  // Above zero the ground is cut, below zero it is filled.
  const south = bare(0, platform.v0) - platformLevel
  const north = bare(0, platform.v1) - platformLevel
  /** Length of the bank until it meets the ground, which moves away from it by `along`, limited by the plot border. */
  const bank = (height: number, along: number, available: number) => {
    if (Math.abs(height) < 1e-6) return 0
    const wanted = BANK > along + 0.05 ? Math.abs(height) / (BANK - along) : Infinity
    return Math.min(Math.max(wanted, MIN_BANK), available)
  }
  const s = bank(south, south < 0 ? tan : -tan, platform.v0 - PLOT.z0)
  const n = bank(north, north > 0 ? tan : -tan, PLOT.z1 - platform.v1)
  const worst = Math.max(Math.abs(south), Math.abs(north))
  const w = bank(worst, 0, platform.u0 - PLOT.x0)
  const e = bank(worst, 0, PLOT.x1 - platform.u1)
  const zone = rect(platform.u0 - w, platform.v0 - s, platform.u1 + e, platform.v1 + n)

  /** 0 on the platform, 1 where the bank has reached the untouched ground. */
  const away = (value: number, from: number, to: number, before: number, after: number) => {
    const d = value < from ? (from - value) / before : value > to ? (value - to) / after : 0
    return Math.min(1, d)
  }
  const shaped =
    (level: number, untouched: Surface): Surface =>
    (x, z) => {
      // Straight banks along z first, then a straight blend to the untouched ground along x.
      const edge = untouched(x, z < platform.v0 ? zone.v0 : zone.v1)
      const down = away(z, platform.v0, platform.v1, s, n)
      const profile = down === 1 ? untouched(x, z) : level + (edge - level) * down
      return profile + (untouched(x, z) - profile) * away(x, platform.u0, platform.u1, w, e)
    }
  return {
    slope: slopeDegrees,
    strip,
    natural,
    bare,
    platformLevel,
    platform,
    zone,
    graded: shaped(platformLevel, bare),
    finished: shaped(ground, natural),
  }
}

/** Cuts rectangles along the folds of the terrain, so that every tile is smooth. */
export function tiles(terrain: Terrain, areas: Rect[]): Rect[] {
  const { platform: p, zone: q } = terrain
  const split = (r: Rect, values: number[], key: 'u' | 'v'): Rect[] => {
    const [from, to] = key === 'u' ? [r.u0, r.u1] : [r.v0, r.v1]
    const inside = values.filter((x) => x > from + 1e-4 && x < to - 1e-4).sort((a, b) => a - b)
    const ends = [from, ...inside.filter((x, i) => i === 0 || x - inside[i - 1]! > 1e-4), to]
    return ends
      .slice(1)
      .map((end, i) => (key === 'u' ? rect(ends[i]!, r.v0, end, r.v1) : rect(r.u0, ends[i]!, r.u1, end)))
  }
  return areas.flatMap((r) =>
    split(r, [q.u0, p.u0, p.u1, q.u1], 'u').flatMap((c) => split(c, [q.v0, p.v0, p.v1, q.v1], 'v')),
  )
}

/** Cuts a smooth tile along z where one of the functions changes its sign there. */
function atZeros(r: Rect, functions: Surface[]): Rect[] {
  const x = (r.u0 + r.u1) / 2
  let parts = [r]
  for (const f of functions) {
    parts = parts.flatMap((t) => {
      const a = f(x, t.v0)
      const b = f(x, t.v1)
      if (a * b >= 0 || Math.min(Math.abs(a), Math.abs(b)) < 1e-6) return [t]
      const z = t.v0 + ((t.v1 - t.v0) * a) / (a - b)
      if (z - t.v0 < 1e-4 || t.v1 - z < 1e-4) return [t]
      return [rect(t.u0, t.v0, t.u1, z), rect(t.u0, z, t.u1, t.v1)]
    })
  }
  return parts
}

/** Each soil layer keeps the colour of its profile, so borders are visible on a cut. */
export function soilLook(layer: SoilLayer): MaterialLook {
  const stony = layer.soil === 'rock' || layer.soil === 'gravel'
  return { color: layer.color, pattern: stony ? 'gravel' : 'soil', scale: 1.5 }
}

/** Look of the brought mineral fill: clean stony soil, unlike the dark topsoil and the local layers. */
export const FILL_LOOK: MaterialLook = { color: '#cbb68c', pattern: 'gravel', scale: 1.5 }

/** Grid step on the twisted banks in the west and in the east, m. */
const CELL = 0.5

/** Only the side banks of a sloped plot are twisted, every other tile is a plane. */
function cells(r: Rect, terrain: Terrain): [number, number] {
  const { platform: p, zone: q, slope } = terrain
  const x = (r.u0 + r.u1) / 2
  const z = (r.v0 + r.v1) / 2
  const sideBank = (x < p.u0 || x > p.u1) && x > q.u0 && x < q.u1 && z > q.v0 && z < q.v1
  if (!sideBank || slope <= 0) {
    // On flat ground only the corners of the banks are twisted.
    return sideBank && (z < p.v0 || z > p.v1) ? [2, 2] : [1, 1]
  }
  return [Math.max(1, Math.ceil((r.u1 - r.u0) / CELL)), Math.max(1, Math.ceil((r.v1 - r.v0) / CELL))]
}

/** Solid between two surfaces of the terrain, outside the given rectangles. */
export function blanket(
  terrain: Terrain,
  area: Rect,
  holes: Rect[],
  top: Surface,
  bottom: Surface,
): GridSolidPrimitive[] {
  const parts = partition<1>(
    area,
    holes.map((h) => ({ rect: h, value: null })),
    1,
  )
  return tiles(
    terrain,
    parts.map((p) => p.rect),
  ).map((r) => gridSolid(r, ...cells(r, terrain), top, bottom))
}

/** Smooth tiles of the plot with the current surface: graded ground and the bottom of the pit. */
function dugTiles(terrain: Terrain, area: Rect, pit: Region[], gap: number) {
  return partition<number>(
    area,
    pit.map((p) => ({ rect: p.rect, value: p.under - gap })),
    Infinity,
  ).flatMap(({ rect: r, value }) => {
    const surface: Surface = value === Infinity ? terrain.graded : () => value
    return tiles(terrain, [r]).map((tile) => ({ tile, surface }))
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
  const { bare } = terrain
  const areas = pit ? dugTiles(terrain, PLOT_RECT, pit, 0.01) : [{ tile: PLOT_RECT, surface: bare }]
  // The profile starts at the grass, the stripped topsoil is a separate element.
  let above = -terrain.strip
  return layers.flatMap((layer, index) => {
    const from = Math.max(0, above)
    const to = index === layers.length - 1 ? depth : Math.min(depth, above + layer.thickness)
    above += layer.thickness
    if (to - from < 0.01) return []
    const geometry = areas.flatMap(({ tile, surface }) => {
      const over: Surface = (x, z) => bare(x, z) - from - surface(x, z)
      const under: Surface = (x, z) => bare(x, z) - to - surface(x, z)
      return atZeros(tile, [over, under]).flatMap((r) => {
        const solid = gridSolid(
          r,
          ...cells(r, terrain),
          (x, z) => Math.min(bare(x, z) - from, surface(x, z)),
          (x, z) => Math.min(bare(x, z) - to, surface(x, z)),
        )
        return solid.top.some((t, i) => t - solid.bottom[i]! > 0.005) ? [solid] : []
      })
    })
    return geometry.length ? [{ layer, index, geometry }] : []
  })
}

/** Mineral fill between the stripped ground and the current surface. */
export function fillBody(terrain: Terrain, pit: Region[]): GridSolidPrimitive[] {
  const { bare } = terrain
  return dugTiles(terrain, terrain.zone, pit, 0.01).flatMap(({ tile, surface }) =>
    atZeros(tile, [(x, z) => surface(x, z) - bare(x, z)]).flatMap((r) => {
      const solid = gridSolid(r, ...cells(r, terrain), (x, z) => Math.max(surface(x, z), bare(x, z)), bare)
      return solid.top.some((t, i) => t - solid.bottom[i]! > 0.005) ? [solid] : []
    }),
  )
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
  const bottom: Surface = (x, z) => terrain.bare(x, z) - depth - 0.02
  if (!pit) return [gridSolid(area, 1, 1, level, bottom)]
  return dugTiles(terrain, area, pit, 0.06).flatMap(({ tile, surface }) => {
    const lowered: Surface = (x, z) => surface(x, z) - (surface === terrain.graded ? 0.05 : 0)
    return atZeros(tile, [(x, z) => level(x, z) - lowered(x, z)]).map((r) =>
      gridSolid(
        r,
        ...cells(r, terrain),
        (x, z) => Math.max(bottom(x, z), Math.min(level(x, z), lowered(x, z))),
        bottom,
      ),
    )
  })
}

export interface EarthVolumes {
  /** Soil dug below the platform and the natural ground, m3. */
  pit: number
  /** Soil cut off above the platform and its banks, m3. */
  cut: number
  /** Mineral fill that stays in place outside and under the pit, m3. */
  fill: number
}

/** Volumes in place. The surfaces are planes or simple twists on each tile, so the height in the centre is exact. */
export function earthVolumes(terrain: Terrain, foundation: FoundationLayout): EarthVolumes {
  const { bare, graded, platformLevel, zone } = terrain
  const sum = (areas: Rect[], height: Surface, zeros: Surface[]) =>
    areas
      .flatMap((r) => atZeros(r, zeros))
      .reduce((v, r) => v + rectArea(r) * Math.max(0, height((r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2)), 0)
  const abovePlatform: Surface = (x, z) => bare(x, z) - platformLevel
  const pit = foundation.soilLevels.reduce((v, { rect: r, under }) => {
    const dug: Surface = (x, z) => Math.min(bare(x, z), platformLevel) - under
    return v + sum(tiles(terrain, [r]), dug, [abovePlatform, (x, z) => bare(x, z) - under])
  }, 0)
  const cutHeight: Surface = (x, z) => bare(x, z) - graded(x, z)
  const cut = sum(tiles(terrain, [zone]), cutHeight, [cutHeight])
  const fill = dugTiles(terrain, zone, foundation.soilLevels, 0).reduce((v, { tile, surface }) => {
    const raised: Surface = (x, z) => surface(x, z) - bare(x, z)
    // A film under the bed is a tolerance of the pit bottom, not a layer of fill.
    const height: Surface = (x, z) => (raised(x, z) > 0.015 ? raised(x, z) : 0)
    return v + sum([tile], height, [raised])
  }, 0)
  return { pit, cut, fill }
}

export const poolRect = (): Rect => grow(rect(POOL.x0, POOL.z0, POOL.x1, POOL.z1), POOL.wall)
