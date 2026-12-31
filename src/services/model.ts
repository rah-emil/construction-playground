/**
 * Memoised access to the expensive pure functions. Every screen asks for a model or an estimate here,
 * so the same parameters are generated once, whoever needs them.
 */
import { buildEstimate, generateBuilding, type EstimateScope } from '@/construction'
import type { BuildingModel, HouseParams } from '@/domain/building'
import type { SceneContext } from '@/domain/education'
import type { EnvironmentState } from '@/domain/environment'
import type { Estimate } from '@/domain/estimate'
import { resolveEnvironment } from '@/environment'
import { cloneJson } from './json'

const MAX_MODELS = 12
const contexts = new Map<string, SceneContext>()
const estimates = new WeakMap<BuildingModel, Map<string, Estimate>>()

export function getContext(params: HouseParams, environment: EnvironmentState): SceneContext {
  const key = JSON.stringify([params, environment])
  const cached = contexts.get(key)
  if (cached) {
    // Re-insert: a Map keeps insertion order, so the first key is always the least recently used one.
    contexts.delete(key)
    contexts.set(key, cached)
    return cached
  }
  const resolved = resolveEnvironment(cloneJson(environment))
  const context: SceneContext = {
    model: generateBuilding(cloneJson(params), resolved),
    environment: resolved,
  }
  contexts.set(key, context)
  if (contexts.size > MAX_MODELS) contexts.delete(contexts.keys().next().value!)
  return context
}

export function getEstimate(model: BuildingModel, scope: EstimateScope = { type: 'house' }): Estimate {
  let byScope = estimates.get(model)
  if (!byScope) estimates.set(model, (byScope = new Map()))
  const key = JSON.stringify(scope)
  let estimate = byScope.get(key)
  if (!estimate) byScope.set(key, (estimate = buildEstimate(model, scope)))
  return estimate
}
