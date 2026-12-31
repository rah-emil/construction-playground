/** Environment Engine: climate, soil and site -> transparent rules. Pure data and functions. docs/environment-model.md */
export {
  annualPrecipitation,
  CLIMATE_PARAMETERS,
  climateParameterOrigin,
  CLIMATES,
  type ClimateParameter,
  type ParameterDefinition,
} from './climates'
export { isFrostSusceptible, mayContainLooseSand, SOILS, weakTopThickness } from './soils'
export { heightDifference, highestGroundwater, SITE_PARAMETERS } from './site'
export { DEFAULT_ENVIRONMENT, DEFAULT_SCENARIO_ID, SCENARIOS } from './scenarios'
export { LEVEL_LABELS, LEVELS_ORDER } from './levels'
export {
  ENVIRONMENT_PARAMETERS,
  formatParameter,
  parameterLabel,
  parameterValue,
  resolveEnvironment,
  type AdjustableEnvironmentState,
  type ClimateOverrides,
} from './resolve'
export { RULE_REFERENCES, RULES } from './rules'
export { diffEnvironments, evaluateRules, type EnvironmentDiff } from './diff'
export {
  ADJUSTMENT_LIMITS,
  adjustmentsFor,
  explainAdjustments,
  type AdjustmentNote,
  type InsulationAdvice,
} from './adjustments'
