/** Public entry of the catalogue: materials, tools, works, equipment and prices. Pure data, no UI. */
export { MATERIALS, MATERIAL_CATEGORIES, getMaterial } from './materials'
export { MATERIAL_PHOTOS } from './materials/photos'
export {
  PROPERTY_GUIDES,
  explainProperty,
  getPropertyGuide,
  propertiesOf,
  type PropertyGuide,
  type PropertyGuideId,
} from './properties'
export { TOOLS, TOOL_TYPES, getTool } from './tools'
export { TOOL_PHOTOS } from './tools/photos'
export { BUDGET_VERDICTS, TOOL_BUDGET, budgetMoments } from './tools/budget'
export { TOOL_OFFERS, TOOL_OFFERS_DATE, TOOL_OFFERS_REGION } from './tools/offers'
export { WORKS, getWork } from './works/works'
export { EQUIPMENT, getEquipment } from './works/equipment'
export { PRICES, getPrice } from './prices'
export { SHOP, SHOP_PRICES, shopPricesOf, type ShopPrice } from './shopPrices'
export { PRODUCTS, SUPPLIERS, SUPPLIER_OFFERS } from './products'
export { BLOCK_FORMATS, CONSUMPTION, EQUIPMENT_UNITS, MATERIAL_UNITS, WORK_UNITS, unitOf } from './units'
export { importOffers, type OfferImportError, type OfferImportResult } from './import'
export { EQUIPMENT_IDS, MATERIAL_IDS, TOOL_IDS, WORK_IDS } from './ids'
export type { EquipmentId, MaterialId, ToolId, WorkId } from './ids'
