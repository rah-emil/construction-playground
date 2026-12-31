import type { Product, Supplier } from '@/domain/catalog'
import type { PriceOffer } from '@/domain/estimate'
import type { MaterialId } from './ids'
import { DEMO_DATE, DEMO_REGION, DEMO_SOURCE, getPrice } from './prices'

/** Fictional suppliers. A real shop appears here only together with its real, imported offers. */
export const SUPPLIERS: Supplier[] = [
  { id: 'demo-supplier-a', name: 'Демо-поставщик A', region: DEMO_REGION, demo: true },
  { id: 'demo-supplier-b', name: 'Демо-поставщик B', region: DEMO_REGION, demo: true },
  { id: 'demo-supplier-c', name: 'Демо-поставщик C', region: DEMO_REGION, demo: true },
]

/** Product id, material, name, and price of each supplier relative to the base price of the card. */
const demo: [
  id: string,
  materialId: MaterialId,
  name: string,
  factors: Partial<Record<'a' | 'b' | 'c', number>>,
][] = [
  ['demo-xps-standard', 'xps', 'Демо-товар: XPS 300 кПа', { a: 1, b: 1.06 }],
  ['demo-xps-strong', 'xps', 'Демо-товар: XPS 500 кПа', { b: 1.35 }],
  ['demo-eps-white', 'eps', 'Демо-товар: EPS белый', { a: 1, c: 0.95 }],
  ['demo-eps-graphite', 'eps', 'Демо-товар: EPS с графитом', { a: 1.25, c: 1.2 }],
  ['demo-wool-facade', 'mineral-wool', 'Демо-товар: плита фасадная', { a: 1.05, b: 1 }],
  ['demo-clay-250', 'hollow-clay-block', 'Демо-товар: блок керамический 250', { b: 1, c: 1.04 }],
  ['demo-aac-250', 'aac-block', 'Демо-товар: газоблок 250', { b: 1, c: 0.98 }],
  ['demo-bitumen-sbs', 'bitumen-membrane', 'Демо-товар: мембрана SBS 4 мм', { a: 1, b: 1.08 }],
  ['demo-tile-60', 'porcelain-tile', 'Демо-товар: керамогранит 60 × 60', { a: 1, c: 1.1 }],
  ['demo-tile-premium', 'porcelain-tile', 'Демо-товар: керамогранит с фактурой камня', { c: 1.7 }],
  ['demo-laminate-32', 'laminate', 'Демо-товар: ламинат класс 32', { a: 1, b: 0.94 }],
  ['demo-adhesive-c2te', 'tile-adhesive', 'Демо-товар: клей C2TE', { a: 1, b: 1.05, c: 0.97 }],
  ['demo-paint-matt', 'interior-paint', 'Демо-товар: краска матовая', { a: 1, c: 1.12 }],
]

export const PRODUCTS: Product[] = demo.map(([id, materialId, name, factors]) => ({
  id,
  materialId,
  name,
  supplierIds: Object.keys(factors).map((key) => `demo-supplier-${key}`),
  demo: true,
}))

/** Alternative offers for the catalogue. The estimate does not use them: it takes the base price from PRICES. */
export const SUPPLIER_OFFERS: PriceOffer[] = demo.flatMap(([productId, itemId, , factors]) =>
  Object.entries(factors).map(([key, factor]) => ({
    itemId,
    region: DEMO_REGION,
    currency: 'EUR' as const,
    amount: Math.round(getPrice(itemId)!.amount * factor * 100) / 100,
    source: DEMO_SOURCE,
    date: DEMO_DATE,
    priceType: 'retail' as const,
    demo: true,
    supplierId: `demo-supplier-${key}`,
    productId,
  })),
)
