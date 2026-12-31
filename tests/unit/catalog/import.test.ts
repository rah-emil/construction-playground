import { describe, expect, it } from 'vitest'
import { getMaterial, importOffers } from '@/catalog'

const offer = {
  itemId: 'xps',
  unit: 'm3',
  packSize: 0.6,
  amount: 120,
  currency: 'EUR',
  region: 'Тест',
  source: 'Файл теста',
  date: '2027-01-15',
  priceType: 'retail',
  demo: false,
}
const file = (...offers: unknown[]) => ({ version: 1, offers })

describe('importOffers', () => {
  it('converts the supplier pack to the pack of the card', () => {
    const { offers, errors } = importOffers(file(offer))
    expect(errors).toEqual([])
    // 120 EUR for 0.6 m3 = 200 EUR/m3; the card pack is 0.3 m3
    expect(getMaterial('xps')?.packSize).toBe(0.3)
    expect(offers[0]?.amount).toBeCloseTo(60)
    expect(offers[0]?.demo).toBe(false)
  })

  it('takes works per unit', () => {
    const work = {
      ...offer,
      itemId: 'work-masonry',
      unit: 'm2',
      packSize: undefined,
      amount: 25,
      priceType: 'labour',
    }
    expect(importOffers(file(work)).offers[0]?.amount).toBe(25)
  })

  it.each([
    ['itemId', { itemId: 'unknown' }],
    ['unit', { unit: 'm2' }],
    ['packSize', { packSize: 0 }],
    ['amount', { amount: -1 }],
    ['amount', { amount: '12' }],
    ['amount', { amount: Number.NaN }],
    ['currency', { currency: 'USD' }],
    ['region', { region: ' ' }],
    ['source', { source: undefined }],
    ['date', { date: '2027-02-30' }],
    ['date', { date: '15.01.2027' }],
    ['priceType', { priceType: 'gift' }],
    ['demo', { demo: undefined }],
    ['supplierId', { supplierId: 5 }],
  ])('rejects a wrong %s', (field, change) => {
    const { offers, errors } = importOffers(file({ ...offer, ...change }))
    expect(offers).toEqual([])
    expect(errors.map((error) => error.field)).toEqual([field])
  })

  it('keeps valid offers next to wrong ones and rejects repeats', () => {
    const { offers, errors } = importOffers(file(offer, null, offer))
    expect(offers).toHaveLength(1)
    expect(errors.map(({ index, field }) => [index, field])).toEqual([
      [1, 'offer'],
      [2, 'offer'],
    ])
  })

  it.each([null, [], 'text', { offers: [] }, { version: 2, offers: [] }, { version: 1, offers: {} }])(
    'rejects a file of the wrong shape: %j',
    (data) => {
      expect(importOffers(data).errors[0]?.index).toBe(-1)
    },
  )
})
