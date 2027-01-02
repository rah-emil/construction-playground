import { describe, expect, it } from 'vitest'
import type { HouseParams } from '@/domain/building'
import type { Primitive, TubePrimitive, Vec3 } from '@/domain/geometry'
import type { Overlay } from '@/domain/education'
import { createPlan } from '@/construction/plan'
import { elementsAt, finishedGround, levelsFor } from '@/construction'
import { DEFAULT_ENVIRONMENT, resolveEnvironment } from '@/environment'
import { build } from './helpers'

const houses: [string, Partial<HouseParams>][] = [
  ['default', {}],
  ['small', { length: 13, width: 8.6, storeyHeight: 3.2 }],
  ['large', { length: 18, width: 12, storeyHeight: 4 }],
  ['long and narrow', { length: 18, width: 8.6 }],
]

interface Span {
  min: number[]
  max: number[]
}
/** Bounding boxes of the straight parts of a box, cylinder or tube. Other shapes are skipped. */
function spans(part: Primitive): Span[] {
  const list = ({ x, y, z }: Vec3) => [x, y, z]
  const between = (a: number[], b: number[], r: number): Span => ({
    min: a.map((v, k) => Math.min(v, b[k]!) - r),
    max: a.map((v, k) => Math.max(v, b[k]!) + r),
  })
  if (part.type === 'box') {
    const [c, s] = [list(part.center), list(part.size)]
    return [{ min: c.map((v, k) => v - s[k]! / 2), max: c.map((v, k) => v + s[k]! / 2) }]
  }
  if (part.type === 'cylinder') return [between(list(part.from), list(part.to), part.radius)]
  if (part.type === 'tube')
    return part.points.slice(1).map((b, i) => between(list(part.points[i]!), list(b), part.radius))
  return []
}
const touches = (a: Span, b: Span, gap: number) =>
  a.min.every((lo, k) => lo < b.max[k]! + gap && a.max[k]! > b.min[k]! - gap)

describe.each(houses)('cables of the %s house', (_name, params) => {
  const model = build(params)
  const routes = model.elements
    .filter((e) => e.id.startsWith('cable.') || e.id === 'data.cables' || e.id === 'solar.pv-cable')
    .flatMap((e) =>
      e.geometry.flatMap((g) =>
        g.type === 'tube' ? g.points.slice(1).map((b, i) => ({ id: e.id, a: g.points[i]!, b })) : [],
      ),
    )

  it('run only along the walls or straight up and down', () => {
    expect(routes.length).toBeGreaterThan(50)
    const slanted = routes.filter(
      ({ a, b }) => [a.x - b.x, a.y - b.y, a.z - b.z].filter((d) => Math.abs(d) > 1e-6).length !== 1,
    )
    expect(slanted).toEqual([])
  })

  it('keep clear of the columns', () => {
    const { columns } = createPlan(model.params, levelsFor(model.params))
    const hits = routes.flatMap(({ id, a, b }) =>
      columns
        .filter(({ rect: r }) => {
          const gap = 0.01
          return (
            Math.max(a.x, b.x) > r.u0 - gap &&
            Math.min(a.x, b.x) < r.u1 + gap &&
            Math.max(a.z, b.z) > r.v0 - gap &&
            Math.min(a.z, b.z) < r.v1 + gap &&
            Math.min(a.y, b.y) < 3
          )
        })
        .map((c) => `${id} ${c.id} ${JSON.stringify([a, b])}`),
    )
    expect(hits).toEqual([])
  })
})

