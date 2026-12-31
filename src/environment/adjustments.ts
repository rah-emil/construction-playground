import type { HouseParams } from '@/domain/building'
import type { EnvironmentAdjustments, ResolvedEnvironment } from '@/domain/environment'
import { annualPrecipitation } from './climates'
import { atLeast } from './levels'
import { highestGroundwater } from './site'
import { isFrostSusceptible, weakTopThickness } from './soils'

/** Every result stays inside these limits, whatever the input. */
export const ADJUSTMENT_LIMITS = {
  footingDepth: { min: 0.5, max: 2 },
  gravelBed: { min: 0.1, max: 0.5 },
  wallInsulationMin: { min: 0.04, max: 0.2 },
  roofInsulationMin: { min: 0.06, max: 0.3 },
} as const

/** What a note is about. Insulation is only advice: the learner sets its thickness, the generator does not touch it. */
type AdjustmentTopic = 'footing' | 'gravel' | 'drainage' | 'insulation'
export type AdjustmentNote = EnvironmentAdjustments['notes'][number] & { topic: AdjustmentTopic }
export type ExplainedAdjustments = Omit<EnvironmentAdjustments, 'notes'> & { notes: AdjustmentNote[] }

const TEACHING = 'Учебное допущение, не расчёт.'

function bounded(value: number, limits: { min: number; max: number }): number {
  const rounded = Math.round(value * 100) / 100
  return Math.min(limits.max, Math.max(limits.min, rounded))
}

const cm = (metres: number) => `${Math.round(metres * 100)} см`
const m = (metres: number) => `${metres.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} м`

/**
 * Visible consequences for the teaching house. Simple monotonic formulas (docs/environment-model.md),
 * not a foundation or insulation design.
 */
