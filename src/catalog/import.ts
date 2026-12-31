import type { PriceOffer, Unit } from '@/domain/estimate'
import { getMaterial } from './materials'
import { unitOf } from './units'

/**
 * Entry point for future supplier data: a plain JSON file prepared outside the app. Nothing here goes to the network.
 *
 * { "version": 1, "offers": [ { "itemId": "xps", "unit": "m3", "packSize": 0.3, "amount": 60, "currency": "EUR",
 *   "region": "...", "source": "...", "date": "2027-01-15", "priceType": "retail", "demo": false,
 *   "supplierId": "...", "productId": "..." } ] }
 *
 * `amount` is the price of one supplier pack of `packSize` units (default 1). It is converted to the pack of the card.
 */
export interface OfferImportError {
  /** Index in `offers`, -1 for the file itself. */
  index: number
  field: string
  message: string
}

export interface OfferImportResult {
  offers: PriceOffer[]
  errors: OfferImportError[]
}

const PRICE_TYPES: readonly string[] = [
  'retail',
  'trade',
  'labour',
  'rental',
  'delivery',
] satisfies PriceOffer['priceType'][]

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''

const isPositive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0

function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

/** Checks every offer; valid ones are returned even when others are wrong. */
export function importOffers(data: unknown): OfferImportResult {
  if (!isRecord(data) || data.version !== 1 || !Array.isArray(data.offers)) {
    return {
      offers: [],
      errors: [{ index: -1, field: 'file', message: 'Нужен объект { "version": 1, "offers": [...] }' }],
    }
  }

  const offers: PriceOffer[] = []
  const errors: OfferImportError[] = []
  const seen = new Set<string>()

  data.offers.forEach((raw: unknown, index: number) => {
    const found: OfferImportError[] = []
    const check = (valid: boolean, field: string, message: string) => {
      if (!valid) found.push({ index, field, message })
    }
    if (!isRecord(raw)) {
      errors.push({ index, field: 'offer', message: 'Предложение должно быть объектом' })
      return
    }

    const unit: Unit | undefined = isText(raw.itemId) ? unitOf(raw.itemId) : undefined
    const packSize = raw.packSize ?? 1
    check(unit !== undefined, 'itemId', 'Нет такой позиции в каталоге')
    check(unit === undefined || raw.unit === unit, 'unit', `Единица должна быть «${unit}»`)
    check(isPositive(packSize), 'packSize', 'Размер упаковки должен быть больше нуля')
    check(isPositive(raw.amount), 'amount', 'Цена должна быть числом больше нуля')
    check(raw.currency === 'EUR', 'currency', 'Поддерживается только EUR')
    check(isText(raw.region), 'region', 'Укажите регион')
    check(isText(raw.source), 'source', 'Укажите источник цены')
    check(isIsoDate(raw.date), 'date', 'Дата нужна в виде ГГГГ-ММ-ДД')
    check(PRICE_TYPES.includes(raw.priceType as string), 'priceType', 'Неизвестный тип цены')
    check(typeof raw.demo === 'boolean', 'demo', 'Укажите demo: true или false')
    check(raw.supplierId === undefined || isText(raw.supplierId), 'supplierId', 'Пустой поставщик')
    check(raw.productId === undefined || isText(raw.productId), 'productId', 'Пустой товар')

    const key = JSON.stringify([raw.itemId, raw.region, raw.priceType, raw.supplierId, raw.productId])
    if (found.length === 0) check(!seen.has(key), 'offer', 'Повтор предложения')
    if (found.length > 0) {
      errors.push(...found)
      return
    }
    seen.add(key)

    const itemId = raw.itemId as string
    const cardPack = getMaterial(itemId)?.packSize ?? 1
    const offer: PriceOffer = {
      itemId,
      region: raw.region as string,
      currency: 'EUR',
      amount: ((raw.amount as number) * cardPack) / (packSize as number),
      source: raw.source as string,
      date: raw.date as string,
      priceType: raw.priceType as PriceOffer['priceType'],
      demo: raw.demo as boolean,
    }
    if (isText(raw.supplierId)) offer.supplierId = raw.supplierId
    if (isText(raw.productId)) offer.productId = raw.productId
    offers.push(offer)
  })

  return { offers, errors }
}
