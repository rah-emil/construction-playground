/** The house and its conditions: the only inputs of the building model and the estimate. */
import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { DEFAULT_PARAMS } from '@/construction'
import type { HouseParams } from '@/domain/building'
import type { EnvironmentState, SiteConditions, SoilType } from '@/domain/environment'
import {
  DEFAULT_ENVIRONMENT,
  SCENARIOS,
  diffEnvironments,
  resolveEnvironment,
  type AdjustableEnvironmentState,
  type ClimateOverrides,
} from '@/environment'
import { cloneJson, isRecord, sameJson } from '@/services/json'
import { mergeFields, mergeRecords, mergeValue } from '@/services/merge'
import { getContext, getEstimate } from '@/services/model'

export interface Variant {
  params: HouseParams
  environment: AdjustableEnvironmentState
}
export interface SavedVariant extends Variant {
  id: string
  name: string
  createdAt: string
}

/** Takes only known keys of the right type: a partly damaged save must not break the generator. */
function pickKnown<T extends object>(defaults: T, saved: unknown): T {
  const result = cloneJson(defaults)
  if (!isRecord(saved)) return result
  for (const key of Object.keys(defaults) as (keyof T & string)[]) {
    const value = saved[key]
    if (typeof value !== typeof defaults[key] || (typeof value === 'number' && !Number.isFinite(value)))
      continue
    result[key] = value as T[typeof key]
  }
  return result
}

function readVariant(saved: unknown): Variant {
  const source = isRecord(saved) ? saved : {}
  const environment = isRecord(source.environment) ? source.environment : DEFAULT_ENVIRONMENT
  return {
    params: pickKnown(DEFAULT_PARAMS, source.params),
    // The environment module replaces unknown ids and impossible values itself.
    environment: cloneJson(resolveEnvironment(environment as unknown as EnvironmentState).state),
  }
}

const initialVariant = (): Variant => readVariant(undefined)
/** The second variant of the comparison starts different, otherwise there is nothing to compare. */
const initialVariantB = (): Variant => {
  const { params, environment } = initialVariant()
  return { params: { ...params, wallBlock: 'aac', wallInsulationThickness: 0.12 }, environment }
}

export interface ProjectData extends Variant {
  saved: SavedVariant[]
  compareA: Variant
  compareB: Variant
}

/** Whatever is missing or damaged gets its initial value. */
function readProject(data: unknown): ProjectData {
  const source = isRecord(data) ? data : {}
  return {
    ...readVariant(source),
    saved: (Array.isArray(source.saved) ? source.saved : []).filter(isRecord).map((item, index) => ({
      ...readVariant(item),
      id: typeof item.id === 'string' ? item.id : `variant-${index}`,
      name: typeof item.name === 'string' ? item.name : `Вариант ${index + 1}`,
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
    })),
    compareA: isRecord(source.compareA) ? readVariant(source.compareA) : initialVariant(),
    compareB: isRecord(source.compareB) ? readVariant(source.compareB) : initialVariantB(),
  }
}

const byId = (variants: SavedVariant[]) => Object.fromEntries(variants.map((item) => [item.id, item]))

/** The project of two tabs: the last change of each value wins, saved variants of both are kept. */
export function mergeProject(base: unknown, mine: unknown, theirs: unknown): ProjectData {
  const [a, b, c] = [readProject(base), readProject(mine), readProject(theirs)]
  return {
    params: mergeFields(a.params, b.params, c.params),
    environment: mergeValue(a.environment, b.environment, c.environment),
    saved: Object.values(mergeRecords(byId(a.saved), byId(b.saved), byId(c.saved))),
    compareA: mergeValue(a.compareA, b.compareA, c.compareA),
    compareB: mergeValue(a.compareB, b.compareB, c.compareB),
  }
}

