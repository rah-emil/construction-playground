import { describe, expect, it } from 'vitest'
import {
  EQUIPMENT,
  EQUIPMENT_IDS,
  MATERIALS,
  MATERIAL_CATEGORIES,
  MATERIAL_IDS,
  PRICES,
  PRODUCTS,
  SUPPLIERS,
  SUPPLIER_OFFERS,
  TOOLS,
  TOOL_IDS,
  WORKS,
  WORK_IDS,
  getEquipment,
  getMaterial,
  getPrice,
  getTool,
  getWork,
  unitOf,
} from '@/catalog'
import type { Material } from '@/domain/catalog'
import { REFERENCES } from '@/education/references'
import references from '@/education/references/materials.json'

const sorted = (ids: readonly string[]) => [...ids].sort()
const referenceIds = new Set(references.map((reference) => reference.id))

const numericProperties = (material: Material) =>
  [
    material.density,
    material.thermalConductivity,
    material.strength,
    material.fireReaction,
    ...(material.otherProperties ?? []),
  ].filter((property) => property !== undefined)

/** Rich = every descriptive list is filled and there are several properties. */
const isRich = (material: Material) =>
  numericProperties(material).length >= 2 &&
  [
    material.purpose,
    material.useConditions,
    material.storage,
    material.compatibility,
    material.limitations,
    material.alternatives,
    material.typicalMistakes,
  ].every((list) => list.length > 0)

describe('catalogue completeness', () => {
  it('has exactly one entry per id', () => {
    expect(sorted(MATERIALS.map((m) => m.id))).toEqual(sorted(MATERIAL_IDS))
    expect(sorted(TOOLS.map((t) => t.id))).toEqual(sorted(TOOL_IDS))
    expect(sorted(WORKS.map((w) => w.id))).toEqual(sorted(WORK_IDS))
    expect(sorted(EQUIPMENT.map((e) => e.id))).toEqual(sorted(EQUIPMENT_IDS))
    expect(sorted(PRICES.map((p) => p.itemId))).toEqual(
      sorted([...MATERIAL_IDS, ...WORK_IDS, ...EQUIPMENT_IDS]),
    )
  })

  it('finds items by id and returns undefined for an unknown one', () => {
    expect(getMaterial('xps')?.unit).toBe('m3')
    expect(getTool('laser-level')?.type).toBe('measuring')
    expect(getWork('work-rebar')?.unit).toBe('kg')
    expect(getEquipment('eq-props')?.unit).toBe('m2')
    for (const find of [getMaterial, getTool, getWork, getEquipment, getPrice])
      expect(find('nope')).toBeUndefined()
    expect(unitOf('toString')).toBeUndefined()
  })

  it('has at least 45 rich cards', () => {
    expect(MATERIALS.filter(isRich).length).toBeGreaterThanOrEqual(45)
  })
})

describe('material cards', () => {
  it.each(MATERIALS.map((m) => [m.id, m] as const))('%s is valid', (_, material) => {
    expect(material.name.ru).toMatch(/[а-яё]/i)
    expect(material.name.en).toMatch(/^[\x20-\x7e]+$/)
    expect(material.description.length).toBeGreaterThan(60)
    expect(material.composition).not.toBe('')
    expect(MATERIAL_CATEGORIES[material.category]).toBeTruthy()
    expect(material.wasteFactor).toBeGreaterThanOrEqual(0)
    expect(material.wasteFactor).toBeLessThanOrEqual(0.3)
    expect(material.packSize).toBeGreaterThan(0)
    expect(material.packLabel).not.toBe('')
    expect(material.look.color).toMatch(/^#[0-9a-f]{6}$/)
    if (material.look.opacity !== undefined) {
      expect(material.look.opacity).toBeGreaterThan(0)
      expect(material.look.opacity).toBeLessThanOrEqual(1)
    }
    for (const id of material.alternatives) {
      expect(id).not.toBe(material.id)
      expect(getMaterial(id), id).toBeDefined()
    }
    for (const id of material.references) expect(REFERENCES.has(id), id).toBe(true)
    for (const property of numericProperties(material)) {
      expect(
        property.source === 'typical' || material.references.includes(property.source),
        property.label,
      ).toBe(true)
    }
  })

  it.each([
    'ready-mix-concrete',
    'hollow-clay-block',
    'aac-block',
    'concrete-block',
    'xps',
    'eps',
    'mineral-wool',
    'cement-plaster',
    'gypsum-plaster',
    'facade-render',
    'cement-screed',
    'porcelain-tile',
    'laminate',
    'engineered-wood',
    'formwork-timber',
  ])('%s has numbers for the calculators', (id) => {
    expect(getMaterial(id)?.density?.numeric).toBeGreaterThan(0)
    expect(getMaterial(id)?.thermalConductivity?.numeric).toBeGreaterThan(0)
  })

  it('has no two cards with the same colour and pattern', () => {
    const looks = MATERIALS.map(({ look }) => `${look.color} ${look.pattern}`)
    expect(new Set(looks).size).toBe(looks.length)
  })
})

describe('tools, works and equipment', () => {
  it('has every text filled', () => {
    for (const tool of TOOLS) {
      const texts = [
        tool.name.ru,
        tool.name.en,
        tool.appearance,
        tool.purpose,
        tool.principle,
        tool.operatorNote,
        tool.icon,
      ]
      expect(
        texts.every((text) => text.length > 1),
        tool.id,
      ).toBe(true)
      expect(tool.varieties.length, tool.id).toBeGreaterThan(0)
      expect(tool.risks.length, tool.id).toBeGreaterThan(0)
    }
    for (const item of [...WORKS, ...EQUIPMENT]) expect(item.description.length, item.id).toBeGreaterThan(20)
  })
})

describe('demo prices and suppliers', () => {
  it('flags every built-in price as demo with region, date and source', () => {
    for (const price of [...PRICES, ...SUPPLIER_OFFERS]) {
      expect(price, price.itemId).toMatchObject({
        demo: true,
        currency: 'EUR',
        region: 'Кипр (демо)',
        date: '2026-12-31',
      })
      expect(price.source).toContain('Учебное значение')
      expect(price.amount).toBeGreaterThan(0)
    }
  })

  it('links products, suppliers and offers', () => {
    const suppliers = new Map(SUPPLIERS.map((s) => [s.id, s]))
    expect(new Set(PRODUCTS.map((p) => p.id)).size).toBe(PRODUCTS.length)
    for (const supplier of SUPPLIERS) expect(supplier.name).toMatch(/^Демо-поставщик/)
    for (const product of PRODUCTS) {
      expect(getMaterial(product.materialId)).toBeDefined()
      expect(product.demo).toBe(true)
      const offers = SUPPLIER_OFFERS.filter((offer) => offer.productId === product.id)
      expect(offers.map((offer) => offer.supplierId)).toEqual(product.supplierIds)
      for (const id of product.supplierIds) expect(suppliers.get(id)?.demo).toBe(true)
    }
  })
})

describe('references of the catalogue', () => {
  it('are unique, dated and precise', () => {
    expect(references.length).toBeGreaterThanOrEqual(20)
    expect(referenceIds.size).toBe(references.length)
    expect(new Set(references.map((r) => r.url)).size).toBe(references.length)
    for (const reference of references) {
      expect(reference.id).toMatch(/^mat-/)
      expect(reference.url).toMatch(/^https:\/\//)
      expect(reference.checkedAt).toBe('2026-12-31')
      expect(reference.supports.length).toBeGreaterThan(0)
    }
  })
})
