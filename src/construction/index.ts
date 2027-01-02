/** Building model: geometry, take-off, estimate. Pure functions, no Vue and no Babylon. See docs/house-spec.md. */
export {
  DEFAULT_PARAMS,
  LAYERS,
  LEVELS,
  levelsFor,
  normalizeParams,
  PARAM_LIMITS,
  PLOT,
  SIZE,
  type Levels,
  type NumericParam,
} from './params'
export { finishedGround, generateBuilding } from './generate'
export { elementsAt, elementsOfStage, isPreExisting, type TimelinePoint } from './timeline'
export {
  buildEstimate,
  DELIVERED_MATERIALS,
  DELIVERY_RATE,
  DELIVERY_RULE,
  estimateToCsv,
  estimateToJson,
  type EstimateScope,
} from './estimate'
export {
  barCount,
  packsFor,
  piecesAlong,
  polygonArea,
  polygonPerimeter,
  prismVolume,
  rebarKgPerMetre,
  RSE,
  RSI,
  thermalResistance,
  uValue,
} from './calculators'
export { validateModel, type ModelIssue } from './validate'
export {
  getOperation,
  operationIndex,
  OPERATIONS,
  operationsOfStage,
  type Operation,
  type OperationId,
} from './operations'
export {
  beamStirrups,
  columnHoops,
  columnEndZone,
  criticalLength,
  hoopCount,
  HOOPS,
  STIRRUPS,
} from './systems/frame'
