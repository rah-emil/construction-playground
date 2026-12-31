import type { MaterialId } from './ids'

/**
 * Prices read on the public product pages of one Cyprus DIY shop. They are examples for comparison: the estimate keeps
 * the teaching prices of prices.ts, because one retail offer is neither a trade price nor the exact product of the card.
 */
export interface ShopPrice {
  materialId: MaterialId
  product: string
  /** EUR for one pack as sold. */
  amount: number
  /** Quantity in the unit of the material card. */
  quantity: number
  packLabel: string
  url: string
}

export const SHOP = { name: 'Superhome Center', region: 'Кипр', date: '2026-12-31' }

const BASE = 'https://superhome.com.cy/english/products/'
const GLUES = 'hardware-paints/glues-adhesives/'
const row = (
  materialId: MaterialId,
  product: string,
  amount: number,
  quantity: number,
  packLabel: string,
  path: string,
): ShopPrice => ({ materialId, product, amount, quantity, packLabel, url: BASE + path })

const PLASTER = `${GLUES}building-materials/peletico-pelemix-build-plaster-25kg-grey-0252041`

export const SHOP_PRICES: ShopPrice[] = [
  row('masonry-mortar', 'Peletico Pelemix Build & Plaster', 6.09, 25, 'мешок 25 кг', PLASTER),
  row('cement-plaster', 'Peletico Pelemix Build & Plaster', 6.09, 25, 'мешок 25 кг', PLASTER),
  row(
    'tile-adhesive',
    'Peletico Pelecrete C1',
    10.09,
    25,
    'мешок 25 кг',
    `${GLUES}building-materials/peletico-pelecrete-c1-25kg-white-0161272`,
  ),
  row(
    'tile-adhesive',
    'Pelecrete Flex C2TE-S1',
    15.29,
    25,
    'мешок 25 кг',
    `${GLUES}building-materials/pelecrete-flex-c2te-s1-25kg-white-0161273`,
  ),
  row(
    'tile-grout',
    'Isomat CG2, белая',
    6.69,
    5,
    'мешок 5 кг',
    `${GLUES}building-materials/isomat-colored-cement-based-tile-grouts-cg2-white-5kg-0070956`,
  ),
  row(
    'laminate',
    'Purefloor Siroco, 7 мм',
    35.99,
    2.58,
    'пачка 2,58 м²',
    'home-kitchenware/carpets-flooring/laminate/purefloor-siroco-laminate-flooring-7mm-2-58m-oak-0285772',
  ),
  row(
    'interior-paint',
    'Superlux Super Paint',
    18.99,
    9,
    'ведро 9 л',
    'hardware-paints/paints/emulsion-paints/superlux-super-paint-9l-white-0248243',
  ),
  row(
    'interior-paint',
    'Vivechrom Acrylic Pro',
    51.99,
    9,
    'ведро 9 л',
    'hardware-paints/paints/emulsion-paints/vivechrom-acrylic-pro-emulsion-9l-white-0213872',
  ),
  row(
    'sealant',
    'Super Silicone',
    3.19,
    8,
    'картридж 280 мл',
    `${GLUES}building-materials/super-silicone-white-280ml-0129096`,
  ),
  row(
    'pu-foam',
    'Hauser PU-Foam',
    4.99,
    15,
    'баллон 750 мл',
    `${GLUES}polyurethane-foams/hauser-pu-foam-straw-750ml-0142252`,
  ),
  row(
    'pu-foam',
    'Sika Boom-P',
    8.49,
    15,
    'баллон 750 мл',
    `${GLUES}polyurethane-foams/sika-boom-p-pu-foam-straw750ml-0232021`,
  ),
  row(
    'smoke-detector',
    'Brennenstuhl BR101',
    9.99,
    1,
    'шт.',
    'hardware-paints/hardware/fire-protection/brennenstuhl-smoke-detector-br101-0200881',
  ),
  row(
    'split-ac',
    'Eurolamp, 12 000 BTU',
    269.99,
    1,
    'комплект',
    'home-appliances-entertainment/cooling/air-conditions/eurolamp-air-conditioner-12000btu-wifi-dc-inverter-r32-xab1-panel-4in1-filter-ifeel-golden-fins-3d-air-a-a-zephyrus-0286354',
  ),
  row(
    'split-ac',
    'Bosch Series 4, 12 000 BTU',
    518.99,
    1,
    'комплект',
    'home-appliances-entertainment/cooling/air-conditions/bosch-asi12dw30-air-condition-series-4-12000-btu-white-0264997',
  ),
  row(
    'socket-switch',
    'SVG, двойная розетка 13 А, без коробки',
    5.29,
    1,
    'шт.',
    'lighting-electrical/electrical/switches/svg-white-w1-13a-2gang-switched-socket-0158834',
  ),
  row(
    'toilet',
    'WC Momo 6236',
    89.99,
    1,
    'комплект',
    'products-on-offer/wc-momo-6236-complete-s-trap-0260306',
  ),
]

export const shopPricesOf = (materialId: string) => SHOP_PRICES.filter((x) => x.materialId === materialId)
