import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PARAMS,
  elementsAt,
  normalizeParams,
  OPERATIONS,
  PARAM_LIMITS,
  validateModel,
} from '@/construction'
import { beamStirrups, columnHoops } from '@/construction/systems/frame'
import type { HouseParams } from '@/domain/building'
import type { SiteConditions, SoilType } from '@/domain/environment'
import { MATERIAL_UNITS, unitOf } from '@/catalog/units'
import { build, byId, quantity } from './helpers'

const model = build()

describe('default house, checked by hand', () => {
  it('has the documented areas', () => {
    expect(model.metrics.grossArea).toBeCloseTo(15 * 9.6, 8)
    expect(model.metrics.perimeter).toBeCloseTo(49.2, 8)
    expect(model.metrics.volume).toBeCloseTo(144 * 3.3, 8)
    expect(model.metrics.roofArea).toBeCloseTo(14.6 * 9.2, 8)
    expect(model.metrics.netFloorArea).toBeLessThan(model.metrics.grossArea)
  })

  it('pours the right volume of concrete', () => {
    // Raft 15 x 9.6 x 0.25 = 36. Ribs: (3 x 15 + 4 x 8.1) x 0.5 x 0.35 = 13.545.
    expect(model.metrics.foundationConcrete).toBeCloseTo(49.545, 6)
    // Columns with the joint: 12 x 0.3 x 0.3 x 3.1 = 3.348. Beams under the slab: (3 x 13.8 + 4 x 8.7) x 0.3 x 0.3 = 6.858.
    // Roof slab: 144 x 0.2 = 28.8.
    expect(model.metrics.frameConcrete).toBeCloseTo(3.348 + 6.858 + 28.8, 6)
  })

  it('counts the bars of the raft and their mass', () => {
    // Cover 50 mm. 75 bars of 9.5 m and 48 bars of 14.9 m in a layer, two layers, diameter 12.
    const slab = byId(model, 'rebar.foundation-slab')
    expect(slab.geometry).toHaveLength(2 * (75 + 48))
    expect(quantity(model, 'rebar-b500', 'rebar.foundation-slab')).toBeCloseTo(
      2 * (75 * 9.5 + 48 * 14.9) * 144 * 0.00617,
      4,
    )
    expect(model.metrics.rebarMass).toBeCloseTo(quantity(model, 'rebar-b500'), 6)
  })

  it('takes openings out of the masonry', () => {
    const { externalWallArea, windowArea, doorArea } = model.metrics
    expect(externalWallArea + windowArea + doorArea).toBeCloseTo(49.2 * 3.3, 8)
    expect(quantity(model, 'work-masonry', 'wall.')).toBeLessThan(externalWallArea)
  })

  it('stays within the performance budget', () => {
    expect(model.elements.length).toBeLessThan(450)
    expect(model.elements.reduce((sum, e) => sum + e.geometry.length, 0)).toBeLessThan(6000)
  })
})

describe('elements', () => {
  it('are described and use catalogue units', () => {
    for (const e of model.elements) {
      expect(e.name.ru, e.id).toBeTruthy()
      expect(e.name.en, e.id).toBeTruthy()
      expect(e.description.length, e.id).toBeGreaterThan(30)
      if (e.materialId) expect(MATERIAL_UNITS, e.id).toHaveProperty(e.materialId)
      for (const line of e.takeoff) {
        expect(line.unit, `${e.id}: ${line.itemId}`).toBe(unitOf(line.itemId as Parameters<typeof unitOf>[0]))
        expect(line.formula, e.id).toBeTruthy()
        expect(line.inputs.length, e.id).toBeGreaterThan(0)
      }
    }
  })

  it('change in every operation', () => {
    const touched = new Set(model.elements.flatMap((e) => [e.addedBy, e.removedBy]))
    expect(OPERATIONS.filter((o) => !touched.has(o.id)).map((o) => o.id)).toEqual([])
  })
})

describe('timeline', () => {
  const ids = (at: Parameters<typeof elementsAt>[1]) => new Set(elementsAt(model, at).map((e) => e.id))

  it('starts with ground and ends without temporary parts', () => {
    expect([...ids('empty-plot')]).toContain('nature.vegetation')
    expect(elementsAt(model, 'empty-plot').every((e) => e.addedBy === 'site.clear')).toBe(true)
    const fenced = ids({ operation: 'site.fence' })
    for (const id of [...ids('empty-plot'), 'site.fence', 'site.gate']) expect(fenced).toContain(id)
    expect(ids({ operation: 'site.clear' }).has('nature.vegetation')).toBe(false)
    expect(ids({ operation: 'site.clear' })).toContain('site.fence')
    expect(elementsAt(model, 'complete').some((e) => e.removedBy)).toBe(false)
    expect(ids('complete')).toEqual(ids({ operation: OPERATIONS.at(-1)!.id }))
  })

  it('shows formwork only between its two operations', () => {
    const form = model.elements.find((e) => e.addedBy === 'frame.column-formwork')!
    expect(ids({ operation: 'frame.column-rebar' }).has(form.id)).toBe(false)
    expect(ids({ operation: 'frame.column-formwork' }).has(form.id)).toBe(true)
    expect(ids({ operation: 'frame.column-pour' }).has(form.id)).toBe(true)
    expect(ids({ operation: 'frame.column-strip' }).has(form.id)).toBe(false)
  })
})

