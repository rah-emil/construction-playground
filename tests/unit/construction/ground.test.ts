import { describe, expect, it } from 'vitest'
import { SOILS } from '@/environment'
import type { BuildingElement, BuildingModel } from '@/domain/building'
import type { GridSolidPrimitive } from '@/domain/geometry'
import { validateModel } from '@/construction'
import { build, byId, quantity } from './helpers'

/** Top and bottom of an element at a point of the plan, or null where it is absent. */
function heights(element: BuildingElement, x: number, z: number): [bottom: number, top: number] | null {
  for (const g of element.geometry.filter((p): p is GridSolidPrimitive => p.type === 'gridSolid')) {
    if (x < g.x0 || x > g.x1 || z < g.z0 || z > g.z1) continue
    const u = ((x - g.x0) / (g.x1 - g.x0)) * g.nx
    const v = ((z - g.z0) / (g.z1 - g.z0)) * g.nz
    const i = Math.min(g.nx - 1, Math.floor(u))
    const j = Math.min(g.nz - 1, Math.floor(v))
    const at = (h: number[]) => {
      const q = (a: number, b: number) => h[(j + b) * (g.nx + 1) + i + a]!
      const [s, t] = [u - i, v - j]
      return (q(0, 0) * (1 - s) + q(1, 0) * s) * (1 - t) + (q(0, 1) * (1 - s) + q(1, 1) * s) * t
    }
    return [at(g.bottom), at(g.top)]
  }
  return null
}

const ground = (model: BuildingModel) =>
  model.elements.filter((e) => e.id.startsWith('earth.soil.') || e.id === 'earth.platform-fill')
const fact = (model: BuildingModel, id: string, key: string) =>
  Number(byId(model, id).facts![key]!.split(' ')[0]!.replace(',', '.'))

/** Points inside and outside the pit, on the platform. */
const POINTS: [number, number][] = [
  [3.1, 2.7],
  [7.3, 7.1],
  [12.2, 2.9],
  [-1.7, 4.3],
  [6.1, -3.9],
  [16.6, 8.2],
  [8.7, 11.6],
  [5, 0.2],
  [-0.4, 9],
]
const cases = SOILS.flatMap((soil) => [0, 3, 15].map((slope) => ({ id: soil.id, soil, slope })))

describe.each(cases)('$id, slope $slope', ({ soil, slope }) => {
  const model = build({}, { slope }, soil.id)
  const top = soil.layers[0]!
  // Peat is 1.8 m thick: it is replaced or piled through, not stripped as topsoil.
  const strip = top.soil !== 'organic' ? 0.2 : Math.min(0.5, top.thickness)

  it('strips the organic layer of the profile and says so', () => {
    const work = byId(model, 'earth.topsoil-heap').takeoff.find((t) => t.itemId === 'work-topsoil')!
    const [area, depth] = work.inputs.map((i) => i.value)
    expect(depth).toBeCloseTo(strip, 10)
    expect(work.quantity).toBeCloseTo(area! * strip, 8)
    expect(fact(model, 'terrain.topsoil', 'Толщина')).toBeCloseTo(strip, 10)
    const [bottom, grass] = heights(byId(model, 'terrain.topsoil'), 3, 4)!
    expect(grass - bottom).toBeCloseTo(strip, 8)
  })

  it('leaves no topsoil under the house and the platform', () => {
    if (top.soil === 'organic' && top.thickness <= 0.5)
      expect(model.elements.some((e) => e.id === 'earth.soil.1')).toBe(false)
    const natural = byId(model, 'terrain.topsoil')
    for (const [x, z] of POINTS)
      for (const e of ground(model).filter((s) => s.id !== 'earth.platform-fill')) {
        const h = heights(e, x, z)
        if (h) expect(h[1], `${e.id} at ${x}, ${z}`).toBeLessThanOrEqual(heights(natural, x, z)![0] + 1e-6)
      }
  })

  it('fills up to the platform without gaps and overlaps', () => {
    for (const [x, z] of POINTS) {
      const column = ground(model)
        .flatMap((e) => {
          const h = heights(e, x, z)
          return h && h[1] - h[0] > 1e-6 ? [h] : []
        })
        .sort((a, b) => a[0] - b[0])
      for (let i = 1; i < column.length; i++) expect(column[i]![0]).toBeCloseTo(column[i - 1]![1], 6)
      const inPit = x > -0.8 && x < 15.8 && z > -0.8 && z < 10.4
      if (!inPit) expect(column.at(-1)![1]).toBeCloseTo(-0.5, 6)
    }
  })

  it('counts the soil once', () => {
    const fill = model.elements.find((e) => e.id === 'earth.platform-fill')
    const placed = fill ? quantity(model, 'work-backfill', 'earth.platform-fill') : 0
    const bought = quantity(model, 'crushed-stone', 'earth.platform-fill')
    const dug = quantity(model, 'work-excavation', 'earth.pit')
    const back = quantity(model, 'work-backfill', 'earth.backfill')
    const removed = quantity(model, 'work-soil-removal')
    expect(dug).toBeCloseTo(model.metrics.excavationVolume, 8)
    expect(bought).toBeLessThanOrEqual(placed + 1e-9)
    // Everything dug is put back, used as fill or taken away. Backfill may also need bought soil.
    expect(removed).toBeCloseTo(Math.max(0, dug - back - (placed - bought)), 6)
    if (fill) {
      const drawn = fill.geometry.reduce((sum, g) => {
        if (g.type !== 'gridSolid') return sum
        const cell = ((g.x1 - g.x0) / g.nx) * ((g.z1 - g.z0) / g.nz)
        for (let j = 0; j <= g.nz; j++)
          for (let i = 0; i <= g.nx; i++) {
            const k = j * (g.nx + 1) + i
            sum += (g.top[k]! - g.bottom[k]!) * cell * (i % g.nx ? 1 : 0.5) * (j % g.nz ? 1 : 0.5)
          }
        return sum
      }, 0)
      // The drawn surface under the pit is 1 cm lower.
      expect(Math.abs(drawn - placed)).toBeLessThan(2)
      expect(fill.name.ru).toContain('минеральн')
    }
  })

  it('is valid', () => {
    expect(validateModel(model)).toEqual([])
  })
})

it('needs 0.1 m of fill on flat loam, checked by hand', () => {
  const model = build({}, { slope: 0 }, 'loam')
  // Topsoil 0.3 m: bare soil at -0.6, platform at -0.5. Platform 20.3 x 19.4 without the pit 16.6 x 11.2, slab bed 6 x 0.05 inside.
  const outside = (20.3 * 19.4 - 16.6 * 11.2) * 0.1
  const fill = quantity(model, 'work-backfill', 'earth.platform-fill')
  expect(fill).toBeGreaterThan(outside)
  expect(fill).toBeLessThan(outside + 144 * 0.1)
})