export function adjustmentsFor(env: ResolvedEnvironment): ExplainedAdjustments {
  const { climate, soil, site } = env
  const notes: AdjustmentNote[] = []
  const water = highestGroundwater(site)
  const frost = climate.frostDepth
  const isRock = soil.id === 'rock'

  // Footing depth: the deepest of the independent demands.
  const base = isRock ? 0.5 : 0.6
  const forFrost = frost > 0 && !isRock ? frost + 0.1 : 0
  const weak = weakTopThickness(soil)
  const forWeakSoil = weak + 0.1
  const forSwelling = soil.id === 'expansive-clay' ? 1.2 : 0
  const wantedDepth = Math.max(base, forFrost, forWeakSoil, forSwelling)
  const footingDepth = bounded(wantedDepth, ADJUSTMENT_LIMITS.footingDepth)

  // Deep frost can reach the limit of the model: then the base is not below the frost, and the note must say so.
  const frostReachesFooting = frost >= bounded(forFrost, ADJUSTMENT_LIMITS.footingDepth)
  if (forFrost > base) {
    notes.push({
      topic: 'footing',
      parameter: 'frostDepth',
      effect: frostReachesFooting
        ? `Подошва опущена до учебного предела ${m(footingDepth)}, но мороз достаёт до неё`
        : `Подошва фундамента не выше ${m(bounded(forFrost, ADJUSTMENT_LIMITS.footingDepth))} от поверхности`,
      reason:
        `Грунт промерзает на ${m(frost)}. ` +
        (isFrostSusceptible(soil)
          ? 'Этот грунт при замерзании может притягивать воду и подниматься. '
          : 'Чистый песок и гравий обычно не пучинистые, но примесь пыли это меняет. ') +
        (frostReachesFooting
          ? `Модель не опускает подошву глубже ${m(ADJUSTMENT_LIMITS.footingDepth.max)}, поэтому ниже мороза она не уходит. Защиту от пучения здесь проверяют отдельным расчётом. `
          : 'Поэтому подошву показываем ниже мороза. ') +
        TEACHING,
    })
  }
  if (forWeakSoil > base) {
    notes.push({
      topic: 'footing',
      parameter: 'soil',
      effect:
        forWeakSoil > ADJUSTMENT_LIMITS.footingDepth.max
          ? `Подошва опущена до учебного предела ${m(footingDepth)}, но слабый слой продолжается глубже`
          : `Подошва не выше ${m(bounded(forWeakSoil, ADJUSTMENT_LIMITS.footingDepth))}: ниже слабых верхних слоёв`,
      reason:
        `Сверху ${m(weak)} слабого грунта, он сильно сжимается. ` +
        (forWeakSoil > ADJUSTMENT_LIMITS.footingDepth.max
          ? 'Слой толще, чем позволяет учебный предел: просто углубиться недостаточно, нужны другие варианты основания. '
          : 'Модель опускает подошву до более плотного слоя. ') +
        TEACHING,
    })
  }
  if (forSwelling > 0) {
    notes.push({
      topic: 'footing',
      parameter: 'soil',
      effect: `Подошва не выше ${m(forSwelling)} от поверхности`,
      reason:
        'Верх набухающей глины то сохнет, то намокает и двигается сильнее всего. Настоящую глубину этой зоны ' +
        'показывают только изыскания. В этом профиле подвижная зона глубже показанной подошвы, поэтому одного ' +
        `такого углубления недостаточно: нужны сваи, особая плита или замена грунта по расчёту. ${TEACHING}`,
    })
  }

  // Granular bed.
  let bed = isRock ? 0.1 : 0.15
  if (soil.permeability === 'low' && !isRock) bed += 0.05
  if (weak >= 1) {
    bed += 0.2
    notes.push({
      topic: 'gravel',
      parameter: 'soil',
      effect: 'Щебёночная подготовка толще на 20 см',
      reason: `Подушка распределяет нагрузку и даёт ровное дно на мягком грунте, но не отменяет его осадку. ${TEACHING}`,
    })
  }
  if (water < 1) {
    bed += 0.1
    notes.push({
      topic: 'gravel',
      parameter:
        site.groundwaterRise > 0 && site.groundwaterDepth >= 1 ? 'groundwaterRise' : 'groundwaterDepth',
      effect: 'Щебёночная подготовка толще на 10 см из-за воды',
      reason:
        `${water > 0 ? `Вода поднимается до ${m(water)} от поверхности` : 'Вода поднимается до самой поверхности'}. ` +
        'Чистый крупный щебень прерывает капиллярный подъём, только пока часть слоя остаётся выше воды. Если вода ' +
        'затопит весь слой, одного щебня мало: нужны отвод воды и гидроизоляция, рассчитанная на её давление. ' +
        TEACHING,
    })
  }
  if (frost >= 0.5 && isFrostSusceptible(soil)) {
    bed += 0.1
    notes.push({
      topic: 'gravel',
      parameter: 'frostDepth',
      effect: 'Щебёночная подготовка толще на 10 см из-за мороза',
      reason: `Чистый щебень вместо пучинистого грунта почти не поднимается при морозе. ${TEACHING}`,
    })
  }

  // Drainage: any single cause is enough.
  const rain = annualPrecipitation(climate)
  const drainageCauses: {
    active: boolean
    parameter: (typeof notes)[number]['parameter']
    cause: string
    reason: string
  }[] = [
    {
      active: water < 1.5,
      parameter: 'groundwaterDepth',
      cause: 'вода близко',
      reason: `В дождливый сезон вода стоит всего в ${m(water)} от поверхности.`,
    },
    {
      active: atLeast(site.flood, 'medium'),
      parameter: 'flood',
      cause: 'риск подтопления',
      reason: 'Участок может подтапливать: дренаж убирает остаточную воду, но от паводка не защищает.',
    },
    {
      active: site.slope >= 8,
      parameter: 'slope',
      cause: 'вода со склона',
      reason: 'Вода стекает по склону прямо к верхней стене дома.',
    },
    {
      active: soil.id === 'expansive-clay',
      parameter: 'soil',
      cause: 'набухающий грунт',
      reason: 'Набухающей глине вредна переменная влажность, воду нужно собирать и отводить подальше.',
    },
    {
      active: soil.permeability === 'low' && !isRock && rain >= 600,
      parameter: 'precipitation',
      cause: 'дождь и плотный грунт',
      reason: `За год выпадает ${Math.round(rain)} мм, а плотный грунт впитывает медленно.`,
    },
  ]
  const drainage = drainageCauses.some((cause) => cause.active)
  for (const cause of drainageCauses) {
    if (cause.active) {
      notes.push({
        topic: 'drainage',
        parameter: cause.parameter,
        effect: `Показан дренаж вокруг дома: ${cause.cause}`,
        reason: `${cause.reason} ${TEACHING}`,
      })
    }
  }

  // Insulation: colder winter and stronger summer heat both ask for more.
  const cold = Math.max(0, 5 - climate.minTemperature)
  const heat = climate.overheatingRisk === 'high' ? 0.02 : climate.overheatingRisk === 'medium' ? 0.01 : 0
  const sun = climate.solarRadiation >= 1800 ? 0.01 : 0
  const wallInsulationMin = bounded(0.04 + 0.0035 * cold + heat, ADJUSTMENT_LIMITS.wallInsulationMin)
  const roofInsulationMin = bounded(0.06 + 0.005 * cold + heat + sun, ADJUSTMENT_LIMITS.roofInsulationMin)
  if (cold > 0) {
    notes.push({
      topic: 'insulation',
      parameter: 'minTemperature',
      effect: `Учебный ориентир для утеплителя: стены от ${cm(wallInsulationMin)}, крыша от ${cm(roofInsulationMin)}`,
      reason: `Чем больше разница между домом и улицей (до ${climate.minTemperature} °C), тем быстрее уходит тепло. ${TEACHING}`,
    })
  }
  if (heat > 0) {
    notes.push({
      topic: 'insulation',
      parameter: 'overheatingRisk',
      effect: `В том числе ${cm(heat)} утеплителя из-за летней жары`,
      reason: `Утеплитель замедляет нагрев дома снаружи, но не заменяет тень и проветривание. ${TEACHING}`,
    })
  }
  if (sun > 0) {
    notes.push({
      topic: 'insulation',
      parameter: 'solarRadiation',
      effect: 'В том числе 1 см утеплителя крыши из-за солнца',
      reason: `Плоская крыша получает больше всего летнего солнца. ${TEACHING}`,
    })
  }

  return {
    footingDepth,
    gravelBed: bounded(bed, ADJUSTMENT_LIMITS.gravelBed),
    drainage,
    wallInsulationMin,
    roofInsulationMin,
    notes,
  }
}

export interface InsulationAdvice {
  part: 'wall' | 'roof'
  /** Thickness in the house now, m. A facade of render alone has none. */
  current: number
  recommended: number
  enough: boolean
}

/** The notes split by what they really do to this house: changes of the model and advice the learner may follow. */
export function explainAdjustments(env: ResolvedEnvironment, params: HouseParams) {
  const { notes, wallInsulationMin, roofInsulationMin } = adjustmentsFor(env)
  // Rafts and piles have a fixed depth in the model.
  const hasFootings = params.foundation === 'strip' || params.foundation === 'pad'
  const advice = (
    part: InsulationAdvice['part'],
    current: number,
    recommended: number,
  ): InsulationAdvice => ({
    part,
    current,
    recommended,
    enough: current >= recommended - 1e-6,
  })
  return {
    changes: notes.filter((note) => note.topic !== 'insulation' && (note.topic !== 'footing' || hasFootings)),
    insulation: [
      advice('wall', params.facade === 'etics' ? params.wallInsulationThickness : 0, wallInsulationMin),
      advice('roof', params.roofInsulationThickness, roofInsulationMin),
    ],
    insulationReasons: notes.filter((note) => note.topic === 'insulation'),
  }
}
