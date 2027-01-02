import { describe, expect, it } from 'vitest'
import type { HouseParams } from '@/domain/building'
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
