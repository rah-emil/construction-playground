/** Small helpers of the experiments. In a subfolder, because every file next to the experiments is one. */
import { getMaterial } from '@/catalog'
import type { MaterialId } from '@/catalog/ids'
import { buildEstimate, uValue, type EstimateScope } from '@/construction'
import type { BuildingModel, HouseParams } from '@/domain/building'
import type { MaterialLook } from '@/domain/catalog'
import type { ExperimentState, SceneContext } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'
import type { Estimate } from '@/domain/estimate'

/** Finished ground around the house, m. */
export const GROUND = -0.3

export const plain = (color: string, opacity?: number): MaterialLook => ({
  color,
  pattern: 'plain',
  ...(opacity === undefined ? {} : { opacity }),
})

export const box = (center: Vec3, x: number, y: number, z: number): Primitive => ({
  type: 'box',
  center,
  size: { x, y, z },
})

export const num = (value: number, digits = 1) =>
  value.toLocaleString('ru-RU', { maximumFractionDigits: digits }).replace('-', '−')

export const withParams = (state: ExperimentState, params: Partial<HouseParams>): ExperimentState => ({
  ...state,
  params: { ...state.params, ...params },
})

/** "выросла" / "уменьшилась" and so on, or null when nothing changed. */
export function change(before: number, after: number, up: string, down: string): string | null {
  if (Math.abs(after - before) < 1e-9) return null
  return after > before ? up : down
}

const estimates = new WeakMap<BuildingModel, Map<string, Estimate>>()

export function estimateOf(model: BuildingModel, scope: EstimateScope = { type: 'house' }): Estimate {
  let known = estimates.get(model)
  if (!known) estimates.set(model, (known = new Map()))
  const key = JSON.stringify(scope)
  let estimate = known.get(key)
  if (!estimate) known.set(key, (estimate = buildEstimate(model, scope)))
  return estimate
}

/** Net take-off of one catalogue item in the whole house. */
export const netQuantity = (model: BuildingModel, itemId: string) =>
  estimateOf(model).lines.find((line) => line.itemId === itemId)?.netQuantity ?? 0

export const conductivityOf = (id: MaterialId): number =>
  getMaterial(id)?.thermalConductivity?.numeric ?? Number.NaN

export const BLOCK_ID = {
  'hollow-clay': 'hollow-clay-block',
  aac: 'aac-block',
  'concrete-block': 'concrete-block',
} as const satisfies Record<HouseParams['wallBlock'], MaterialId>

export const BLOCK_NAME: Record<HouseParams['wallBlock'], string> = {
  'hollow-clay': 'керамический блок',
  aac: 'газобетон',
  'concrete-block': 'бетонный блок',
}

export const WALL = 0.25

export const isInsulated = (params: HouseParams) =>
  params.facade === 'etics' && params.wallInsulationThickness > 0

/** Layers of the outer wall from inside to outside; `core` is the masonry or the concrete of a column. */
export function wallLayers(params: HouseParams, core?: { thickness: number; conductivity: number }) {
  const insulated = isInsulated(params)
  return [
    { thickness: 0.015, conductivity: conductivityOf('gypsum-plaster') },
    core ?? { thickness: WALL, conductivity: conductivityOf(BLOCK_ID[params.wallBlock]) },
    ...(insulated
      ? [{ thickness: params.wallInsulationThickness, conductivity: conductivityOf(params.wallInsulation) }]
      : [{ thickness: 0.015, conductivity: conductivityOf('cement-plaster') }]),
    { thickness: 0.01, conductivity: conductivityOf('facade-render') },
  ]
}

export const wallU = (params: HouseParams) => uValue(wallLayers(params))
export const columnU = (params: HouseParams) =>
  uValue(wallLayers(params, { thickness: 0.3, conductivity: conductivityOf('ready-mix-concrete') }))

/** Distance from the frame to the finished face of the wall. */
export const skinOf = (params: HouseParams) =>
  (isInsulated(params) ? params.wallInsulationThickness : 0.015) + 0.01

/** Lowest point of the shallow part of the foundation (piles are not counted), m from the slab top. */
export function foundationBottom({ model }: SceneContext): number {
  let bottom = -0.4
  for (const element of model.elements) {
    if (element.id !== 'foundation.beams' && !element.id.startsWith('foundation.pad')) continue
    for (const p of element.geometry) {
      if (p.type === 'box') bottom = Math.min(bottom, p.center.y - p.size.y / 2)
      if (p.type === 'prism') bottom = Math.min(bottom, p.y0)
    }
  }
  return bottom
}