describe.each(houses)('power supply of the %s house', (_name, params) => {
  const model = build(params)
  const line = (id: string) =>
    model.elements
      .find((e) => e.id === id)!
      .geometry.flatMap((part) => (part.type === 'tube' ? part.points : []))

  it('comes through the air from the pole and goes on from the meter to the board', () => {
    const service = line('power.connection')
    const cable = line('cable.supply')
    const [pole, mast] = [service[0]!, service.at(-1)!]
    // The quick procedure of EAC allows 30 m from the pole at most.
    expect(Math.hypot(pole.x - mast.x, pole.y - mast.y, pole.z - mast.z)).toBeLessThan(30)
    // The wire stays above the roof and above people in the yard.
    expect(Math.min(...service.map((point) => point.y))).toBeGreaterThan(model.params.storeyHeight)
    expect(cable[0]!.x).toBeCloseTo(mast.x)
    expect(cable[0]!.z).toBeGreaterThan(model.params.width)
  })

  it('keeps the supply cable on the walls and counts it', () => {
    const room = model.rooms.find((r) => r.id === 'technical')!
    const cable = line('cable.supply')
    for (const [i, b] of cable.entries()) {
      const a = cable[i - 1]
      if (!a || a.x === b.x) continue
      expect(room.z1 - a.z).toBeLessThan(0.05)
    }
    const length = cable.slice(1).reduce((sum, b, i) => {
      const a = cable[i]!
      return sum + Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
    }, 0)
    const takeoff = model.elements.find((e) => e.id === 'cable.supply')!.takeoff
    expect(takeoff.find((t) => t.itemId === 'copper-cable')!.quantity).toBeCloseTo(length)
    expect(takeoff.find((t) => t.itemId === 'work-cabling')!.quantity).toBeCloseTo(length)
  })

  it.each([0, 3, 22])('leaves room for a buried supply on a slope of %s degrees', async (slope) => {
    const site = build(params, { slope })
    const { overlays } = await import('@/education/stages/01-house-overview/scene')
    const environment = resolveEnvironment({
      ...DEFAULT_ENVIRONMENT,
      site: { ...DEFAULT_ENVIRONMENT.site, slope },
    })
    const scheme = overlays({ model: site, environment }).find((o) => o.id === 'power-ways')!
    const duct = scheme.items.find((i) => i.id === 'under')!.geometry![0]!
    if (duct.type !== 'tube') throw new Error('The duct is a tube')
    const ground = finishedGround(site.params, environment)
    const buried = duct.points.slice(0, -1)
    for (const [i, b] of buried.entries()) {
      const a = buried[i - 1] ?? b
      const middle = { x: b.x, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }
      expect(ground.at(middle.x, middle.z) - middle.y).toBeCloseTo(0.75, 2)
    }
    // It ends in the meter cabinet and passes beside the box after the meter.
    const end = duct.points.at(-1)!
    const holds = (id: string) =>
      site.elements
        .find((e) => e.id === id)!
        .geometry.some(
          (b) =>
            b.type === 'box' &&
            Math.abs(end.x - b.center.x) < b.size.x / 2 &&
            Math.abs(end.y - b.center.y) < b.size.y / 2,
        )
    expect(holds('power.meter')).toBe(true)
    const [box] = site.elements.find((e) => e.id === 'power.breaker')!.geometry
    if (box?.type !== 'box') throw new Error('The breaker stands in a box')
    expect(Math.abs(end.x - box.center.x) - duct.radius).toBeGreaterThan(box.size.x / 2)
    const water = site.elements.find((e) => e.id === 'water.connection')!.geometry[0]!
    if (water.type !== 'tube') throw new Error('The water pipe is a tube')
    const gap = Math.min(...water.points.map((p) => p.x)) - duct.points[0]!.x
    expect(gap - water.radius - duct.radius).toBeGreaterThanOrEqual(0.6)
  })

  it('is joined to the street line, which is there before the building starts', () => {
    const start = line('power.connection')[0]!
    expect(line('power.street-line')).toContainEqual(start)
    const before = elementsAt(model, 'empty-plot').map((e) => e.id)
    expect(before).toContain('power.pole')
    expect(before).toContain('power.street-line')
    expect(before).not.toContain('power.connection')
  })

  it('leaves the line of the grid out of the estimate', () => {
    for (const e of model.elements.filter((item) => item.id.startsWith('power.')))
      expect(e.takeoff).toEqual([])
  })
})

