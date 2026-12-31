import type { GridSolidPrimitive } from '@/domain/geometry'
import { NO_EDGE, type MeshWriter, type Triple } from './writer'

/** Neighbouring cells that differ less than this are shaded as one smooth surface; sharper folds get an edge line. */
const SMOOTH = Math.cos((32 * Math.PI) / 180)
const MIN_THICKNESS = 1e-4

/** Height differences below this are one continuous surface. */
const FLUSH = 0.01

/** Top and bottom of a grid at a point, or null outside it. */
function heightsAt(grid: GridSolidPrimitive, x: number, z: number): { top: number; bottom: number } | null {
  const u = ((x - grid.x0) / (grid.x1 - grid.x0)) * grid.nx
  const v = ((z - grid.z0) / (grid.z1 - grid.z0)) * grid.nz
  if (u < 0 || v < 0 || u > grid.nx || v > grid.nz) return null
  const ix = Math.min(Math.floor(u), grid.nx - 1)
  const iz = Math.min(Math.floor(v), grid.nz - 1)
  const sample = (field: number[]): number => {
    const at = (i: number, j: number): number => field[(iz + j) * (grid.nx + 1) + ix + i]!
    const s = u - ix
    const t = v - iz
    return (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t
  }
  return { top: sample(grid.top), bottom: sample(grid.bottom) }
}

/**
 * Closed solid between two height fields: top, bottom and skirts, also around cells where the layer is absent.
 * `others` are the remaining tiles of the same element: no edge line is drawn where they continue the surface.
 */
export function writeGridSolid(
  writer: MeshWriter,
  grid: GridSolidPrimitive,
  others: readonly GridSolidPrimitive[] = [],
): void {
  const { nx, nz, x0, z0, x1, z1, top, bottom } = grid
  const dx = (x1 - x0) / nx
  const dz = (z1 - z0) / nz
  const at = (ix: number, iz: number): number => iz * (nx + 1) + ix
  const x = (ix: number): number => x0 + dx * ix
  const z = (iz: number): number => z0 + dz * iz
  const inside = (ix: number, iz: number): boolean => ix >= 0 && iz >= 0 && ix < nx && iz < nz

  const solid = new Array<boolean>(nx * nz)
  const present = (ix: number, iz: number): boolean => inside(ix, iz) && solid[iz * nx + ix]!
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      solid[iz * nx + ix] = [at(ix, iz), at(ix + 1, iz), at(ix, iz + 1), at(ix + 1, iz + 1)].some(
        (i) => top[i]! - bottom[i]! > MIN_THICKNESS,
      )
    }
  }

  /** Another tile carries on this face beyond the side between cell (ix, iz) and its missing neighbour (jx, jz). */
  const continued = (ix: number, iz: number, jx: number, jz: number, face: 'top' | 'bottom'): boolean => {
    if (inside(jx, jz) || others.length === 0) return false
    // Middle of the shared side, and a point just across it.
    const mx = x(ix + 0.5 + (jx - ix) / 2)
    const mz = z(iz + 0.5 + (jz - iz) / 2)
    const here = heightsAt(grid, mx, mz)
    return others.some((other) => {
      const there = heightsAt(other, mx + (jx - ix) * 1e-3, mz + (jz - iz) * 1e-3)
      if (!there || !here || there.top - there.bottom < MIN_THICKNESS) return false
      return Math.abs(there[face] - here[face]) < FLUSH
    })
  }

  const writeSurface = (heights: number[], up: boolean): void => {
    const sign = up ? 1 : -1
    const normals: Triple[] = new Array(nx * nz)
    for (let iz = 0; iz < nz; iz++) {
      for (let ix = 0; ix < nx; ix++) {
        const a = heights[at(ix, iz)]!
        const b = heights[at(ix + 1, iz)]!
        const c = heights[at(ix + 1, iz + 1)]!
        const d = heights[at(ix, iz + 1)]!
        const gx = (b + c - a - d) / (2 * dx)
        const gz = (c + d - a - b) / (2 * dz)
        const l = Math.hypot(gx, 1, gz)
        normals[iz * nx + ix] = [(-gx / l) * sign, sign / l, (-gz / l) * sign]
      }
    }
    const similar = (n: Triple, m: Triple): boolean => n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > SMOOTH
    for (let iz = 0; iz < nz; iz++) {
      for (let ix = 0; ix < nx; ix++) {
        if (!present(ix, iz)) continue
        const own = normals[iz * nx + ix]!
        const folded = (jx: number, jz: number): boolean =>
          present(jx, jz)
            ? !similar(own, normals[jz * nx + jx]!)
            : !continued(ix, iz, jx, jz, up ? 'top' : 'bottom')
        const west = folded(ix - 1, iz)
        const east = folded(ix + 1, iz)
        const south = folded(ix, iz - 1)
        const north = folded(ix, iz + 1)
        const corner = (cx: 0 | 1, cz: 0 | 1): number => {
          let sx = 0
          let sy = 0
          let sz = 0
          for (const jz of [iz + cz - 1, iz + cz]) {
            for (const jx of [ix + cx - 1, ix + cx]) {
              if (!present(jx, jz)) continue
              const m = normals[jz * nx + jx]!
              if (!similar(own, m)) continue
              sx += m[0]
              sy += m[1]
              sz += m[2]
            }
          }
          const l = Math.hypot(sx, sy, sz) || 1
          const px = x(ix + cx)
          const pz = z(iz + cz)
          const py = heights[at(ix + cx, iz + cz)]!
          // Steep pit walls take the texture from the side, so it does not stretch.
          const steep = Math.abs(own[1]) < 0.6
          const u = steep && Math.abs(own[0]) > Math.abs(own[2]) ? pz : px
          return writer.vertex([px, py, pz], [sx / l, sy / l, sz / l], u, steep ? py : pz, [
            west ? cx * dx : NO_EDGE,
            east ? (1 - cx) * dx : NO_EDGE,
            south ? cz * dz : NO_EDGE,
            north ? (1 - cz) * dz : NO_EDGE,
          ])
        }
        writer.quad(corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1))
      }
    }
  }
  writeSurface(top, true)
  writeSurface(bottom, false)

  const skirt = (ax: number, az: number, bx: number, bz: number, normal: Triple): void => {
    const put = (ix: number, iz: number, upper: boolean): number => {
      const i = at(ix, iz)
      const thickness = top[i]! - bottom[i]!
      const y = upper ? top[i]! : bottom[i]!
      return writer.vertex([x(ix), y, z(iz)], normal, normal[0] !== 0 ? z(iz) : x(ix), y, [
        NO_EDGE,
        NO_EDGE,
        upper ? thickness : 0,
        upper ? 0 : thickness,
      ])
    }
    writer.quad(put(ax, az, false), put(bx, bz, false), put(bx, bz, true), put(ax, az, true))
  }
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      if (!present(ix, iz)) continue
      const side = (jx: number, jz: number, write: () => void): void => {
        if (present(jx, jz)) return
        const joined = continued(ix, iz, jx, jz, 'top') && continued(ix, iz, jx, jz, 'bottom')
        if (joined) writer.innerWall(write)
        else write()
      }
      side(ix - 1, iz, () => skirt(ix, iz, ix, iz + 1, [-1, 0, 0]))
      side(ix + 1, iz, () => skirt(ix + 1, iz, ix + 1, iz + 1, [1, 0, 0]))
      side(ix, iz - 1, () => skirt(ix, iz, ix + 1, iz, [0, 0, -1]))
      side(ix, iz + 1, () => skirt(ix, iz + 1, ix + 1, iz + 1, [0, 0, 1]))
    }
  }
}
