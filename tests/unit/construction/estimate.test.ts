import { describe, expect, it } from 'vitest'
import { getMaterial, getPrice } from '@/catalog'
import {
  buildEstimate,
  DELIVERED_MATERIALS,
  DELIVERY_RATE,
  estimateToCsv,
  estimateToJson,
  OPERATIONS,
} from '@/construction'
import type { BuildingModel } from '@/domain/building'
import { build, byId } from './helpers'

const model = build()
const house = buildEstimate(model, { type: 'house' })
const stages = [...new Set(OPERATIONS.map((o) => o.stageId))]
const line = (id: string, e = house) => e.lines.find((l) => l.itemId === id)!

/** One element with a known quantity. */
const single = (quantity: number): BuildingModel => {
  const slab = byId(model, 'roof-slab')
  const takeoff = [
    {
      itemType: 'material' as const,
      itemId: 'rebar-b500',
      quantity,
      unit: 'kg' as const,
      formula: 'проверка',
      inputs: [],
    },
  ]
  return {
    ...model,
    elements: [
      { ...slab, takeoff },
      { ...slab, id: 'second', takeoff },
    ],
  }
}

describe('estimate', () => {
  it('adds waste, rounds packs once and prices them', () => {
    const { wasteFactor, packSize } = getMaterial('rebar-b500')!
    const e = buildEstimate(single(130), { type: 'house' })
    const [l] = e.lines
    const required = 260 * (1 + wasteFactor)
    const packs = Math.ceil(required / packSize)
    expect(e.lines).toHaveLength(1)
    expect(l).toMatchObject({ netQuantity: 260, packs, purchasedQuantity: packs * packSize })
    expect(l!.requiredQuantity).toBeCloseTo(required, 8)
    expect(l!.leftover).toBeCloseTo(packs * packSize - required, 8)
    expect(l!.cost).toBeCloseTo(packs * getPrice('rebar-b500')!.amount, 2)
    expect(e.delivery).toBeCloseTo(e.materials * DELIVERY_RATE, 2)
    expect(l!.sources.map((s) => s.elementId)).toEqual(['roof-slab', 'second'])
  })

  it('totals add up', () => {
    const sum = (type: string) =>
      house.lines.filter((l) => l.itemType === type).reduce((s, l) => s + l.cost, 0)
    expect(house.materials).toBeCloseTo(sum('material'), 2)
    expect(house.works).toBeCloseTo(sum('work'), 2)
    expect(house.equipment).toBeCloseTo(sum('equipment'), 2)
    expect(house.total).toBeCloseTo(house.materials + house.works + house.equipment + house.delivery, 2)
    expect(house.tax).toBeNull()
  })

  it('does not charge delivery for ready-mixed concrete', () => {
    const paid = house.lines.filter(
      (l) => l.itemType === 'material' && !DELIVERED_MATERIALS.includes(l.itemId),
    )
    expect(house.delivery).toBeCloseTo(paid.reduce((s, l) => s + l.cost, 0) * DELIVERY_RATE, 2)
  })

  it('has a price and never buys less than needed', () => {
    for (const l of house.lines) {
      expect(l.unitPrice, l.itemId).toBeGreaterThan(0)
      expect(l.leftover, l.itemId).toBeGreaterThanOrEqual(0)
      expect(l.purchasedQuantity, l.itemId).toBeGreaterThanOrEqual(l.requiredQuantity - 1e-6)
    }
  })

  it('nets of stages and operations add up to the house', () => {
    const scopes = {
      stages: stages.map((stageId) => buildEstimate(model, { type: 'stage', stageId })),
      operations: OPERATIONS.map((o) => buildEstimate(model, { type: 'operation', operationId: o.id })),
    }
    for (const parts of Object.values(scopes))
      for (const l of house.lines) {
        const sum = parts.reduce((s, e) => s + (line(l.itemId, e)?.netQuantity ?? 0), 0)
        expect(sum, l.itemId).toBeCloseTo(l.netQuantity, 6)
      }
  })

  it('prices one element', () => {
    const e = buildEstimate(model, { type: 'element', elementId: 'foundation.slab' })
    expect(line('ready-mix-concrete', e).netQuantity).toBeCloseTo(36, 8)
    expect(buildEstimate(model, { type: 'element', elementId: 'none' }).total).toBe(0)
  })
})

describe('export', () => {
  it('writes a spreadsheet with BOM and equal columns', () => {
    const csv = estimateToCsv(house)
    expect(csv.startsWith('\uFEFFТип;')).toBe(true)
    const rows = csv.trimEnd().split('\r\n')
    const concrete = rows.find((r) => r.includes('ready-mix-concrete'))!
    expect(concrete).toContain(';88,764;')
    const unquoted = rows.slice(0, house.lines.length + 1).map((r) => r.replace(/"[^"]*"/g, ''))
    expect(new Set(unquoted.map((r) => r.split(';').length))).toEqual(new Set([14]))
  })

  it('neutralises formulas and quotes separators', () => {
    const csv = estimateToCsv({ ...house, lines: [{ ...house.lines[0]!, name: '=1+1;"x"' }] })
    expect(csv).toContain(`"'=1+1;""x"""`)
  })

  it('writes readable JSON', () => {
    const data = JSON.parse(estimateToJson(house, { project: 'Дом' }))
    expect(data).toMatchObject({ currency: 'EUR', meta: { project: 'Дом' } })
    expect(data.estimate.lines).toHaveLength(house.lines.length)
  })
})
