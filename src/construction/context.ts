import type { BuildingElement, ElementKind, HouseParams, LayerId } from '@/domain/building'
import type { MaterialId } from '@/catalog/ids'
import type { EnvironmentAdjustments, ResolvedEnvironment } from '@/domain/environment'
import type { MaterialLook } from '@/domain/catalog'
import type { TakeoffLine } from '@/domain/estimate'
import type { Primitive } from '@/domain/geometry'
import type { OperationId } from './operations'
import type { Levels } from './params'
import type { Plan } from './plan'
import { SIZE } from './params'

export interface NewElement {
  id: string
  kind: ElementKind
  layer: LayerId
  ru: string
  en: string
  material?: MaterialId
  description: string
  geometry: Primitive[]
  addedBy: OperationId
  removedBy?: OperationId
  takeoff?: TakeoffLine[]
  facts?: Record<string, string>
  look?: MaterialLook
}

/** Everything a part of the generator needs. Parts only read it and call `add`. */
export interface BuildContext {
  params: HouseParams
  env: ResolvedEnvironment
  adjustments: EnvironmentAdjustments
  levels: Levels
  plan: Plan
  facade: FacadeBuild
  elements: BuildingElement[]
  /** Elements without geometry are skipped: zero insulation is no element, not an empty one. */
  add: (element: NewElement) => void
}

/** Thicknesses outside the masonry, m. */
export interface FacadeBuild {
  insulated: boolean
  /** Insulation, or the levelling coat when there is none. */
  first: number
  base: number
  finish: number
  /** Distance from the frame to the finished face. */
  total: number
  /** Waterproofing, plinth insulation and its coat. */
  plinth: number
  /** The bigger of both: paving starts here. */
  offset: number
}

export function facadeBuild(params: HouseParams): FacadeBuild {
  const insulated = params.facade === 'etics' && params.wallInsulationThickness > 0
  const first = insulated ? params.wallInsulationThickness : 0.015
  const base = 0.006
  const finish = 0.004
  const total = first + base + finish
  const plinth = 0.005 + SIZE.plinthInsulation + 0.01
  return { insulated, first, base, finish, total, plinth, offset: Math.max(total, plinth) }
}

export function createAdder(elements: BuildingElement[]): BuildContext['add'] {
  return ({ ru, en, material, geometry, takeoff, facts, removedBy, ...rest }) => {
    if (geometry.length === 0) return
    elements.push({
      ...rest,
      name: { ru, en },
      ...(material ? { materialId: material } : {}),
      geometry,
      ...(removedBy ? { removedBy } : {}),
      takeoff: takeoff ?? [],
      ...(facts ? { facts } : {}),
    })
  }
}
