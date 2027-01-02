import { describe, expect, it } from 'vitest'
import type { HouseParams } from '@/domain/building'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { elementsAt } from '@/construction'
import { build, byId } from './helpers'

const houses: [string, Partial<HouseParams>][] = [
  ['default', {}],
  ['small', { length: 13, width: 8.6, storeyHeight: 3.2, pvPanels: 18 }],
  ['large', { length: 18, width: 12, storeyHeight: 4, pvPanels: 18 }],
  ['long and narrow', { length: 18, width: 8.6, pvPanels: 18 }],
  ['short and wide', { length: 13, width: 12, pvPanels: 18 }],
  ['without PV modules', { pvPanels: 0 }],
]
const NEW = [
  'water.cold-tank',
  'water.pump',
  'water.pump-cover',
  'water.roof-pipes',
  'water.bypass',
  'water.tank-valve',
  'solar.heater',
  'device.water-heater',
  'device.water-heater-lamp',
  'panel.water',
  'cable.water-heater',
  'cable.water-pump',
  'cable.water-roof',
]
const AXES = ['x', 'y', 'z'] as const
type Bounds = [low: number, high: number][]

/** Bounds of the pieces of a primitive. A slanted tube is cut into short pieces. */
function bounds(part: Primitive): Bounds[] {
  const piece = (a: Vec3, b: Vec3, r: number): Bounds => {
    const straight = AXES.filter((k) => Math.abs(a[k] - b[k]) > 1e-6).length === 1
    return AXES.map((k) => {
      const end = straight && a[k] !== b[k] ? 0 : r
      return [Math.min(a[k], b[k]) - end, Math.max(a[k], b[k]) + end]
    })
  }
  if (part.type === 'box')
    return [AXES.map((k) => [part.center[k] - part.size[k] / 2, part.center[k] + part.size[k] / 2])]
  if (part.type === 'cylinder') return [piece(part.from, part.to, part.radius)]
  if (part.type === 'sphere') return [piece(part.center, part.center, part.radius)]
  if (part.type === 'prism') {
    const range = (k: 'x' | 'z'): [number, number] => {
      const all = part.polygon.map((p) => p[k])
      return [Math.min(...all), Math.max(...all)]
    }
    return [[range('x'), [part.y0, part.y1], range('z')]]
  }
  if (part.type === 'gridSolid') {
    const { nx, nz } = part
    const at = (lo: number, hi: number, t: number) => lo + (hi - lo) * t
    return Array.from({ length: nx * nz }, (_, n) => {
      const [i, j] = [n % nx, Math.floor(n / nx)]
      const corners = [0, 1, nx + 1, nx + 2].map((k) => j * (nx + 1) + i + k)
      return [
        [at(part.x0, part.x1, i / nx), at(part.x0, part.x1, (i + 1) / nx)],
        [Math.min(...corners.map((k) => part.bottom[k]!)), Math.max(...corners.map((k) => part.top[k]!))],
        [at(part.z0, part.z1, j / nz), at(part.z0, part.z1, (j + 1) / nz)],
      ]
    })
  }
  return part.points.slice(1).flatMap((b, i) => {
    const a = part.points[i]!
    const slanted = AXES.filter((k) => Math.abs(a[k] - b[k]) > 1e-6).length > 1
    const steps = slanted ? Math.ceil(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) / 0.05) : 1
    const at = (t: number): Vec3 => ({
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      z: a.z + (b.z - a.z) * t,
    })
    return Array.from({ length: steps }, (_, n) => piece(at(n / steps), at((n + 1) / steps), part.radius))
  })
}

/** Heights of the ends of a primitive. */
const ends = (part: Primitive) => bounds(part).flatMap((b) => b[1]!)

