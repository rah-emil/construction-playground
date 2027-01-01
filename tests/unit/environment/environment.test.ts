import { describe, expect, it } from 'vitest'
import { DEFAULT_PARAMS, generateBuilding } from '@/construction'
import type { HouseParams } from '@/domain/building'
import type {
  EnvironmentParameter,
  EnvironmentState,
  Level,
  SiteConditions,
  SoilType,
} from '@/domain/environment'
import { REFERENCES } from '@/education'
import {
  ADJUSTMENT_LIMITS,
  adjustmentsFor,
  type AdjustableEnvironmentState,
  type ClimateParameter,
  annualPrecipitation,
  CLIMATE_PARAMETERS,
  climateParameterOrigin,
  CLIMATES,
  DEFAULT_ENVIRONMENT,
  DEFAULT_SCENARIO_ID,
  diffEnvironments,
  ENVIRONMENT_PARAMETERS,
  evaluateRules,
  explainAdjustments,
  LEVELS_ORDER,
  resolveEnvironment,
  RULE_REFERENCES,
  RULES,
  SCENARIOS,
  SITE_PARAMETERS,
  SOILS,
} from '@/environment'

const STAGE_IDS = [
  '01-house-overview',
  '02-building-physics',
  '03-drawings',
  '04-land-selection',
  '05-survey-relief',
  '06-geology-geotechnics',
  '07-water-climate-hazards',
  '08-site-suitability',
  '09-architecture-layout',
  '10-structural-loads',
  '11-seismic-design',
  '12-systems-energy-design',
  '13-permits-budget',
  '14-site-setup',
  '15-setting-out-earthworks',
  '16-foundation-concepts',
  '17-foundation',
  '18-underground-services',
  '19-concrete-frame',
  '20-slabs-stairs-quality',
  '21-masonry-walls',
  '22-openings-junctions',
  '23-flat-roof',
  '24-windows-airtightness',
  '25-water-drainage',
  '26-electrical',
  '27-hvac-fire',
  '28-hot-water-solar',
  '29-wet-finishes',
  '30-tiles-floors-paint',
  '31-doors-sanitary-kitchen',
  '32-facade',
  '33-landscape',
  '34-handover',
  '35-operation',
]
const SOIL_IDS: SoilType[] = [
  'rock',
  'gravel',
  'sand',
  'clay',
  'loam',
  'soft-saturated',
  'fill',
  'organic',
  'expansive-clay',
  'mixed',
]
const references = [...REFERENCES.values()]
const referenceIds = new Set(REFERENCES.keys())

const withSite = (
  site: Partial<SiteConditions>,
  rest: Partial<AdjustableEnvironmentState> = {},
): AdjustableEnvironmentState => ({
  ...DEFAULT_ENVIRONMENT,
  ...rest,
  site: { ...DEFAULT_ENVIRONMENT.site, ...site },
})
const withClimate = (climateOverrides: AdjustableEnvironmentState['climateOverrides']) =>
  withSite({}, { climateOverrides })
const activeIds = (state: EnvironmentState) => evaluateRules(resolveEnvironment(state)).map((rule) => rule.id)

/** States that differ from the default in one parameter only, over its whole range. */
function variantsOf(parameter: EnvironmentParameter): AdjustableEnvironmentState[] {
  if (parameter === 'soil') return SOIL_IDS.map((soilId) => ({ ...DEFAULT_ENVIRONMENT, soilId }))
  const site = parameter in SITE_PARAMETERS
  const definition = { ...SITE_PARAMETERS, ...CLIMATE_PARAMETERS }[parameter]
  const values: (number | Level)[] =
    definition.type === 'level'
      ? [...LEVELS_ORDER]
      : Array.from({ length: 11 }, (_, i) => definition.min + ((definition.max - definition.min) * i) / 10)
  return values.map((value) =>
    site ? withSite({ [parameter]: value }) : withClimate({ [parameter]: value }),
  )
}

