import type {
  ClimateProfile,
  EnvironmentParameter,
  EnvironmentState,
  Level,
  ResolvedEnvironment,
  SiteConditions,
} from '@/domain/environment'
import {
  annualPrecipitation,
  CLIMATE_PARAMETERS,
  CLIMATES,
  DEFAULT_CLIMATE_ID,
  type ClimateParameter,
  type ParameterDefinition,
} from './climates'
import { isLevel } from './levels'
import { DEFAULT_SITE, SITE_PARAMETERS } from './site'
import { SOILS } from './soils'

export type ClimateOverrides = Partial<{
  [P in ClimateParameter]: P extends 'snow' | 'wind' | 'seaProximity' | 'salinity' | 'overheatingRisk'
    ? Level
    : number
}>

/** Saved state with single climate parameters changed by the user. Plain JSON, assignable to EnvironmentState. */
export interface AdjustableEnvironmentState extends EnvironmentState {
  climateOverrides?: ClimateOverrides
}

/** Returns a valid value or undefined when the input is unusable (old or damaged saved state). */
function sanitize(definition: ParameterDefinition, value: unknown): number | Level | undefined {
  if (definition.type === 'level') return isLevel(value) ? value : undefined
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined
  return Math.min(definition.max, Math.max(definition.min, value))
}

function sanitizeSite(site: Partial<SiteConditions> | undefined): SiteConditions {
  const result: Record<string, number | Level> = { ...DEFAULT_SITE }
  for (const key of Object.keys(SITE_PARAMETERS) as (keyof SiteConditions)[]) {
    const value = sanitize(SITE_PARAMETERS[key], site?.[key])
    if (value !== undefined) result[key] = value
  }
  return result as unknown as SiteConditions
}

function sanitizeOverrides(overrides: ClimateOverrides | undefined): ClimateOverrides {
  const result: Record<string, number | Level> = {}
  for (const key of Object.keys(CLIMATE_PARAMETERS) as ClimateParameter[]) {
    const value = sanitize(CLIMATE_PARAMETERS[key], overrides?.[key])
    if (value !== undefined) result[key] = value
  }
  return result as ClimateOverrides
}

function applyOverrides(base: ClimateProfile, overrides: ClimateOverrides): ClimateProfile {
  if (Object.keys(overrides).length === 0) return base
  const { precipitation, humidity, ...direct } = overrides
  const climate: ClimateProfile = { ...base, ...direct }
  if (humidity !== undefined) climate.relativeHumidity = humidity
  if (precipitation !== undefined) {
    const total = annualPrecipitation(base)
    climate.monthlyPrecipitation = base.monthlyPrecipitation.map((month) =>
      total > 0 ? (month * precipitation) / total : precipitation / 12,
    )
  }
  climate.maxTemperature = Math.max(climate.maxTemperature, climate.minTemperature)
  climate.monthlyTemperature = base.monthlyTemperature.map((month) =>
    Math.min(climate.maxTemperature, Math.max(climate.minTemperature, month)),
  )
  climate.origin = {
    kind: 'demo',
    note: `Изменено пользователем. Исходный профиль: ${base.name.ru}. ${base.origin.note}`,
    ...(base.origin.referenceIds && { referenceIds: base.origin.referenceIds }),
  }
  return climate
}

/**
 * Ids -> profiles. Never throws: unknown ids fall back to the default climate and soil, numbers are clamped.
 * `state` of the result is the cleaned state that was really used.
 */
export function resolveEnvironment(state: EnvironmentState): ResolvedEnvironment {
  const base =
    CLIMATES.find((climate) => climate.id === state.climateId) ??
    CLIMATES.find((climate) => climate.id === DEFAULT_CLIMATE_ID)!
  const soil =
    SOILS.find((profile) => profile.id === state.soilId) ?? SOILS.find((profile) => profile.id === 'loam')!
  const site = sanitizeSite(state.site)
  const climateOverrides = sanitizeOverrides((state as AdjustableEnvironmentState).climateOverrides)
  const clean: AdjustableEnvironmentState = { climateId: base.id, soilId: soil.id, site: { ...site } }
  if (Object.keys(climateOverrides).length > 0) clean.climateOverrides = climateOverrides
  return { state: clean, climate: applyOverrides(base, climateOverrides), soil, site }
}

const CLIMATE_GETTERS: Record<ClimateParameter, (climate: ClimateProfile) => number | Level> = {
  frostDepth: (climate) => climate.frostDepth,
  minTemperature: (climate) => climate.minTemperature,
  maxTemperature: (climate) => climate.maxTemperature,
  precipitation: (climate) => Math.round(annualPrecipitation(climate)),
  humidity: (climate) => climate.relativeHumidity,
  snow: (climate) => climate.snow,
  wind: (climate) => climate.wind,
  solarRadiation: (climate) => climate.solarRadiation,
  seaProximity: (climate) => climate.seaProximity,
  salinity: (climate) => climate.salinity,
  overheatingRisk: (climate) => climate.overheatingRisk,
  freezeThawCycles: (climate) => climate.freezeThawCycles,
}

const isClimateParameter = (parameter: EnvironmentParameter): parameter is ClimateParameter =>
  parameter in CLIMATE_PARAMETERS

/** All parameters in display order: soil, site, climate. */
export const ENVIRONMENT_PARAMETERS: readonly EnvironmentParameter[] = [
  'soil',
  ...(Object.keys(SITE_PARAMETERS) as (keyof SiteConditions)[]),
  ...(Object.keys(CLIMATE_PARAMETERS) as ClimateParameter[]),
]

export function parameterValue(env: ResolvedEnvironment, parameter: EnvironmentParameter): string | number {
  if (parameter === 'soil') return env.soil.id
  if (isClimateParameter(parameter)) return CLIMATE_GETTERS[parameter](env.climate)
  return env.site[parameter]
}

export function parameterLabel(parameter: EnvironmentParameter): string {
  if (parameter === 'soil') return 'Грунт'
  return (isClimateParameter(parameter) ? CLIMATE_PARAMETERS[parameter] : SITE_PARAMETERS[parameter]).label
}

/** Value with Russian wording, decimal comma and unit, e.g. "1,6 м". */
export function formatParameter(env: ResolvedEnvironment, parameter: EnvironmentParameter): string {
  if (parameter === 'soil') return env.soil.name.ru
  const definition = isClimateParameter(parameter)
    ? CLIMATE_PARAMETERS[parameter]
    : SITE_PARAMETERS[parameter]
  const value = parameterValue(env, parameter)
  if (definition.type === 'level') return definition.valueLabels[value as Level]
  const text = (value as number).toLocaleString('ru-RU', { maximumFractionDigits: 1 })
  return definition.unit === '°' ? `${text}°` : `${text} ${definition.unit}`
}
