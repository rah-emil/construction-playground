import { getOperation, type OperationId } from '@/construction/operations'
import type { Substage } from '@/domain/education'

/** The operation a step shows, if it belongs to this stage: only then the step has its own elements and cost. */
export function stageOperation(step: Substage, stageId: string | null): OperationId | null {
  const { at } = step.view
  if (typeof at !== 'object') return null
  return getOperation(at.operation)?.stageId === stageId ? at.operation : null
}
