import type { EnvironmentRule } from '@/domain/environment'
import { CLIMATE_RULES } from './climate'
import { GROUND_RULES } from './ground'
import { SITE_RULES } from './site'

/**
 * All rules. `parameters` must list every parameter that `when` reads: diffEnvironments and the tests rely on it.
 */
export const RULES: EnvironmentRule[] = [...GROUND_RULES, ...SITE_RULES, ...CLIMATE_RULES]

/** Sources of the physical explanation of a rule (ids of geo-climate.json). Thresholds are teaching values. */
export const RULE_REFERENCES: Record<string, string[]> = {
  'soil-needs-investigation': ['fhwa-nhi-01-031', 'gsd-ground-suitability', 'nrc-cbd-81'],
  'weak-soil-settlement': ['nrc-cbd-148', 'nrc-cbd-12'],
  'clay-slow-settlement': ['nrc-cbd-148'],
  'expansive-clay-moisture': [
    'bgs-shrink-swell',
    'bgs-shrink-swell-property',
    'nrc-cbd-184',
    'argyriou-2024-swelling',
  ],
  'expansive-clay-season-contrast': ['bgs-shrink-swell', 'nrc-cbd-148'],
  'fill-history': ['nrc-cbd-12'],
  'organic-decay': ['nrc-cbd-12'],
  'mixed-differential': ['nrc-cbd-148', 'nrc-cbd-81'],
  'loose-pit-walls': ['hse-excavations'],
  'permeable-soil-water': ['psu-aquifers', 'nrc-cbd-12'],
  'impermeable-soil-rain': ['psu-aquifers', 'nrc-cbd-12'],
  'shallow-groundwater': ['fhwa-nhi-01-031', 'nrc-cbd-12'],
  'groundwater-season': ['fhwa-nhi-01-031', 'nrc-cbd-12'],
  'saline-groundwater': ['gsd-groundwater', 'chloride-bridge-2020'],
  'frost-heave': ['nrc-cbd-182', 'nrc-cbd-26', 'ndgs-frost-heave'],
  'seismic-design': ['cys-na-1998-3'],
  'liquefaction-assessed': ['usgs-liquefaction', 'usgs-landslides-2004'],
  'liquefaction-conditions': ['usgs-liquefaction', 'usgs-landslides-2004'],
  'slope-stability': ['usgs-landslides-2004'],
  'landslide-signs': ['usgs-landslides-2004', 'gsd-ground-suitability'],
  'flood-levels': ['eu-flood-cyprus-2019', 'nrc-cbd-12'],
  'erosion-slope': ['usgs-landslides-2004'],
  'neighbours-excavation': ['hse-excavations'],
  'winter-works': ['nrc-cbd-123', 'nrc-cbd-182'],
  'humid-air-mould': ['epa-mold-course-2'],
  'snow-load': ['nrc-cbd-37'],
  'wind-suction': ['nrc-cbd-28'],
  'wind-driven-rain': ['nrc-cbd-34'],
  'chloride-rebar': ['chloride-bridge-2020'],
  'salt-surfaces': ['nrc-cbd-30'],
  'freeze-thaw-materials': ['nrc-cbd-30'],
  'solar-potential': ['nasa-power-climatology'],
}
