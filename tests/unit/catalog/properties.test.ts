import { describe, expect, it } from 'vitest'
import { MATERIALS, PROPERTY_GUIDES, explainProperty, getMaterial, propertiesOf } from '@/catalog'
import { layerHeat, weightText } from '@/catalog/properties'
import { PROPERTY_MEANINGS } from '@/catalog/properties/meanings'
import { REFERENCES } from '@/education'

const all = MATERIALS.flatMap((material) =>
  propertiesOf(material).map((property) => ({ material, property })),
)

describe('explanations of material properties', () => {
  it('explains every property of every material', () => {
    const missing = all
      .filter(({ material, property }) => !explainProperty(material.id, property)?.meaning)
      .map(({ material, property }) => `${material.id}: ${property.label}`)
    expect(missing).toEqual([])
  })

  it('leaves no text for a property that is gone', () => {
    const known = new Set(all.map(({ material, property }) => `${material.id}: ${property.label}`))
    const orphans = Object.entries(PROPERTY_MEANINGS)
      .flatMap(([id, texts]) => Object.keys(texts!).map((label) => `${id}: ${label}`))
      .filter((key) => !known.has(key))
    expect(orphans).toEqual([])
  })

  it('has a number behind every calculated sentence and no broken text', () => {
    for (const { material, property } of all) {
      const raw = PROPERTY_MEANINGS[material.id as keyof typeof PROPERTY_MEANINGS]![property.label]!
      if (/\{(weight|heat)\}/.test(raw)) expect(property.numeric, material.id).toBeGreaterThan(0)
      expect(explainProperty(material.id, property)!.meaning).not.toMatch(/[{}]|NaN|undefined|Infinity/)
    }
  })

  it('uses every guide, and every guide has known sources', () => {
    const used = new Set(all.map(({ material, property }) => explainProperty(material.id, property)!.guideId))
    expect(PROPERTY_GUIDES.filter((guide) => !used.has(guide.id as never)).map(({ id }) => id)).toEqual([])
    for (const guide of PROPERTY_GUIDES)
      for (const id of guide.references) expect(REFERENCES.has(id), `${guide.id}: ${id}`).toBe(true)
  })

  it('calculates heat through a layer', () => {
    // By hand, q = λ · ΔT / d: 2 × 10 / 0.1 = 200 W for concrete, 0.036 × 10 / 0.1 = 3.6 W for XPS.
    expect(layerHeat(2)).toBeCloseTo(200)
    expect(layerHeat(0.036)).toBeCloseTo(3.6)
    const xps = getMaterial('xps')!
    expect(explainProperty('xps', xps.thermalConductivity!)!.meaning).toContain('около 3,6 Вт')
  })

  it('compares weight with water, 1000 kg per cubic metre', () => {
    expect(weightText(2400)).toBe('1 м³ весит около 2,4 т, в 2,4 раза тяжелее воды.')
    expect(weightText(7850)).toContain('в 7,9 раза')
    expect(weightText(1000)).toBe('1 м³ весит около 1 т, как вода.')
    expect(weightText(850)).toBe('1 м³ весит около 850 кг, чуть легче воды.')
    expect(weightText(500)).toBe('1 м³ весит около 500 кг, в 2 раза легче воды.')
    expect(weightText(33)).toBe('1 м³ весит около 33 кг, в 30 раз легче воды.')
  })

  it('keeps numbers written by hand in step with the values', () => {
    const value = (id: string, label: string) =>
      propertiesOf(getMaterial(id)!).find((property) => property.label === label)!.numeric!
    const text = (id: string, label: string) =>
      explainProperty(
        id,
        propertiesOf(getMaterial(id)!).find((property) => property.label === label)!,
      )!.meaning
    const lambda = 'Теплопроводность λ'
    const ratio = value('ready-mix-concrete', lambda) / value('xps', lambda)
    expect(Math.abs(ratio - 55)).toBeLessThan(1)
    expect(text('xps', lambda)).toContain('в 55 раз')
    // 1 MPa is about 100 t per square metre; 0.3 of the value for a lasting load.
    const foam = 'Сжатие при 10 % деформации'
    expect(value('xps', foam) * 100).toBeCloseTo(30)
    expect(text('xps', foam)).toContain('30 тонн')
    expect(value('eps', foam) * 100).toBeCloseTo(7)
    expect(text('eps', foam)).toContain('7 тонн')
    expect(value('eps', foam) * 100 * 0.3).toBeCloseTo(2.1)
    // 3 m of pipe, 30 degrees warmer.
    expect(value('pvc-sewer-pipe', 'Тепловое расширение') * 3000 * 30).toBeCloseTo(5.4)
    expect(text('pvc-sewer-pipe', 'Тепловое расширение')).toContain('на 5 мм')
  })

  it('reads "Расход" of a fan as a flow of air', () => {
    const fan = getMaterial('ventilation-fan')!
    expect(explainProperty(fan.id, propertiesOf(fan)[0]!)!.guideId).toBe('flow')
  })
})