describe.each(houses)('distribution board of the %s house', (_name, params) => {
  const model = build(params)
  const parts = (id: string) => model.elements.find((e) => e.id === id)?.geometry ?? []
  const boxes = (id: string) => parts(id).flatMap((part) => (part.type === 'box' ? [part] : []))
  const tubes = (id: string) => parts(id).flatMap((part) => (part.type === 'tube' ? [part] : []))
  const inside = (p: Vec3, id: string, margin = 0.002) =>
    boxes(id).some((b) =>
      (['x', 'y', 'z'] as const).every((k) => Math.abs(p[k] - b.center[k]) <= b.size[k] / 2 + margin),
    )

  it('starts two lines of every room at breakers of their own', () => {
    const starts = model.rooms.flatMap((room) => {
      const [sockets, lights] = tubes(`cable.${room.id}`)
      return [sockets!.points[0]!, lights!.points[0]!]
    })
    expect(starts).toHaveLength(2 * model.rooms.length)
    for (const start of starts) expect(inside(start, 'panel.breakers')).toBe(true)
    expect(new Set(starts.map((p) => p.z.toFixed(4))).size).toBe(starts.length)
  })

  it('keeps the lines to the rooms apart from each other on the way to the corridor', () => {
    const lines = model.rooms.flatMap((room) => tubes(`cable.${room.id}`).slice(0, 2))
    const span = (a: Vec3, b: Vec3, r: number) =>
      (['x', 'y', 'z'] as const).map((k) => [Math.min(a[k], b[k]) - r, Math.max(a[k], b[k]) + r] as const)
    const segments = lines.flatMap((line, i) =>
      line.points.slice(1).map((b, k) => ({ i, box: span(line.points[k]!, b, line.radius) })),
    )
    const hits = segments.flatMap((a) =>
      segments.filter(
        (b) =>
          b.i > a.i && a.box.every(([lo, hi], k) => lo < b.box[k]![1] - 1e-6 && hi > b.box[k]![0] + 1e-6),
      ),
    )
    expect(hits).toEqual([])
  })

  it('keeps the handover tag on the case of the board', () => {
    const near = model.elements.filter((e) => e.addedBy === 'handover.tests').flatMap((e) => boxes(e.id))
    const sides = boxes('electrical.panel')
    const touching = near.filter((tag) =>
      sides.some((b) =>
        (['x', 'y', 'z'] as const).every(
          (k) => Math.abs(tag.center[k] - b.center[k]) <= (tag.size[k] + b.size[k]) / 2 + 1e-6,
        ),
      ),
    )
    expect(touching.length).toBeGreaterThan(0)
  })

  it('takes the supply cable to the main switch', () => {
    const cable = tubes('cable.supply')[0]!.points
    expect(inside(cable[0]!, 'power.breaker', 0.01)).toBe(true)
    expect(inside(cable.at(-1)!, 'panel.main')).toBe(true)
  })

  it('takes the inverter to the meter along the outside of the wall, clear of the lines indoors', () => {
    const solar = tubes('solar.ac-cable')
    expect(inside(solar[0]!.points[0]!, 'solar.inverter')).toBe(true)
    expect(inside(solar.at(-1)!.points.at(-1)!, 'power.breaker', 0.01)).toBe(true)
    const face = boxes('power.meter')[0]!.center.z - boxes('power.meter')[0]!.size.z / 2
    for (const { z } of solar.flatMap((t) => t.points)) {
      expect(z - face).toBeGreaterThan(0)
      expect(z - face).toBeLessThan(0.1)
    }
    const runs = (line: TubePrimitive) =>
      line.points
        .slice(1)
        .map((b, i) =>
          (['x', 'y', 'z'] as const).map(
            (k) =>
              [
                Math.min(line.points[i]![k], b[k]) - line.radius,
                Math.max(line.points[i]![k], b[k]) + line.radius,
              ] as const,
          ),
        )
    const supply = tubes('cable.supply').flatMap(runs)
    const clash = (a: ReturnType<typeof runs>, b: ReturnType<typeof runs>) =>
      a.filter((one) => b.some((two) => one.every(([lo, hi], k) => lo < two[k]![1] && hi > two[k]![0])))
    const technical = tubes('cable.technical').flatMap(runs)
    expect(clash(supply, technical)).toEqual([])
    expect(clash(solar.flatMap(runs), technical)).toEqual([])
    expect(clash(solar.flatMap(runs), supply)).toEqual([])
  })

  it('hangs the inverter outside beside the meter, with air around it', () => {
    const [body] = boxes('solar.inverter')
    const [cabinet] = boxes('power.meter')
    const edges = (b: typeof body) =>
      (['x', 'y', 'z'] as const).map(
        (k) => [b!.center[k] - b!.size[k] / 2, b!.center[k] + b!.size[k] / 2] as const,
      )
    const [x, y, z] = edges(body)
    expect(z![0]).toBeGreaterThan(edges(cabinet)[2]![0])
    expect(x![0] - edges(cabinet)[0]![1]).toBeGreaterThan(0.15)
    expect(x![0] - edges(cabinet)[0]![1]).toBeLessThan(0.5)
    // The upper switch is within reach from the ground, 0.3 m below the floor.
    expect(boxes('solar.isolators')[0]!.center.y + 0.3).toBeLessThan(2)
    expect(y![0]).toBeGreaterThan(0.9)
    // Nothing of the finished house comes closer than 10 cm, apart from its own parts.
    const near = { min: [x![0], y![0], z![0]], max: [x![1], y![1], z![1]] }
    const close = elementsAt(model, 'complete')
      .filter((e) => !e.id.startsWith('solar.') && !/^(facade|walls?|plaster|paint)\b/.test(e.id))
      .filter((e) => e.geometry.flatMap(spans).some((s) => touches(near, s, 0.1)))
      .map((e) => e.id)
    expect(close).toEqual([])
  })

  it('brings the cable of the modules over the parapet and down the wall, not through the roof', () => {
    const [down] = tubes('solar.pv-cable')
    const { parapetTop } = levelsFor(model.params)
    const { width } = model.params
    const crossing = down!.points.slice(1).filter((b, i) => down!.points[i]!.z < width && b.z > width)
    expect(crossing.length).toBe(1)
    expect(crossing[0]!.y).toBeGreaterThan(parapetTop + 0.04)
    const end = tubes('solar.pv-cable').at(-1)!.points.at(-1)!
    expect(inside(end, 'solar.inverter', 0.001)).toBe(true)
    // The feet, the legs and the pipes of the heater stand on the same part of the roof.
    const run = spans(down!)
    for (const id of ['solar.pipes', 'solar.tank', 'solar.supports', 'power.mast'])
      for (const part of model.elements.find((e) => e.id === id)!.geometry.flatMap(spans))
        expect(
          run.some((s) => touches(s, part, 0.01)),
          id,
        ).toBe(false)
  })

  it('wires the receiver beside the meter to the contactor below the PV breaker, outside the boxes', () => {
    const [receiver] = boxes('solar.receiver')
    const [contactor] = boxes('solar.contactor')
    const [cabinet] = boxes('power.meter')
    const [box] = boxes('power.breaker')
    const [breaker] = boxes('solar.breaker')
    const back = (b: typeof receiver) => b!.center.z - b!.size.z / 2
    const front = (b: typeof receiver) => b!.center.z + b!.size.z / 2
    expect(back(receiver)).toBeCloseTo(front(cabinet), 6)
    expect(back(contactor)).toBeCloseTo(front(box), 6)
    expect(contactor!.center.y + contactor!.size.y / 2).toBeLessThan(breaker!.center.y - breaker!.size.y / 2)
    // The line of the modules reaches the contactor first and goes on to the breaker.
    const entry = tubes('solar.ac-cable').at(-1)!.points.at(-1)!
    expect(Math.abs(entry.y - contactor!.center.y)).toBeLessThan(contactor!.size.y / 2)
    const [wire, link] = tubes('solar.contactor')
    expect(inside(link!.points[0]!, 'solar.contactor', 0.001)).toBe(true)
    expect(link!.points.at(-1)!.y).toBeCloseTo(breaker!.center.y - breaker!.size.y / 2, 6)
    expect(inside(wire!.points[0]!, 'solar.receiver', 0.001)).toBe(true)
    expect(inside(wire!.points.at(-1)!, 'solar.contactor', 0.001)).toBe(true)
    for (const p of wire!.points.slice(1, -1)) {
      expect(inside(p, 'power.meter')).toBe(false)
      expect(inside(p, 'power.breaker')).toBe(false)
    }
  })
})

