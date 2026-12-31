/**
 * Procedural surface patterns, pure and seeded: the same pixels on every machine.
 * RGB = brightness around NEUTRAL (multiplied by the material colour), alpha = 1 - share of joint (mortar, grout).
 */
import type { SurfacePattern } from '@/domain/catalog'

export interface PatternSpec {
  /** Default size of one repeat (one brick, one tile, one patch), m. */
  scale: number
  /** How many repeats the texture holds along each side. */
  repeats: number
  /** Joint colour, 0..1. */
  joint: readonly [number, number, number]
  gloss: number
  opacity: number
  textured: boolean
}

const spec = (
  scale: number,
  repeats: number,
  gloss = 0.03,
  joint: PatternSpec['joint'] = [0.8, 0.79, 0.76],
  opacity = 1,
  textured = true,
): PatternSpec => ({ scale, repeats, gloss, joint, opacity, textured })

export const PATTERNS: Record<SurfacePattern, PatternSpec> = {
  plain: spec(1, 1, 0.04, undefined, 1, false),
  brick: spec(0.25, 2),
  block: spec(0.5, 2),
  concrete: spec(2, 1),
  wood: spec(1.2, 1, 0.06),
  tile: spec(0.6, 2, 0.18, [0.72, 0.72, 0.71]),
  soil: spec(1.6, 1, 0),
  gravel: spec(0.5, 1, 0.02),
  grass: spec(1.4, 1, 0),
  insulation: spec(0.6, 1, 0),
  metal: spec(0.4, 1, 0.45),
  water: spec(3, 1, 0.5, undefined, 0.55),
  glass: spec(1, 1, 0.6, undefined, 0.32, false),
}

export const PATTERN_SIZE = 256
export const NEUTRAL = 0.88

function hash(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 2147483647)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

const wrap = (v: number, n: number): number => ((v % n) + n) % n
const smooth = (t: number): number => t * t * (3 - 2 * t)

/** Value noise that repeats after `nx` x `ny` cells, 0..1. */
function noise(u: number, v: number, nx: number, ny: number, seed: number): number {
  const x = u * nx
  const y = v * ny
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = smooth(x - ix)
  const fy = smooth(y - iy)
  const at = (dx: number, dy: number): number => hash(wrap(ix + dx, nx), wrap(iy + dy, ny), seed)
  return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy
}

function fractal(u: number, v: number, n: number, seed: number): number {
  return (
    noise(u, v, n, n, seed) * 0.5 +
    noise(u, v, n * 2, n * 2, seed + 1) * 0.3 +
    noise(u, v, n * 4, n * 4, seed + 2) * 0.2
  )
}

/** Distance to the nearest and second nearest random point, and the id of the nearest one. */
function cells(u: number, v: number, n: number, seed: number): { edge: number; id: number } {
  const x = u * n
  const y = v * n
  let first = 9
  let second = 9
  let id = 0
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = Math.floor(x) + dx
      const cy = Math.floor(y) + dy
      const wx = wrap(cx, n)
      const wy = wrap(cy, n)
      const d = Math.hypot(
        cx + 0.15 + 0.7 * hash(wx, wy, seed) - x,
        cy + 0.15 + 0.7 * hash(wx, wy, seed + 7) - y,
      )
      if (d < first) {
        second = first
        first = d
        id = hash(wx, wy, seed + 13)
      } else if (d < second) second = d
    }
  }
  return { edge: second - first, id }
}

/** Masonry in running bond. `u`, `v` over the whole texture. */
function masonry(
  u: number,
  v: number,
  columns: number,
  rows: number,
  jointU: number,
  jointV: number,
  seed: number,
): [number, number] {
  const row = Math.min(rows - 1, Math.floor(v * rows))
  const x = u * columns + (row % 2) * 0.5
  const column = wrap(Math.floor(x), columns)
  const fx = x - Math.floor(x)
  const fy = v * rows - row
  const joint = Math.min(fx, 1 - fx) < jointU / 2 || Math.min(fy, 1 - fy) < jointV / 2
  return [
    NEUTRAL + (hash(column, row, seed) - 0.5) * 0.13 + (noise(u, v, 64, 64, seed) - 0.5) * 0.07,
    joint ? 1 : 0,
  ]
}