export const useProjectStore = defineStore('project', () => {
  const params = ref<HouseParams>(initialVariant().params)
  const environment = ref<AdjustableEnvironmentState>(initialVariant().environment)
  const saved = ref<SavedVariant[]>([])
  const compareA = ref<Variant>(initialVariant())
  const compareB = ref<Variant>(initialVariantB())
  /** Conditions before the last series of changes, for "what changed -> what to reconsider". */
  const environmentBefore = shallowRef<EnvironmentState | null>(null)

  const context = computed(() => getContext(params.value, environment.value))
  const estimate = computed(() => getEstimate(context.value.model))
  const baseline = computed(() => getContext(DEFAULT_PARAMS, environment.value))
  const baselineEstimate = computed(() => getEstimate(baseline.value.model))
  const scenario = computed(() => SCENARIOS.find((item) => sameJson(item.environment, environment.value)))
  const environmentDiff = computed(() => {
    const before = environmentBefore.value
    if (!before || sameJson(before, environment.value)) return null
    return diffEnvironments(before, cloneJson(environment.value))
  })

  function changeEnvironment(next: AdjustableEnvironmentState) {
    environmentBefore.value ??= cloneJson(environment.value)
    environment.value = cloneJson(next)
  }
  function selectScenario(id: string) {
    const next = SCENARIOS.find((item) => item.id === id)
    if (!next) return
    // A new scenario starts a new comparison.
    environmentBefore.value = cloneJson(environment.value)
    environment.value = cloneJson(next.environment)
  }
  /** A new profile replaces hand-made changes of single climate parameters. */
  const setClimate = (climateId: string) =>
    changeEnvironment({ climateId, soilId: environment.value.soilId, site: environment.value.site })
  const setClimateValue = (patch: ClimateOverrides) =>
    changeEnvironment({
      ...environment.value,
      climateOverrides: { ...environment.value.climateOverrides, ...patch },
    })
  const setSoil = (soilId: SoilType) => changeEnvironment({ ...environment.value, soilId })
  const setSite = <K extends keyof SiteConditions>(key: K, value: SiteConditions[K]) =>
    changeEnvironment({ ...environment.value, site: { ...environment.value.site, [key]: value } })
  function acknowledgeChanges() {
    environmentBefore.value = null
  }

  function setParams(patch: Partial<HouseParams>) {
    params.value = { ...params.value, ...patch }
  }
  function resetParams() {
    params.value = cloneJson(DEFAULT_PARAMS)
  }

  function saveVariant(name: string): SavedVariant {
    const variant: SavedVariant = {
      id: `variant-${Date.now().toString(36)}-${saved.value.length}`,
      name: name.trim() || `Вариант ${saved.value.length + 1}`,
      createdAt: new Date().toISOString(),
      params: cloneJson(params.value),
      environment: cloneJson(environment.value),
    }
    saved.value.push(variant)
    return variant
  }
  function openVariant(id: string) {
    const variant = saved.value.find((item) => item.id === id)
    if (!variant) return
    params.value = cloneJson(variant.params)
    changeEnvironment(variant.environment)
  }
  function deleteVariant(id: string) {
    saved.value = saved.value.filter((item) => item.id !== id)
  }

  function reset() {
    restore({})
  }
  function serialize() {
    return {
      params: params.value,
      environment: environment.value,
      saved: saved.value,
      compareA: compareA.value,
      compareB: compareB.value,
    }
  }
  function restore(data: unknown) {
    const next = readProject(data)
    params.value = next.params
    environment.value = next.environment
    environmentBefore.value = null
    saved.value = next.saved
    compareA.value = next.compareA
    compareB.value = next.compareB
  }

  return {
    params,
    environment,
    saved,
    compareA,
    compareB,
    context,
    estimate,
    baseline,
    baselineEstimate,
    scenario,
    environmentDiff,
    selectScenario,
    setClimate,
    setClimateValue,
    setSoil,
    setSite,
    acknowledgeChanges,
    setParams,
    resetParams,
    saveVariant,
    openVariant,
    deleteVariant,
    reset,
    serialize,
    restore,
  }
})