describe('parameters', () => {
  it('are deterministic', () => {
    expect(JSON.stringify(build())).toBe(JSON.stringify(build()))
  })

  it('are clamped and cleaned', () => {
    const p = normalizeParams({
      ...DEFAULT_PARAMS,
      length: 999,
      width: Number.NaN,
      pvPanels: 7.6,
      foundation: 'cloud' as never,
    })
    expect(p.length).toBe(PARAM_LIMITS.length.max)
    expect(p.width).toBe(DEFAULT_PARAMS.width)
    expect(p.pvPanels).toBe(8)
    expect(p.foundation).toBe('raft')
  })

  it.each<[string, Partial<HouseParams>, string]>([
    ['wallBlock', { wallBlock: 'aac' }, 'aac-block'],
    ['wallInsulation', { wallInsulation: 'mineral-wool' }, 'mineral-wool'],
    ['roofCover', { roofCover: 'pvc-membrane' }, 'pvc-membrane'],
    ['floorFinish', { floorFinish: 'laminate' }, 'laminate'],
    ['pool', { pool: true }, 'pool-shell'],
  ])('%s changes the material', (_name, params, itemId) => {
    expect(quantity(model, itemId)).toBe(0)
    expect(quantity(build(params), itemId)).toBeGreaterThan(0)
  })

  it.each<[string, Partial<HouseParams>, string]>([
    ['length', { length: 16 }, 'ready-mix-concrete'],
    ['width', { width: 10 }, 'ready-mix-concrete'],
    ['storeyHeight', { storeyHeight: 3.6 }, 'work-masonry'],
    ['windowScale', { windowScale: 1.2 }, 'aluminium-window'],
    ['pvPanels', { pvPanels: 14 }, 'pv-module'],
    ['wall insulation', { wallInsulationThickness: 0.12 }, 'eps'],
    ['small tiles', { tileSize: 0.3 }, 'tile-grout'],
  ])('%s changes the take-off', (_name, params, itemId) => {
    expect(quantity(build(params), itemId)).toBeGreaterThan(quantity(model, itemId))
  })

  it('has no insulation element at zero thickness', () => {
    const bare = build({ wallInsulationThickness: 0, roofInsulationThickness: 0 })
    expect(bare.elements.some((e) => e.id === 'facade.insulation' || e.addedBy === 'roof.insulation')).toBe(
      false,
    )
    expect(bare.elements.some((e) => e.id === 'facade.levelling')).toBe(true)
  })
})

