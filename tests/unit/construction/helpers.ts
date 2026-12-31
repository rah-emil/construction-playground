import { DEFAULT_PARAMS, generateBuilding } from '@/construction'
import { DEFAULT_ENVIRONMENT, resolveEnvironment } from '@/environment'
import type { BuildingElement, BuildingModel, HouseParams } from '@/domain/building'
import type { SiteConditions, SoilType } from '@/domain/environment'

export function build(
  params: Partial<HouseParams> = {},
  site: Partial<SiteConditions> = {},
  soilId?: SoilType,
): BuildingModel {
  const env = resolveEnvironment({
    ...DEFAULT_ENVIRONMENT,
    ...(soilId ? { soilId } : {}),
    site: { ...DEFAULT_ENVIRONMENT.site, ...site },
  })
  return generateBuilding({ ...DEFAULT_PARAMS, ...params }, env)
}

export const byId = (model: BuildingModel, id: string): BuildingElement => {
  const element = model.elements.find((e) => e.id === id)
  if (!element) throw new Error(`No element ${id}`)
  return element
}

export function quantity(model: BuildingModel, itemId: string, prefix = ''): number {
  return model.elements
    .filter((e) => e.id.startsWith(prefix))
    .flatMap((e) => e.takeoff)
    .reduce((sum, line) => sum + (line.itemId === itemId ? line.quantity : 0), 0)
}