it('hangs the receiver and the contactor only together with the boxes they sit on', () => {
  const model = build()
  const own = ['solar.receiver', 'solar.contactor', 'solar.breaker']
  const ids = (operation: Parameters<typeof elementsAt>[1]) => elementsAt(model, operation).map((e) => e.id)
  const early = ids({ operation: 'solar.pv' })
  for (const id of own) expect(early).not.toContain(id)
  expect(ids({ operation: 'ug.connections' })).toEqual(
    expect.arrayContaining([...own, 'power.meter', 'power.breaker']),
  )
})

it.each([0, undefined])(
  'labels the cut-off scene only with what the house has, modules: %s',
  async (pvPanels) => {
    const { overlays } = await import('@/education/stages/28-hot-water-solar/scene')
    const environment = resolveEnvironment(DEFAULT_ENVIRONMENT)
    const model = build(pvPanels === undefined ? {} : { pvPanels })
    const items = overlays({ model, environment }).find((o) => o.id === 'cut-off')!.items
    expect(items.map((item) => item.id)).toEqual(
      pvPanels === 0 ? ['no-pv'] : ['command', 'command-label', 'receiver', 'contactor', 'inverter', 'house'],
    )
  },
)

it('leaves out everything solar at the board and the meter in a house without PV modules', () => {
  const ids = build({ pvPanels: 0 }).elements.map((e) => e.id)
  for (const id of [
    'solar.inverter',
    'solar.inverter-light',
    'solar.isolators',
    'solar.ac-cable',
    'solar.breaker',
    'solar.receiver',
    'solar.contactor',
  ])
    expect(ids).not.toContain(id)
  expect(ids).toContain('power.breaker')
})