describe('validity', () => {
  const small: Partial<HouseParams> = {
    length: 13,
    width: 8.6,
    storeyHeight: 3.2,
    windowScale: 1.5,
    pvPanels: 18,
    pool: true,
  }
  const large: Partial<HouseParams> = {
    length: 18,
    width: 12,
    storeyHeight: 4,
    windowScale: 1.5,
    pvPanels: 18,
    pool: true,
    wallInsulationThickness: 0.2,
  }
  const cases: [string, Partial<HouseParams>, Partial<SiteConditions>, SoilType?][] = [
    ['default', {}, {}],
    ['small', small, {}],
    ['large', large, {}],
    ['narrow windows', { windowScale: 0.6 }, {}],
    ['strip in soft wet soil', { foundation: 'strip' }, { groundwaterDepth: 0 }, 'soft-saturated'],
    ['pads in swelling clay', { foundation: 'pad' }, {}, 'expansive-clay'],
    ['piles in organic soil', { foundation: 'pile' }, { slope: 0 }, 'organic'],
    ['large on a steep slope', large, { slope: 35 }, 'rock'],
    ['small strips on a slope', { ...small, foundation: 'strip' }, { slope: 20 }, 'fill'],
    ['pads on a slope', { ...large, foundation: 'pad' }, { slope: 12, groundwaterDepth: 1 }, 'sand'],
  ]
  it.each(cases)('%s', (_name, params, site, soil) => {
    expect(validateModel(build(params, site, soil))).toEqual([])
  })

  it('gives every foundation its own volume', () => {
    const volumes = (['raft', 'strip', 'pad', 'pile'] as const).map(
      (foundation) => build({ foundation }).metrics.foundationConcrete,
    )
    expect(new Set(volumes.map((v) => v.toFixed(3))).size).toBe(4)
  })

  it('digs more on a slope', () => {
    expect(build({}, { slope: 15 }).metrics.excavationVolume).toBeGreaterThan(
      build({}, { slope: 0 }).metrics.excavationVolume,
    )
  })

  it('reports broken models', () => {
    const [first] = model.elements
    const base = byId(model, 'roof-slab')
    const broken = {
      ...model,
      elements: [
        first!,
        first!,
        {
          ...base,
          id: 'nan',
          geometry: [
            { type: 'box' as const, center: { x: Number.NaN, y: 0, z: 0 }, size: { x: 1, y: 1, z: 1 } },
          ],
        },
        {
          ...base,
          id: 'far',
          geometry: [{ type: 'box' as const, center: { x: 90, y: 0, z: 0 }, size: { x: 1, y: 1, z: 1 } }],
        },
        { ...base, id: 'order', removedBy: 'site.clear' as const },
        { ...base, id: 'operation', addedBy: 'no.such' as never },
        { ...base, id: 'negative', takeoff: [{ ...base.takeoff[0]!, quantity: -1 }] },
      ],
    }
    const failed = new Set(
      validateModel(broken)
        .filter((i) => i.severity === 'error')
        .map((i) => i.id),
    )
    expect([...failed].sort()).toEqual([first!.id, 'far', 'nan', 'negative', 'operation', 'order'].sort())
  })

  it('warns about solids that go through each other', () => {
    const copy = { ...byId(model, 'roof-slab'), id: 'copy' }
    expect(
      validateModel({ ...model, elements: [...model.elements, copy] }).some((i) => i.severity === 'warning'),
    ).toBe(true)
  })
})

describe('steel of the frame, checked by hand', () => {
  const hoops = columnHoops(2.8, 3.3)
  const gaps = (values: number[]) => values.slice(1).map((v, i) => v - values[i]!)

  it('sets the hoops closer at the ends of a column and inside the joint', () => {
    // Lap 0.05-0.80: 10 gaps of 75 mm. Middle 0.80-2.30: 8 gaps of 187.5 mm. End 2.30-2.79: 5 gaps of 98 mm.
    // Joint 2.89-3.19: 3 gaps of 100 mm. The step from the end to the joint is 100 mm.
    expect(hoops).toHaveLength(11 + 8 + 5 + 4)
    const list = gaps(hoops)
    expect(Math.max(...list.slice(0, 10))).toBeCloseTo(0.075, 6)
    expect(Math.max(...list.slice(10, 18))).toBeCloseTo(0.1875, 6)
    expect(Math.max(...list.slice(18))).toBeCloseTo(0.1, 6)
  })

  it('keeps the spacing in a house of any height and span', () => {
    for (let height = 3.2; height <= 4.001; height += 0.05) {
      const list = columnHoops(height - 0.5, height)
      expect(Math.max(...gaps(list))).toBeLessThanOrEqual(0.2 + 1e-6)
      expect(Math.min(...gaps(list))).toBeGreaterThan(0.05)
      // The whole critical zone below the beam is confined: above 2.7 m of clear height it is 1/6 of it.
      const zone = Math.max(0.45, (height - 0.5) / 6)
      const upper = list.filter((y) => y >= height - 0.5 - zone - 0.1)
      expect(Math.max(...gaps(upper))).toBeLessThanOrEqual(0.1 + 1e-6)
    }
    for (const span of [3.8, 4.6, 5.6]) {
      const list = beamStirrups(0.3, 0.3 + span)
      expect(list[0]).toBeCloseTo(0.35, 6)
      expect(list.at(-1)).toBeCloseTo(0.25 + span, 6)
      expect(Math.max(...gaps(list))).toBeLessThanOrEqual(0.2 + 1e-6)
    }
  })

  it('counts the steel of a column with the hooks', () => {
    // 8 bars from 0 to 3.24. A hoop: three sides of 0.224, the fourth stays level for 0.164 m and
    // shifts by its own 8 mm on the next 0.032 m, two hooks of 0.02 + 0.08 m.
    const bars = 8 * 3.24 * 256 * 0.00617
    const hoop = 3 * 0.224 + 0.164 + Math.hypot(0.032, 0.008) + 0.028 + 2 * 0.1
    const ties = 28 * hoop * 64 * 0.00617
    expect(quantity(model, 'rebar-b500', 'rebar.column.B1')).toBeCloseTo(bars + ties, 4)
  })
})
