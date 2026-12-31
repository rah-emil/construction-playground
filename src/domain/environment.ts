import type { LocalizedName } from './common'
import type { StageId } from './education'

/** Whether a number is taken from a checked regional source or is made up for teaching. */
export interface DataOrigin {
  kind: 'verified' | 'demo'
  note: string
  referenceIds?: string[]
}

export type Level = 'none' | 'low' | 'medium' | 'high'

export interface ClimateProfile {
  id: string
  name: LocalizedName
  description: string
  /** Absolute design-like extremes used in lessons, °C. */
  minTemperature: number
  maxTemperature: number
  /** 12 mean monthly temperatures, °C. */
  monthlyTemperature: number[]
  /** 12 monthly precipitation sums, mm. */
  monthlyPrecipitation: number[]
  relativeHumidity: number // %, yearly mean
  snow: Level
  wind: Level
  /** Yearly global horizontal irradiation, kWh/m2. */
  solarRadiation: number
  /** Teaching value of frost depth, m. */
  frostDepth: number
  seaProximity: Level
  salinity: Level
  overheatingRisk: Level
  /** Freeze-thaw cycles per year, order of magnitude. */
  freezeThawCycles: number
  origin: DataOrigin
}

export type SoilType =
  | 'rock'
  | 'gravel'
  | 'sand'
  | 'clay'
  | 'loam'
  | 'soft-saturated'
  | 'fill'
  | 'organic'
  | 'expansive-clay'
  | 'mixed'

export interface SoilLayer {
  soil: SoilType
  name: LocalizedName
  /** Thickness, m. The last layer continues down. */
  thickness: number
  color: string
}

export interface SoilProfile {
  id: SoilType
  name: LocalizedName
  what: string
  appearance: string
  formation: string
  keyProperties: string[]
  waterInteraction: string
  risks: string[]
  investigations: string[]
  usualOptions: string[]
  whyNotFinal: string
  layers: SoilLayer[]
  bearing: Level
  settlement: Level
  heave: Level
  permeability: Level
  origin: DataOrigin
}

export interface SiteConditions {
  /** Slope of the ground down to the south, degrees. */
  slope: number
  /** Depth of groundwater below ground level, m. */
  groundwaterDepth: number
  /** Seasonal rise of the water table, m. */
  groundwaterRise: number
  flood: Level
  landslide: Level
  erosion: Level
  seismicity: Level
  liquefaction: Level
  neighbours: Level // how close and sensitive existing buildings are
  machineAccess: Level // high = easy access
  utilities: Level // high = all networks at the border
}

/** Climate, soil and site are chosen independently. Plain JSON, saved as is. */
export interface EnvironmentState {
  climateId: string
  soilId: SoilType
  site: SiteConditions
}

export interface EnvironmentScenario {
  id: string
  name: LocalizedName
  description: string
  environment: EnvironmentState
  origin: DataOrigin
}

export type EnvironmentParameter =
  | keyof SiteConditions
  | 'soil'
  | 'frostDepth'
  | 'minTemperature'
  | 'maxTemperature'
  | 'precipitation'
  | 'humidity'
  | 'snow'
  | 'wind'
  | 'solarRadiation'
  | 'seaProximity'
  | 'salinity'
  | 'overheatingRisk'
  | 'freezeThawCycles'

/** Transparent cause -> effect rule. It asks questions, it never designs or approves anything. */
export interface EnvironmentRule {
  id: string
  title: string
  parameters: EnvironmentParameter[]
  when: (env: ResolvedEnvironment) => boolean
  stageIds: StageId[]
  /** Why the parameter matters. */
  why: string
  reconsider: string[]
  dataNeeded: string[]
  specialists: string[]
  severity: 'info' | 'attention' | 'critical'
}

/** Ids replaced with profiles; what rules, lessons and the generator receive. */
export interface ResolvedEnvironment {
  state: EnvironmentState
  climate: ClimateProfile
  soil: SoilProfile
  site: SiteConditions
}

/** Changes of the teaching model caused by the environment, each with its reason. */
export interface EnvironmentAdjustments {
  /** Depth of the underside of strip and pad footings below ground, m. */
  footingDepth: number
  /** Thickness of the granular bed, m. */
  gravelBed: number
  drainage: boolean
  /** Minimum teaching thickness of insulation, m. */
  wallInsulationMin: number
  roofInsulationMin: number
  notes: { parameter: EnvironmentParameter; effect: string; reason: string }[]
}
