import type { OperationId } from '@/construction/operations'

export type Unit = 'm' | 'm2' | 'm3' | 'kg' | 't' | 'pcs' | 'l' | 'h' | 'day' | 'set'

/** One input of a formula, shown to the user next to the result. */
export interface FormulaInput {
  label: string
  value: number
  unit: string
}

/**
 * A quantity produced by one element. `itemId` points to a material, a work or an equipment item.
 * An element belongs to exactly one operation and one stage, so nothing is counted twice.
 */
export interface TakeoffLine {
  itemType: 'material' | 'work' | 'equipment'
  itemId: string
  /** Net calculated quantity, without waste. */
  quantity: number
  unit: Unit
  /** Human readable formula in Russian, e.g. "длина × ширина × толщина". */
  formula: string
  inputs: FormulaInput[]
}

export interface PriceOffer {
  itemId: string
  region: string
  currency: 'EUR'
  /** Price per purchase pack for materials, per unit for works and equipment. */
  amount: number
  /** Where the number comes from. For demo prices say so. */
  source: string
  date: string
  priceType: 'retail' | 'trade' | 'labour' | 'rental' | 'delivery'
  /** true = invented teaching value, must be marked in the UI. */
  demo: boolean
  supplierId?: string
  productId?: string
}

export interface EstimateLine {
  key: string
  itemType: TakeoffLine['itemType']
  itemId: string
  name: string
  unit: Unit
  /** Calculated quantity. */
  netQuantity: number
  wasteFactor: number
  /** With waste. */
  requiredQuantity: number
  packSize: number
  packs: number
  /** What is really bought: packs * packSize. */
  purchasedQuantity: number
  leftover: number
  unitPrice: number // per pack for materials, per unit otherwise
  cost: number
  demoPrice: boolean
  sources: { elementId: string; operationId: OperationId; stageId: string; line: TakeoffLine }[]
}

export interface Estimate {
  lines: EstimateLine[]
  materials: number
  works: number
  equipment: number
  delivery: number
  /** null while there is no verified tax data. */
  tax: { rate: number; amount: number; note: string } | null
  total: number
}
