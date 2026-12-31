import type { BoxPrimitive, GridSolidPrimitive, Primitive, TubePrimitive, Vec3 } from '@/domain/geometry'
import type { Rect } from './rects'

export const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z })

/** Box from two opposite corners. */
export function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): BoxPrimitive {
  return {
    type: 'box',
    center: v3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
    size: v3(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)),
  }
}

/** Box over a plan rectangle (u = x, v = z). */
export const slab = (r: Rect, y0: number, y1: number): BoxPrimitive => box(r.u0, y0, r.v0, r.u1, y1, r.v1)

export function cyl(from: Vec3, to: Vec3, radius: number, radiusTo?: number): Primitive {
  return radiusTo === undefined
    ? { type: 'cylinder', from, to, radius }
    : { type: 'cylinder', from, to, radius, radiusTo }
}

/** Tube without repeated points. */
export function tube(points: Vec3[], radius: number): TubePrimitive {
  const clean = points.filter((p, i) => i === 0 || distance(p, points[i - 1]!) > 1e-4)
  return { type: 'tube', points: clean, radius }
}

/** Horizontal rail around a plan rectangle. */
export const railLoop = (r: Rect, y: number, radius = 0.022): Primitive[] => [
  cyl(v3(r.u0, y, r.v0), v3(r.u1, y, r.v0), radius),
  cyl(v3(r.u0, y, r.v1), v3(r.u1, y, r.v1), radius),
  cyl(v3(r.u0, y, r.v0), v3(r.u0, y, r.v1), radius),
  cyl(v3(r.u1, y, r.v0), v3(r.u1, y, r.v1), radius),
]

export const sphere = (x: number, y: number, z: number, radius: number): Primitive => ({
  type: 'sphere',
  center: v3(x, y, z),
  radius,
})

export type Surface = (x: number, z: number) => number

/** Solid between two surfaces over a plan rectangle. */
export function gridSolid(
  r: Rect,
  nx: number,
  nz: number,
  top: Surface,
  bottom: Surface,
): GridSolidPrimitive {
  const tops: number[] = []
  const bottoms: number[] = []
  for (let iz = 0; iz <= nz; iz++) {
    for (let ix = 0; ix <= nx; ix++) {
      const x = r.u0 + ((r.u1 - r.u0) * ix) / nx
      const z = r.v0 + ((r.v1 - r.v0) * iz) / nz
      tops.push(top(x, z))
      bottoms.push(bottom(x, z))
    }
  }
  return { type: 'gridSolid', x0: r.u0, z0: r.v0, x1: r.u1, z1: r.v1, nx, nz, top: tops, bottom: bottoms }
}

export const distance = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

/** Length of tubes and cylinders, m. Other primitives have none. */
export function runLength(primitives: Primitive[]): number {
  return primitives.reduce((sum, p) => {
    if (p.type === 'cylinder') return sum + distance(p.from, p.to)
    if (p.type === 'tube')
      return sum + p.points.slice(1).reduce((s, q, i) => s + distance(p.points[i]!, q), 0)
    return sum
  }, 0)
}

/** Volume of boxes, cylinders and grid solids, m3. */
export function volumeOf(primitives: Primitive[]): number {
  return primitives.reduce((sum, p) => {
    if (p.type === 'box') return sum + p.size.x * p.size.y * p.size.z
    if (p.type === 'cylinder') {
      const b = p.radiusTo ?? p.radius
      return sum + (Math.PI * distance(p.from, p.to) * (p.radius ** 2 + p.radius * b + b ** 2)) / 3
    }
    if (p.type === 'gridSolid') return sum + gridVolume(p)
    return sum
  }, 0)
}

function gridVolume(g: GridSolidPrimitive): number {
  const cell = ((g.x1 - g.x0) / g.nx) * ((g.z1 - g.z0) / g.nz)
  let total = 0
  for (let iz = 0; iz <= g.nz; iz++) {
    for (let ix = 0; ix <= g.nx; ix++) {
      const i = iz * (g.nx + 1) + ix
      const weight = (ix === 0 || ix === g.nx ? 0.5 : 1) * (iz === 0 || iz === g.nz ? 0.5 : 1)
      total += (g.top[i]! - g.bottom[i]!) * weight
    }
  }
  return total * cell
}

/** Plan area of boxes, m2. */
export function planArea(primitives: Primitive[]): number {
  return primitives.reduce((sum, p) => {
    if (p.type === 'box') return sum + p.size.x * p.size.z
    if (p.type === 'gridSolid') return sum + (p.x1 - p.x0) * (p.z1 - p.z0)
    return sum
  }, 0)
}

/** Area of the biggest face of each box: walls, boards, coats. */
export function faceArea(primitives: Primitive[]): number {
  return primitives.reduce((sum, p) => {
    if (p.type !== 'box') return sum
    const [a, b] = [p.size.x, p.size.y, p.size.z].sort((m, n) => n - m)
    return sum + a! * b!
  }, 0)
}