/** Brightness and joint share at a point, u and v in 0..1. */
export function samplePattern(pattern: SurfacePattern, u: number, v: number): [number, number] {
  switch (pattern) {
    case 'brick':
      return masonry(u, v, 2, 6, 0.045, 0.14, 11)
    case 'block':
      return masonry(u, v, 2, 4, 0.022, 0.045, 12)
    case 'tile': {
      const fx = wrap(u * 2, 1)
      const fy = wrap(v * 2, 1)
      const tone = hash(Math.floor(u * 2), Math.floor(v * 2), 5)
      const joint = Math.min(fx, 1 - fx, fy, 1 - fy) < 0.008
      return [NEUTRAL + (tone - 0.5) * 0.045 + (fractal(u, v, 6, 6) - 0.5) * 0.05, joint ? 1 : 0]
    }
    case 'concrete': {
      const pore = hash(Math.floor(u * 256), Math.floor(v * 256), 3) > 0.996 ? -0.12 : 0
      return [
        NEUTRAL + (fractal(u, v, 5, 1) - 0.5) * 0.14 + (noise(u, v, 128, 128, 2) - 0.5) * 0.05 + pore,
        0,
      ]
    }
    case 'wood': {
      const waves = noise(u, v, 3, 14, 21) + noise(u, v, 6, 50, 22) * 0.6 + noise(u, v, 10, 128, 23) * 0.35
      return [NEUTRAL + (waves / 1.95 - 0.5) * 0.36, 0]
    }
    case 'soil': {
      const stone = cells(u, v, 9, 31)
      const pebble = stone.id > 0.8 && stone.edge > 0.34 ? 0.12 : 0
      return [
        NEUTRAL + (fractal(u, v, 8, 32) - 0.5) * 0.34 + (noise(u, v, 128, 128, 33) - 0.5) * 0.12 + pebble,
        0,
      ]
    }
    case 'gravel': {
      const stone = cells(u, v, 12, 41)
      return [NEUTRAL - 0.05 + (stone.id - 0.5) * 0.24 - (stone.edge < 0.12 ? 0.26 : 0), 0]
    }
    case 'grass': {
      const blades = noise(u, v, 128, 40, 51) * 0.6 + noise(u, v, 60, 128, 52) * 0.4
      return [NEUTRAL + (blades - 0.5) * 0.3 + (fractal(u, v, 4, 53) - 0.5) * 0.16, 0]
    }
    case 'insulation': {
      const wave = Math.abs(wrap(v * 4 + Math.sin(u * Math.PI * 4) * 0.28, 1) - 0.5)
      return [NEUTRAL + 0.05 - (wave < 0.05 ? 0.13 : 0) + (noise(u, v, 100, 100, 61) - 0.5) * 0.06, 0]
    }
    case 'metal':
      return [NEUTRAL + (noise(u, v, 2, 128, 71) - 0.5) * 0.08, 0]
    case 'water':
      return [NEUTRAL + (fractal(u, v, 5, 81) - 0.5) * 0.2, 0]
    default:
      return [NEUTRAL, 0]
  }
}

const cache = new Map<SurfacePattern, Uint8Array>()

/** RGBA pixels, PATTERN_SIZE x PATTERN_SIZE. */
export function patternPixels(pattern: SurfacePattern): Uint8Array {
  const known = cache.get(pattern)
  if (known) return known
  const pixels = new Uint8Array(PATTERN_SIZE * PATTERN_SIZE * 4)
  for (let y = 0; y < PATTERN_SIZE; y++) {
    for (let x = 0; x < PATTERN_SIZE; x++) {
      const [light, joint] = samplePattern(pattern, (x + 0.5) / PATTERN_SIZE, (y + 0.5) / PATTERN_SIZE)
      const byte = Math.round(Math.max(0, Math.min(1, light)) * 255)
      pixels.set([byte, byte, byte, Math.round(255 * (1 - joint))], (y * PATTERN_SIZE + x) * 4)
    }
  }
  cache.set(pattern, pixels)
  return pixels
}