it('hangs the inverter under the scaffold, which still stands then, with the thickest insulation', () => {
  const model = build({ facade: 'etics', wallInsulationThickness: 0.2 })
  const standing = elementsAt(model, { operation: 'solar.pv' })
  const scaffold = standing
    .filter((e) => e.id.startsWith('scaffold.'))
    .flatMap((e) => e.geometry.flatMap(spans))
  expect(scaffold.length).toBeGreaterThan(0)
  const own = standing.filter((e) => /^solar\.(inverter|isolators|inverter-light)/.test(e.id))
  for (const part of own.flatMap((e) => e.geometry.flatMap(spans)))
    expect(scaffold.some((s) => touches(part, s, 0))).toBe(false)
})

it('shows no inverter in the lessons of a house without modules', async () => {
  const environment = resolveEnvironment(DEFAULT_ENVIRONMENT)
  const model = build({ pvPanels: 0 })
  for (const [stage, id] of [
    ['01-house-overview', 'inverter'],
    ['28-hot-water-solar', 'energy'],
  ] as const) {
    const { overlays } = await import(`../../../src/education/stages/${stage}/scene.ts`)
    const items = (overlays({ model, environment }) as Overlay[]).find((o) => o.id === id)!.items
    expect(items.map((item) => item.id)).not.toContain('inverter')
    expect(items.some((item) => item.label?.startsWith('Панелей нет'))).toBe(true)
  }
})

it.each(houses)('ends the lines of the labels on the parts they name, %s house', async (_name, params) => {
  const model = build(params)
  const environment = resolveEnvironment(DEFAULT_ENVIRONMENT)
  const named = {
    '01-house-overview/panel': {
      'supply-label': 'cable.supply',
      main: 'panel.main',
      water: 'panel.water',
      busbar: 'panel.busbar',
      rcd: 'panel.rcd',
      breakers: 'panel.breakers',
      'sockets-label': 'cable',
      'lights-label': 'cable',
    },
    '01-house-overview/inverter': {
      meter: 'power.meter',
      inverter: 'solar.inverter',
      'to-meter-label': 'power.breaker',
    },
    '28-hot-water-solar/cut-off': {
      receiver: 'solar.receiver',
      contactor: 'solar.contactor',
      inverter: 'solar.inverter',
      house: 'power.breaker',
    },
  }
  for (const [place, labels] of Object.entries(named)) {
    const [stage, id] = place.split('/')
    const { overlays } = await import(`../../../src/education/stages/${stage}/scene.ts`)
    const items = (overlays({ model, environment }) as Overlay[]).find((o) => o.id === id)!.items
    for (const [label, part] of Object.entries(labels)) {
      const { pointTo } = items.find((item) => item.id === label)!
      const point = { min: Object.values(pointTo!), max: Object.values(pointTo!) }
      const spansOf = model.elements
        .filter((e) => e.id === part || e.id.startsWith(`${part}.`))
        .flatMap((e) => e.geometry.flatMap(spans))
      // Up to 5 cm in front of the part, so that the point is not inside it.
      expect(
        spansOf.some((s) => touches(point, s, 0.05)),
        `${place} ${label}`,
      ).toBe(true)
    }
  }
})
