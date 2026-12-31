import type { LocalizedName, Reference } from './common'
import type { Unit } from './estimate'

/** Category -> material type -> product -> supplier -> price offer. */
export type MaterialCategory =
  | 'concrete'
  | 'steel'
  | 'masonry'
  | 'timber'
  | 'insulation'
  | 'waterproofing'
  | 'aggregates'
  | 'mortars'
  | 'finishes'
  | 'flooring'
  | 'openings'
  | 'plumbing'
  | 'electrical'
  | 'hvac'
  | 'solar'
  | 'facade'
  | 'landscape'
  | 'fixings'

/** A property with a real value. Leave the property out when it is unknown, never guess. */
export interface MaterialProperty {
  label: string
  value: string
  /** Numeric value in SI for calculators, when there is one (kg/m3, W/(m*K), MPa ...). */
  numeric?: number
  unit?: string
  /** Reference id, or 'typical' for a generic textbook range. */
  source: string
}

export interface Material {
  id: string
  name: LocalizedName
  category: MaterialCategory
  description: string
  purpose: string[]
  composition: string
  /** kg/m3 */
  density?: MaterialProperty
  /** W/(m*K) */
  thermalConductivity?: MaterialProperty
  strength?: MaterialProperty
  fireReaction?: MaterialProperty
  moisture?: string
  otherProperties?: MaterialProperty[]
  useConditions: string[]
  storage: string[]
  compatibility: string[]
  limitations: string[]
  alternatives: string[] // material ids
  typicalMistakes: string[]
  unit: Unit
  /** Quantity (in `unit`) in one purchase pack, 1 if sold by the unit. */
  packSize: number
  packLabel: string // "мешок 25 кг", "м³ с доставкой миксером"
  /** 0.05 = 5 % added for cutting and losses. */
  wasteFactor: number
  /** Colour and pattern for the 3D scene and the schematic picture. */
  look: MaterialLook
  references: string[] // Reference ids from src/education/references
}

export type SurfacePattern =
  | 'plain'
  | 'brick'
  | 'block'
  | 'concrete'
  | 'wood'
  | 'tile'
  | 'soil'
  | 'gravel'
  | 'grass'
  | 'insulation'
  | 'metal'
  | 'water'
  | 'glass'

export interface MaterialLook {
  color: string // #rrggbb
  pattern: SurfacePattern
  /** 0..1, default 1 */
  opacity?: number
  /** Real size of one pattern repeat, m. */
  scale?: number
}

export interface Product {
  id: string
  materialId: string
  name: string
  supplierIds: string[]
  demo: boolean
}

export interface Supplier {
  id: string
  name: string
  region: string
  url?: string
  demo: boolean
}

export interface WorkItem {
  id: string
  name: LocalizedName
  unit: Unit
  trade: string // who does it, Russian
  description: string
}

export interface EquipmentItem {
  id: string
  name: LocalizedName
  unit: Unit
  description: string
}

export interface Tool {
  id: string
  name: LocalizedName
  type: 'measuring' | 'hand' | 'power' | 'machine' | 'safety'
  appearance: string
  purpose: string
  principle: string
  varieties: string[]
  risks: string[]
  needsTrainedOperator: boolean
  operatorNote: string
  /** Simple pictogram drawn by the UI: a lucide icon name. */
  icon: string
}

/** A real photo with everything its licence asks to show. Used by tools and materials. */
export interface CatalogPhoto {
  /** Path in `public/photos`, "tools/excavator.webp". The list uses the file with the same name in `small/`. */
  file: string
  /** What exactly is in the picture; also the alternative text. */
  shows: string
  title: string
  author: string
  license: string
  licenseUrl: string
  /** Page of the original file. */
  source: string
  /** What was changed besides the size, when anything was: licences ask to say so. */
  edit?: string
  width: number
  height: number
}

/** A price read on an opened page of the seller. Never typed from memory. */
export interface ToolOffer {
  kind: 'buy' | 'rent'
  product: string
  amount: number
  /** Upper end when the seller gives a range. */
  amountTo?: number
  currency: 'EUR' | 'GBP' | 'USD'
  /** What the amount is for: "шт.", "день", "час". */
  per: string
  note?: string
  seller: string
  /** Country of the seller. Anything but Cyprus is shown with a warning. */
  region: string
  url: string
  /** Only what the seller says; 'not-stated' when the page is silent. */
  vat: 'included' | 'excluded' | 'not-stated'
}

export type { Reference }
