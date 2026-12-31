import type { BuildingElement, BuildingModel } from '@/domain/building'
import type { StageId } from '@/domain/education'
import { getOperation, operationIndex, OPERATIONS, type OperationId } from './operations'

export type TimelinePoint = { operation: OperationId } | 'empty-plot' | 'complete'

/** Marks what nobody builds. Its cost, if any, belongs to the clearing. */
const EXISTING: OperationId = 'site.clear'

/** Ground, water and wild plants: they are on the plot before any work, whatever operation comes first. */
export const isPreExisting = (element: BuildingElement): boolean => element.addedBy === EXISTING

/** Elements that exist right after the operation: addedBy <= at < removedBy. Pre-existing ones need no addedBy. */
export function elementsAt(model: BuildingModel, at: TimelinePoint): BuildingElement[] {
  if (at === 'empty-plot') return model.elements.filter(isPreExisting)
  const now = at === 'complete' ? OPERATIONS.length - 1 : operationIndex(at.operation)
  return model.elements.filter(
    (e) =>
      (isPreExisting(e) || operationIndex(e.addedBy) <= now) &&
      (!e.removedBy || operationIndex(e.removedBy) > now),
  )
}

/** Elements whose cost belongs to the stage. */
export function elementsOfStage(model: BuildingModel, stageId: StageId): BuildingElement[] {
  return model.elements.filter((e) => getOperation(e.addedBy).stageId === stageId)
}
