import type { DataOrigin, EnvironmentScenario, EnvironmentState } from '@/domain/environment'
import { DEFAULT_CLIMATE_ID } from './climates'
import { DEFAULT_SITE } from './site'

const demo = (note: string, referenceIds?: string[]): DataOrigin => ({
  kind: 'demo',
  note,
  ...(referenceIds && { referenceIds }),
})

export const DEFAULT_ENVIRONMENT: EnvironmentState = {
  climateId: DEFAULT_CLIMATE_ID,
  soilId: 'loam',
  site: { ...DEFAULT_SITE },
}

export const DEFAULT_SCENARIO_ID = 'limassol-surroundings'

export const SCENARIOS: EnvironmentScenario[] = [
  {
    id: DEFAULT_SCENARIO_ID,
    name: { ru: 'Окрестности Лимассола', en: 'Limassol surroundings' },
    description:
      'Исходные условия учебного дома: почти ровный участок, плотный слоистый суглинок, вода глубоко. ' +
      'Удобная точка отсчёта — отсюда видно, что меняет каждый параметр.',
    environment: { ...DEFAULT_ENVIRONMENT, site: { ...DEFAULT_SITE } },
    origin: demo(
      'Помесячный климат — данные NASA POWER. Грунт и параметры участка придуманы: в окрестностях Лимассола ' +
        'встречаются очень разные грунты, включая набухающие глины.',
      ['nasa-power-climatology', 'gsd-sedimentary-sequence', 'argyriou-2024-swelling'],
    ),
  },
  {
    id: 'mediterranean-coastal',
    name: { ru: 'Средиземноморское побережье', en: 'Mediterranean Coastal' },
    description:
      'Песок у самого моря: солёный воздух, вода в нескольких метрах, сильное солнце и сейсмичность. ' +
      'Сочетание, где коррозия и поведение песка при землетрясении важнее мороза.',
    environment: {
      climateId: 'mediterranean-coast',
      soilId: 'sand',
      site: {
        slope: 1,
        groundwaterDepth: 2.5,
        groundwaterRise: 0.8,
        flood: 'medium',
        landslide: 'none',
        erosion: 'medium',
        seismicity: 'high',
        liquefaction: 'medium',
        neighbours: 'medium',
        machineAccess: 'high',
        utilities: 'high',
      },
    },
    origin: demo('Помесячный климат — данные NASA POWER, грунт и участок придуманы для обучения.', [
      'nasa-power-climatology',
    ]),
  },
  {
    id: 'cold-continental',
    name: { ru: 'Холодный континентальный', en: 'Cold Continental' },
    description:
      'Суглинок, вода недалеко от поверхности и глубокий мороз: все три условия морозного пучения сразу. ' +
      'Плюс снег на крыше и долгий отопительный сезон.',
    environment: {
      climateId: 'cold-continental',
      soilId: 'loam',
      site: {
        slope: 2,
        groundwaterDepth: 2,
        groundwaterRise: 1,
        flood: 'low',
        landslide: 'none',
        erosion: 'low',
        seismicity: 'low',
        liquefaction: 'none',
        neighbours: 'low',
        machineAccess: 'high',
        utilities: 'medium',
      },
    },
    origin: demo('Синтетический учебный участок, не описание конкретного города.'),
  },
  {
    id: 'hot-arid',
    name: { ru: 'Жаркий сухой', en: 'Hot Arid' },
    description:
      'Сухой гравийный участок под сильным солнцем. Воды в грунте почти нет, зато редкий ливень быстро ' +
      'превращается в поток, а свежий бетон теряет влагу за часы.',
    environment: {
      climateId: 'hot-arid',
      soilId: 'gravel',
      site: {
        slope: 2,
        groundwaterDepth: 20,
        groundwaterRise: 0.5,
        flood: 'medium',
        landslide: 'none',
        erosion: 'high',
        seismicity: 'low',
        liquefaction: 'none',
        neighbours: 'none',
        machineAccess: 'high',
        utilities: 'low',
      },
    },
    origin: demo('Синтетический учебный участок, не описание конкретной страны.'),
  },
  {
    id: 'wet-soft-soil',
    name: { ru: 'Влажный климат и слабый грунт', en: 'Wet & Soft Soil' },
    description:
      'Слабый водонасыщенный грунт, вода почти у поверхности, частые дожди и риск подтопления. ' +
      'Главный вопрос — насколько и как неравномерно основание будет сжиматься.',
    environment: {
      climateId: 'temperate-humid',
      soilId: 'soft-saturated',
      site: {
        slope: 0,
        groundwaterDepth: 0.8,
        groundwaterRise: 0.5,
        flood: 'high',
        landslide: 'none',
        erosion: 'low',
        seismicity: 'low',
        liquefaction: 'low',
        neighbours: 'medium',
        machineAccess: 'low',
        utilities: 'high',
      },
    },
    origin: demo('Синтетический учебный участок.'),
  },
  {
    id: 'rocky-hillside',
    name: { ru: 'Скальный склон', en: 'Rocky Hillside' },
    description:
      'Скала почти у поверхности и крутой склон. Опора прочная, но нужны террасы, подпорные стены, отвод воды сверху и ' +
      'проверка устойчивости склона.',
    environment: {
      climateId: 'mediterranean-mountain',
      soilId: 'rock',
      site: {
        slope: 22,
        groundwaterDepth: 15,
        groundwaterRise: 1,
        flood: 'none',
        landslide: 'medium',
        erosion: 'medium',
        seismicity: 'high',
        liquefaction: 'none',
        neighbours: 'none',
        machineAccess: 'low',
        utilities: 'low',
      },
    },
    origin: demo('Синтетический учебный участок.'),
  },
]