describe.each(houses)('cold water tank, pump and heater of the %s house', (_name, params) => {
  const model = build(params)
  const parts = (id: string) => byId(model, id).geometry
  const lines = (id: string) => parts(id).flatMap((part) => (part.type === 'tube' ? [part.points] : []))
  const inside = (p: Vec3, id: string, margin = 0.005) =>
    parts(id)
      .flatMap(bounds)
      .some((b) => AXES.every((k, i) => p[k] > b[i]![0] - margin && p[k] < b[i]![1] + margin))

  it('runs from a breaker of its own through the switch to the heater in the hot tank', () => {
    const [toSwitch, fromSwitch] = lines('cable.water-heater')
    const [toHeater, toPump] = lines('cable.water-roof')
    const [pump] = lines('cable.water-pump')
    expect(inside(toSwitch![0]!, 'panel.water')).toBe(true)
    expect(inside(toSwitch!.at(-1)!, 'device.water-heater', 0.01)).toBe(true)
    expect(inside(fromSwitch![0]!, 'device.water-heater', 0.01)).toBe(true)
    expect(fromSwitch!.at(-1)).toEqual(toHeater![0])
    expect(inside(toHeater!.at(-1)!, 'solar.heater')).toBe(true)
    expect(
      inside(parts('solar.heater').flatMap((p) => (p.type === 'cylinder' ? [p.to] : []))[0]!, 'solar.tank'),
    ).toBe(true)
    expect(inside(pump![0]!, 'panel.water')).toBe(true)
    expect(pump![0]!.z).not.toBeCloseTo(toSwitch![0]!.z, 3)
    expect(pump!.at(-1)).toEqual(toPump![0])
    expect(inside(toPump!.at(-1)!, 'water.pump')).toBe(true)
  })

  it('takes water from the street to the tank, through the pump and back to the manifold', () => {
    const [fill, suction, back] = lines('water.roof-pipes')
    expect(inside(fill![0]!, 'water.meter', 0.02)).toBe(true)
    expect(inside(fill!.at(-1)!, 'water.cold-tank')).toBe(true)
    expect(inside(suction![0]!, 'water.cold-tank')).toBe(true)
    expect(inside(suction!.at(-1)!, 'water.pump')).toBe(true)
    expect(inside(back![0]!, 'water.pump')).toBe(true)
    expect(inside(back!.at(-1)!, 'water.manifold')).toBe(true)
    // The valve of the bypass sits on the pipe between the riser and the manifold.
    expect(inside({ ...fill![0]!, z: fill![0]!.z - 0.125 }, 'water.bypass')).toBe(true)
  })

  it('puts the switch in the corridor, beside the door of the technical room', () => {
    const corridor = model.rooms.find((room) => room.id === 'corridor')!
    const technical = model.rooms.find((room) => room.id === 'technical')!
    const [plate] = parts('device.water-heater')
    if (plate?.type !== 'box') throw new Error('The switch is a box')
    expect(corridor.z1 - plate.center.z).toBeLessThan(0.05)
    expect(plate.center.z).toBeLessThan(corridor.z1)
    expect(plate.center.x).toBeLessThan(technical.x1)
  })

  it('meets nothing on the way except what it is joined to and what it goes through', () => {
    const through = /^(roof-slab|formwork|rebar|ceiling|paint|plaster|partition)/
    /** Only the upright parts of these go through the roof. */
    const risers = ['water.roof-pipes', 'cable.water-heater', 'cable.water-pump']
    const roofing = /^roof\.(falls|vapour|insulation|membrane|gravel)$/
    const passes = (a: string, b: string) => risers.includes(a) && roofing.test(b)
    const upright = ([, [low, high]]: Bounds) => high - low > 0.3
    const joints = new Set([
      'water.roof-pipes water.cold-tank',
      'water.roof-pipes water.pump',
      'water.roof-pipes water.meter',
      'water.roof-pipes water.manifold',
      'water.bypass water.meter',
      'water.tank-valve water.roof-pipes',
      'solar.heater solar.tank',
      'cable.water-roof solar.heater',
      'cable.water-roof water.pump',
      'cable.water-roof cable.water-heater',
      'cable.water-roof cable.water-pump',
    ])
    const all = model.elements
      .filter((e) => !['site', 'earthworks', 'landscape'].includes(e.layer) && !through.test(e.id))
      .map((e) => ({ id: e.id, pieces: e.geometry.flatMap(bounds) }))
    const hits = all
      .filter((a) => NEW.includes(a.id))
      .flatMap((a) =>
        all
          .filter((b) => a.id !== b.id && !joints.has(`${a.id} ${b.id}`) && !joints.has(`${b.id} ${a.id}`))
          .filter((b) =>
            a.pieces
              .filter((p) => !(passes(a.id, b.id) && upright(p)))
              .some((p) =>
                b.pieces.some((q) =>
                  p.every(([lo, hi], i) => Math.min(hi, q[i]![1]) - Math.max(lo, q[i]![0]) > 1e-4),
                ),
              ),
          )
          .map((b) => `${a.id} meets ${b.id}`),
      )
    expect(hits).toEqual([])
  })

  it('counts the devices once and the metres of pipe and cable', () => {
    const count = (item: string) =>
      model.elements.flatMap((e) => e.takeoff).filter((line) => line.itemId === item)
    for (const item of ['cold-water-tank', 'pressure-set', 'water-heater-switch'])
      expect(count(item).map((line) => line.quantity)).toEqual([1])
    for (const id of ['water.roof-pipes', 'cable.water-heater', 'cable.water-pump', 'cable.water-roof'])
      expect(Math.min(...byId(model, id).takeoff.map((line) => line.quantity))).toBeGreaterThan(5)
  })
})

it('lays the cables before the plaster and brings the devices with the solar heater', () => {
  const model = build()
  const ids = (operation: Parameters<typeof elementsAt>[1]) => elementsAt(model, operation).map((e) => e.id)
  const rough = ids({ operation: 'mep.cables' })
  expect(rough).toEqual(expect.arrayContaining(['panel.water', 'cable.water-heater', 'cable.water-pump']))
  for (const id of ['water.cold-tank', 'water.pump', 'solar.heater', 'device.water-heater'])
    expect(rough).not.toContain(id)
  expect(ids({ operation: 'solar.thermal' })).toEqual(
    expect.arrayContaining([
      'water.cold-tank',
      'water.pump',
      'water.bypass',
      'solar.heater',
      'cable.water-roof',
    ]),
  )
  expect(ids('complete')).toContain('device.water-heater')
})

it('keeps the height and the pressure that the lesson names', () => {
  const model = build()
  const top = (id: string) => Math.max(...byId(model, id).geometry.flatMap(ends))
  const bottom = Math.min(...byId(model, 'water.cold-tank').geometry.slice(0, 1).flatMap(ends))
  const head = top('sanitary.shower.bathroom-1')
  expect(bottom - head).toBeGreaterThan(1.2)
  expect(bottom - head).toBeLessThan(1.7)
})
