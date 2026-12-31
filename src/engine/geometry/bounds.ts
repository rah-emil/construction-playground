import type { Primitive, Vec3 } from '@/domain/geometry'

export interface Bounds {
  min: Vec3
  max: Vec3
}

/** Exact axis-aligned bounds of primitives (tubes and slanted cylinders: slightly generous). */
export function boundsOf(primitives: readonly Primitive[]): Bounds | null {
  const min = { x: Infinity, y: Infinity, z: Infinity }
  const max = { x: -Infinity, y: -Infinity, z: -Infinity }
  const put = (x: number, y: number, z: number, r = 0): void => {
    min.x = Math.min(min.x, x - r)
    min.y = Math.min(min.y, y - r)
    min.z = Math.min(min.z, z - r)
    max.x = Math.max(max.x, x + r)
    max.y = Math.max(max.y, y + r)
    max.z = Math.max(max.z, z + r)
  }
  for (const p of primitives) {
    if (p.type === 'box') {
      const angle = ((p.rotY ?? 0) * Math.PI) / 180
      const c = Math.abs(Math.cos(angle))
      const s = Math.abs(Math.sin(angle))
      const hx = (p.size.x * c + p.size.z * s) / 2
      const hz = (p.size.x * s + p.size.z * c) / 2
      put(p.center.x - hx, p.center.y - p.size.y / 2, p.center.z - hz)
      put(p.center.x + hx, p.center.y + p.size.y / 2, p.center.z + hz)
    } else if (p.type === 'cylinder') {
      const l = Math.hypot(p.to.x - p.from.x, p.to.y - p.from.y, p.to.z - p.from.z) || 1
      const ends = [
        [p.from, p.radius],
        [p.to, p.radiusTo ?? p.radius],
      ] as const
      for (const [end, r] of ends) {
        const reach = (d: number): number => r * Math.sqrt(Math.max(0, 1 - (d / l) ** 2))
        const rx = reach(p.to.x - p.from.x)
        const ry = reach(p.to.y - p.from.y)
        const rz = reach(p.to.z - p.from.z)
        put(end.x - rx, end.y - ry, end.z - rz)
        put(end.x + rx, end.y + ry, end.z + rz)
      }
    } else if (p.type === 'tube') {
      for (const point of p.points) put(point.x, point.y, point.z, p.radius)
    } else if (p.type === 'prism') {
      for (const point of p.polygon) {
        put(point.x, p.y0, point.z)
        put(point.x, p.y1, point.z)
      }
    } else if (p.type === 'sphere') {
      put(p.center.x, p.center.y, p.center.z, p.radius)
    } else {
      for (const y of p.top) put(p.x0, y, p.z0)
      for (const y of p.bottom) put(p.x1, y, p.z1)
    }
  }
  return min.x <= max.x ? { min, max } : null
}

export function unionBounds(list: Iterable<Bounds>): Bounds | null {
  let result: Bounds | null = null
  for (const b of list) {
    result = result
      ? {
          min: {
            x: Math.min(result.min.x, b.min.x),
            y: Math.min(result.min.y, b.min.y),
            z: Math.min(result.min.z, b.min.z),
          },
          max: {
            x: Math.max(result.max.x, b.max.x),
            y: Math.max(result.max.y, b.max.y),
            z: Math.max(result.max.z, b.max.z),
          },
        }
      : b
  }
  return result
}

export function centreOf(b: Bounds): Vec3 {
  return { x: (b.min.x + b.max.x) / 2, y: (b.min.y + b.max.y) / 2, z: (b.min.z + b.max.z) / 2 }
}
