import { expect, it } from 'vitest'
import { getMaterial, getPrice, SHOP_PRICES } from '@/catalog'
import {
  cashFlow,
  fullOffer,
  homeVat,
  OFFERS,
  offerTotal,
  OWN_MONEY,
  permitFee,
} from '@/education/stages/13-permits-budget/money'

it('charges every square metre under a slab and the pool separately', () => {
  expect(permitFee({ covered: 184 })).toBe(552)
  expect(permitFee({ covered: 0, pool: 32 })).toBe(576)
})

it('applies the reduced VAT rate up to the limits and loses it above them', () => {
  expect(homeVat(130, 2000).vat).toBeCloseTo(13_000)
  expect(homeVat(190, 2000).vat).toBeCloseTo(38_673.68)
  expect(homeVat(191, 2000).vat).toBeCloseTo(72_580)
  // 170 m² at 2800 EUR: the area is fine, the price is above 475 000 EUR.
  expect(homeVat(170, 2800).lost).toBe(true)
  // Worked example of the Tax Department circular: 160 m² for 370 000 EUR.
  expect(homeVat(160, 370_000 / 160).reducedPart).toBeCloseTo(284_375)
  expect(homeVat(160, 370_000 / 160).vat).toBeCloseTo(30_487.5)
})

it('makes the cheap offer dearer once its gaps are filled', () => {
  expect(offerTotal(OFFERS.a.lines)).toBeLessThan(offerTotal(OFFERS.b.lines))
  expect(fullOffer(OFFERS.a.lines)).toBe(227_800)
  expect(fullOffer(OFFERS.b.lines)).toBe(216_000)
})

it('needs more own money before the last bank payment than at the end', () => {
  const once = cashFlow({ advance: 0.1, finishParts: 1 })
  expect(once.peak).toBeCloseTo(175_680)
  expect(once.final).toBeCloseTo(115_200)
  expect(cashFlow({ advance: 0.1, finishParts: 3 }).peak).toBeLessThan(OWN_MONEY)
  expect(cashFlow({ advance: 0.3, finishParts: 3 }).peak).toBeGreaterThan(OWN_MONEY)
  // Bank money that comes in the week of the next bill comes too late for it.
  expect(cashFlow({ advance: 0.1, finishParts: 3, bankDelay: 2 }).peak).toBeCloseTo(155_520)
})

it('links shop prices to real cards and secure product pages', () => {
  for (const item of SHOP_PRICES) {
    expect(getMaterial(item.materialId), item.materialId).toBeDefined()
    expect(getPrice(item.materialId)).toBeDefined()
    expect(item.amount).toBeGreaterThan(0)
    expect(item.url).toMatch(/^https:\/\/superhome\.com\.cy\/.+-\d{7}$/)
  }
})
