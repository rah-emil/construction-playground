import type { LocalizedName } from './common'
import type { Primitive } from './geometry'
import type { TakeoffLine } from './estimate'
import type { MaterialLook } from './catalog'
import type { OperationId } from '@/construction/operations'

export type FoundationType = 'raft' | 'strip' | 'pad' | 'pile'
export type WallBlockType = 'hollow-clay' | 'aac' | 'concrete-block'
export type InsulationType = 'eps' | 'xps' | 'mineral-wool'
export type FloorFinishType = 'porcelain-tile' | 'laminate' | 'engineered-wood'
export type FacadeType = 'etics' | 'plain-render'
export type RoofCoverType = 'bitumen' | 'pvc-membrane'

/** Everything the user may change about the house. Plain JSON: it is saved and compared as is. */
export interface HouseParams {
  /** Outer length of the frame along x, m. */
  length: number
  /** Outer width of the frame along z, m. */
  width: number
  /** From the top of the ground slab to the top of the roof slab, m. */
  storeyHeight: number
  /** Multiplier for the width of every window, 0.6..1.5. */
  windowScale: number
  foundation: FoundationType
  wallBlock: WallBlockType
  wallInsulation: InsulationType
  /** 0 = no insulation. m. */
  wallInsulationThickness: number
  roofInsulationThickness: number
  roofCover: RoofCoverType
  facade: FacadeType
  floorFinish: FloorFinishType
  /** Side of a square floor tile, m. */
  tileSize: number
  /** Clockwise rotation of the terrace facade from true south, degrees. The model itself is not rotated, the sun is. */
  orientation: number
  pvPanels: number
  pool: boolean
}

export type LayerId =
  | 'terrain'
  | 'soil'
  | 'water'
  | 'site'
  | 'earthworks'
  | 'foundation'
  | 'formwork'
  | 'rebar'
  | 'frame'
  | 'slab'
  | 'walls'
  | 'partitions'
  | 'openings'
  | 'roof'
  | 'insulation'
  | 'waterproofing'
  | 'plumbing'
  | 'sewer'
  | 'electrical'
  | 'low-current'
  | 'ventilation'
  | 'hvac'
  | 'solar'
  | 'finishes'
  | 'furniture'
  | 'facade'
  | 'landscape'

export type ElementKind =
  | 'terrain'
  | 'soil-layer'
  | 'groundwater'
  | 'excavation'
  | 'site-object'
  | 'set-out'
  | 'foundation'
  | 'concrete-slab'
  | 'column'
  | 'beam'
  | 'wall'
  | 'partition'
  | 'lintel'
  | 'rebar'
  | 'formwork'
  | 'insulation'
  | 'membrane'
  | 'roof-layer'
  | 'window'
  | 'door'
  | 'pipe'
  | 'duct'
  | 'cable'
  | 'electrical-panel'
  | 'device'
  | 'appliance'
  | 'solar-panel'
  | 'plaster'
  | 'tile'
  | 'floor-layer'
  | 'ceiling'
  | 'paint'
  | 'sanitary'
  | 'furniture'
  | 'facade-layer'
  | 'paving'
  | 'fence'
  | 'plant'
  | 'pool'

/** One buildable thing. The 3D scene, the estimate, the info panel and the checks all read this. */
export interface BuildingElement {
  /** Stable and readable, e.g. "column.B2", "wall.south.sill". */
  id: string
  kind: ElementKind
  layer: LayerId
  name: LocalizedName
  /** Main material: id in the materials catalogue. Absent for terrain, air etc. */
  materialId?: string
  /** Overrides the look of the material, e.g. the colour of a soil layer. */
  look?: MaterialLook
  /** What it is for, 1-2 sentences in Russian. */
  description: string
  geometry: Primitive[]
  /** Operation after which the element exists. */
  addedBy: OperationId
  /** Operation after which it is gone (formwork, props, fence, soil that was dug out). */
  removedBy?: OperationId
  /** Quantities. Empty for things that cost nothing or are counted elsewhere. */
  takeoff: TakeoffLine[]
  /** Free facts for the info panel, e.g. { "Сечение": "0,30 × 0,30 м" }. */
  facts?: Record<string, string>
}

export interface Room {
  id: string
  name: LocalizedName
  /** Clear inner rectangle in plan, m. */
  x0: number
  z0: number
  x1: number
  z1: number
  area: number
  wet: boolean
}

/** Derived numbers used by lessons, tasks and experiments. All m, m2, m3, kg unless named otherwise. */
export interface BuildingMetrics {
  grossArea: number
  netFloorArea: number
  volume: number
  perimeter: number
  externalWallArea: number // net, without openings
  windowArea: number
  doorArea: number
  roofArea: number
  foundationConcrete: number
  frameConcrete: number // columns, beams, roof slab
  concreteTotal: number
  rebarMass: number
  excavationVolume: number
  wallMass: number
  tileArea: number
}

export interface BuildingModel {
  params: HouseParams
  elements: BuildingElement[]
  rooms: Room[]
  metrics: BuildingMetrics
}
