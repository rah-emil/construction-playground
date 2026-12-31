/** The real house in the engine: open /dev/engine.html?house */
import { DEFAULT_PARAMS, elementsAt, generateBuilding, OPERATIONS } from '../src/construction'
import { DEFAULT_ENVIRONMENT, resolveEnvironment } from '../src/environment'
import type { SceneContent } from '../src/engine'
import { lookOf } from '../src/services/scenePlan'

const model = generateBuilding(DEFAULT_PARAMS, resolveEnvironment(DEFAULT_ENVIRONMENT))

export const operations = OPERATIONS.map(({ id }) => id)

export const houseAt = (at: Parameters<typeof elementsAt>[1]): SceneContent => ({
  elements: elementsAt(model, at),
  overlays: [],
  looks: lookOf,
})