describe('data', () => {
  it('has the required climates, soils and scenarios', () => {
    expect(CLIMATES.length).toBeGreaterThanOrEqual(6)
    expect(SOILS.map((soil) => soil.id).sort()).toEqual([...SOIL_IDS].sort())
    expect(SCENARIOS.map((scenario) => scenario.id).sort()).toEqual(
      [
        DEFAULT_SCENARIO_ID,
        'mediterranean-coastal',
        'cold-continental',
        'hot-arid',
        'wet-soft-soil',
        'rocky-hillside',
      ].sort(),
    )
    expect(SCENARIOS.find((scenario) => scenario.id === DEFAULT_SCENARIO_ID)!.environment).toEqual(
      DEFAULT_ENVIRONMENT,
    )
  })

  it('has unique ids', () => {
    for (const list of [CLIMATES, SOILS, SCENARIOS, RULES, references]) {
      expect(new Set(list.map((item) => item.id)).size).toBe(list.length)
    }
  })

  it('has complete climate series and soil sections', () => {
    for (const climate of CLIMATES) {
      expect(climate.monthlyTemperature).toHaveLength(12)
      expect(climate.monthlyPrecipitation).toHaveLength(12)
      expect(Math.min(...climate.monthlyTemperature)).toBeGreaterThanOrEqual(climate.minTemperature)
      expect(Math.max(...climate.monthlyTemperature)).toBeLessThanOrEqual(climate.maxTemperature)
    }
    for (const soil of SOILS) {
      expect(soil.layers.length).toBeGreaterThanOrEqual(3)
      for (const layer of soil.layers) {
        expect(layer.thickness).toBeGreaterThan(0)
        expect(layer.color).toMatch(/^#[0-9a-f]{6}$/)
      }
      for (const list of [soil.keyProperties, soil.risks, soil.investigations, soil.usualOptions]) {
        expect(list.length).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('uses only valid references, and verified data always has one', () => {
    const origins = [...CLIMATES, ...SOILS, ...SCENARIOS].map((item) => item.origin)
    origins.push(
      ...CLIMATES.flatMap((climate) =>
        (Object.keys(CLIMATE_PARAMETERS) as ClimateParameter[]).map((key) =>
          climateParameterOrigin(climate, key),
        ),
      ),
    )
    for (const origin of origins) {
      if (origin.kind === 'verified') expect(origin.referenceIds?.length).toBeGreaterThan(0)
      for (const id of origin.referenceIds ?? []) expect(referenceIds.has(id), id).toBe(true)
    }
    const ruleIds = new Set(RULES.map((rule) => rule.id))
    for (const [ruleId, ids] of Object.entries(RULE_REFERENCES)) {
      expect(ruleIds.has(ruleId), ruleId).toBe(true)
      for (const id of ids) expect(referenceIds.has(id), id).toBe(true)
    }
  })

  it('has at least 15 complete references', () => {
    expect(references.length).toBeGreaterThanOrEqual(15)
    for (const reference of references) {
      expect(reference.url).toMatch(/^https:\/\//)
      expect(reference.checkedAt).toMatch(/^20\d\d-[01]\d-[0-3]\d$/)
      expect(reference.supports.length).toBeGreaterThan(0)
      expect(['full', 'abstract']).toContain(reference.access)
    }
  })
})

describe('rules', () => {
  it('are complete, use existing stages and cover at least 28 of them', () => {
    expect(RULES.length).toBeGreaterThanOrEqual(35)
    const covered = new Set<string>()
    for (const rule of RULES) {
      for (const text of [rule.title, rule.why]) expect(text.length).toBeGreaterThan(10)
      for (const list of [
        rule.parameters,
        rule.stageIds,
        rule.reconsider,
        rule.dataNeeded,
        rule.specialists,
      ]) {
        expect(list.length, rule.id).toBeGreaterThan(0)
      }
      expect(new Set(rule.stageIds).size).toBe(rule.stageIds.length)
      for (const stageId of rule.stageIds) {
        expect(STAGE_IDS, rule.id).toContain(stageId)
        covered.add(stageId)
      }
    }
    expect(covered.size).toBeGreaterThanOrEqual(28)
  })

  it('never approve a plot or declare a structure safe', () => {
    for (const rule of RULES) {
      const text = [rule.title, rule.why, ...rule.reconsider].join(' ')
      expect(text, rule.id).not.toMatch(
        /участок пригоден|можно строить|конструкция безопасна|достаточно прочн/i,
      )
    }
  })

  it.each([...ENVIRONMENT_PARAMETERS])(
    '%s has a rule and alone changes the consequences for some stage',
    (parameter) => {
      expect(RULES.some((rule) => rule.parameters.includes(parameter))).toBe(true)
      const outcomes = new Set(variantsOf(parameter).map((state) => activeIds(state).sort().join()))
      expect(outcomes.size).toBeGreaterThan(1)
    },
  )

  it('list every parameter their condition reads', () => {
    const bases = SCENARIOS.map((scenario) => scenario.environment)
    for (const base of bases) {
      for (const parameter of ENVIRONMENT_PARAMETERS) {
        for (const variant of variantsOf(parameter)) {
          const state: AdjustableEnvironmentState =
            parameter === 'soil'
              ? { ...base, soilId: variant.soilId }
              : variant.climateOverrides
                ? { ...base, climateOverrides: variant.climateOverrides }
                : {
                    ...base,
                    site: { ...base.site, [parameter]: variant.site[parameter as keyof SiteConditions] },
                  }
          const before = new Set(activeIds(base))
          const after = new Set(activeIds(state))
          for (const rule of RULES) {
            if (before.has(rule.id) !== after.has(rule.id))
              expect(rule.parameters, rule.id).toContain(parameter)
          }
        }
      }
    }
  })
})

describe('physical logic', () => {
  const freezing = { climateId: 'cold-continental', soilId: 'loam' as SoilType }

  it('frost heave needs frost, water and a susceptible soil together', () => {
    const dry = { climateOverrides: { precipitation: 100 } }
    expect(activeIds(withSite({ groundwaterDepth: 2 }, freezing))).toContain('frost-heave')
    expect(activeIds(withSite({ groundwaterDepth: 2 }, { ...freezing, soilId: 'gravel' }))).not.toContain(
      'frost-heave',
    )
    expect(activeIds(withSite({ groundwaterDepth: 20 }, { ...freezing, ...dry }))).not.toContain(
      'frost-heave',
    )
    expect(activeIds(withSite({ groundwaterDepth: 2 }))).not.toContain('frost-heave')
  })

  it('liquefaction needs loose sand, shallow water and shaking together', () => {
    const id = 'liquefaction-conditions'
    const sand = { soilId: 'sand' as SoilType }
    expect(activeIds(withSite({ groundwaterDepth: 2, seismicity: 'high' }, sand))).toContain(id)
    expect(activeIds(withSite({ groundwaterDepth: 20, seismicity: 'high' }, sand))).not.toContain(id)
    expect(activeIds(withSite({ groundwaterDepth: 2, seismicity: 'low' }, sand))).not.toContain(id)
    expect(
      activeIds(withSite({ groundwaterDepth: 2, seismicity: 'high' }, { soilId: 'rock' })),
    ).not.toContain(id)
  })

  it('salt starts the chloride rule', () => {
    expect(activeIds(withClimate({ salinity: 'high' }))).toContain('chloride-rebar')
    expect(activeIds(withClimate({ salinity: 'none' }))).not.toContain('chloride-rebar')
  })
})

describe('resolveEnvironment', () => {
  it('keeps climate and soil independent', () => {
    for (const climate of CLIMATES) {
      for (const soil of SOILS) {
        const env = resolveEnvironment({ ...DEFAULT_ENVIRONMENT, climateId: climate.id, soilId: soil.id })
        expect(env.climate).toEqual(climate)
        expect(env.soil).toEqual(soil)
        expect(env.site).toEqual(DEFAULT_ENVIRONMENT.site)
      }
    }
  })

  it('changes one climate parameter without touching the others or the catalogue', () => {
    const snapshot = JSON.stringify(CLIMATES)
    const env = resolveEnvironment(withClimate({ precipitation: 800, snow: 'high' }))
    const original = resolveEnvironment(DEFAULT_ENVIRONMENT).climate
    expect(annualPrecipitation(env.climate)).toBeCloseTo(800)
    expect(env.climate.snow).toBe('high')
    expect(env.climate.wind).toBe(original.wind)
    expect(env.climate.monthlyTemperature).toEqual(original.monthlyTemperature)
    expect(env.climate.origin.kind).toBe('demo')
    expect(JSON.stringify(CLIMATES)).toBe(snapshot)
  })

  it('is serialisable and stable after a round trip', () => {
    for (const { environment } of SCENARIOS) {
      const copy = JSON.parse(JSON.stringify(environment)) as EnvironmentState
      expect(copy).toEqual(environment)
      expect(resolveEnvironment(copy).state).toEqual(environment)
    }
    const adjusted = withClimate({ frostDepth: 1 })
    expect(resolveEnvironment(JSON.parse(JSON.stringify(adjusted))).state).toEqual(adjusted)
  })

  it('repairs damaged saved data', () => {
    const env = resolveEnvironment({
      climateId: 'gone',
      soilId: 'gone' as SoilType,
      site: { slope: 999, groundwaterDepth: Number.NaN, flood: 'huge' } as unknown as SiteConditions,
    })
    expect(env.climate.id).toBe('mediterranean-coast')
    expect(env.soil.id).toBe('loam')
    expect(env.site.slope).toBe(35)
    expect(env.site.groundwaterDepth).toBe(DEFAULT_ENVIRONMENT.site.groundwaterDepth)
    expect(env.site.flood).toBe(DEFAULT_ENVIRONMENT.site.flood)
  })
})

describe('diffEnvironments', () => {
  it('is empty for equal states', () => {
    expect(diffEnvironments(DEFAULT_ENVIRONMENT, DEFAULT_ENVIRONMENT)).toEqual({
      changed: [],
      rules: [],
      cleared: [],
    })
  })

  it('reports one changed parameter with Russian label and values', () => {
    const diff = diffEnvironments(DEFAULT_ENVIRONMENT, withSite({ groundwaterDepth: 1.5 }))
    expect(diff.changed).toEqual([
      { parameter: 'groundwaterDepth', label: 'Глубина грунтовых вод', from: '8 м', to: '1,5 м' },
    ])
    expect(diff.rules.map((rule) => rule.id)).toContain('shallow-groundwater')
    expect(diff.rules.every((rule) => rule.parameters.includes('groundwaterDepth'))).toBe(true)
  })

  it('shows new and cleared rules symmetrically', () => {
    for (const a of SCENARIOS) {
      for (const b of SCENARIOS) {
        const diff = diffEnvironments(a.environment, b.environment)
        const before = activeIds(a.environment)
        const after = activeIds(b.environment)
        const shown = diff.rules.map((rule) => rule.id)
        expect(shown).toEqual(expect.arrayContaining(after.filter((id) => !before.includes(id))))
        expect(diff.cleared.map((rule) => rule.id).sort()).toEqual(
          before.filter((id) => !after.includes(id)).sort(),
        )
      }
    }
  })

  it('names the soil in Russian', () => {
    const [change] = diffEnvironments(DEFAULT_ENVIRONMENT, { ...DEFAULT_ENVIRONMENT, soilId: 'rock' }).changed
    expect(change).toEqual({ parameter: 'soil', label: 'Грунт', from: 'Суглинок', to: 'Скальный грунт' })
  })
})

describe('adjustmentsFor', () => {
  const of = (state: EnvironmentState) => adjustmentsFor(resolveEnvironment(state))
  const isSorted = (values: number[]) => values.every((value, i) => i === 0 || value >= values[i - 1]!)
  const range = (from: number, to: number, steps = 20) =>
    Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps)

  it('deepens the footing monotonically with frost', () => {
    const values = range(0, 2.5).map((frostDepth) => of(withClimate({ frostDepth })).footingDepth)
    expect(isSorted(values)).toBe(true)
    expect(values.at(-1)).toBeGreaterThan(values[0]!)
  })

  it('adds insulation monotonically as winters get colder', () => {
    const results = range(20, -45).map((minTemperature) => of(withClimate({ minTemperature })))
    expect(isSorted(results.map((result) => result.wallInsulationMin))).toBe(true)
    expect(isSorted(results.map((result) => result.roofInsulationMin))).toBe(true)
  })

  it('never makes the bed thinner or removes drainage when water rises', () => {
    const results = range(15, 0).map((groundwaterDepth) => of(withSite({ groundwaterDepth })))
    expect(isSorted(results.map((result) => result.gravelBed))).toBe(true)
    expect(isSorted(results.map((result) => Number(result.drainage)))).toBe(true)
  })

  it('stays inside its limits and explains every effect once', () => {
    for (const climate of CLIMATES) {
      for (const soil of SOILS) {
        for (const { environment } of SCENARIOS) {
          const result = of({ ...environment, climateId: climate.id, soilId: soil.id })
          for (const key of [
            'footingDepth',
            'gravelBed',
            'wallInsulationMin',
            'roofInsulationMin',
          ] as const) {
            expect(result[key]).toBeGreaterThanOrEqual(ADJUSTMENT_LIMITS[key].min)
            expect(result[key]).toBeLessThanOrEqual(ADJUSTMENT_LIMITS[key].max)
          }
          const effects = result.notes.map((note) => note.effect)
          expect(new Set(effects).size).toBe(effects.length)
          for (const note of result.notes) expect(note.reason).toContain('Учебное допущение')
          expect(result.drainage).toBe(effects.some((effect) => effect.includes('дренаж')))
        }
      }
    }
  })
})

describe('explainAdjustments', () => {
  const cold = resolveEnvironment(withClimate({ frostDepth: 1.2, minTemperature: -25 }))
  const about = (params: Partial<HouseParams>) => explainAdjustments(cold, { ...DEFAULT_PARAMS, ...params })

  it('names a deeper footing only for foundations that have one', () => {
    const topics = (foundation: HouseParams['foundation']) =>
      about({ foundation }).changes.map((note) => note.topic)
    expect(topics('raft')).not.toContain('footing')
    expect(topics('pile')).not.toContain('footing')
    expect(topics('strip')).toContain('footing')
    expect(topics('pad')).toContain('footing')
  })

  it('agrees with the generator: deeper frost digs deeper under a strip, not under a raft', () => {
    const dug = (foundation: HouseParams['foundation'], frostDepth: number) =>
      generateBuilding({ ...DEFAULT_PARAMS, foundation }, resolveEnvironment(withClimate({ frostDepth })))
        .metrics.excavationVolume
    expect(dug('raft', 1.2)).toBeCloseTo(dug('raft', 0.6))
    expect(dug('strip', 1.2)).toBeGreaterThan(dug('strip', 0.6))
  })

  it('compares the insulation of this house with the recommendation', () => {
    // 0.04 + 0.0035 * 30 = 0.145 m, rounded to centimetres; a render facade has no insulation at all.
    const wall = (params: Partial<HouseParams>) => about(params).insulation[0]!
    expect(wall({ wallInsulationThickness: 0.08 }).enough).toBe(false)
    expect(wall({ wallInsulationThickness: 0.2 }).enough).toBe(true)
    expect(wall({ wallInsulationThickness: 0.2, facade: 'plain-render' })).toMatchObject({
      current: 0,
      enough: false,
    })
    expect(about({}).changes.some((note) => note.topic === 'insulation')).toBe(false)
  })
})
