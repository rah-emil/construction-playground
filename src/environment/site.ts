import type { SiteConditions } from '@/domain/environment'
import type { ParameterDefinition } from './climates'

const LEVEL_VALUES = { none: 'нет', low: 'низкий', medium: 'средний', high: 'высокий' }

export const SITE_PARAMETERS: Record<keyof SiteConditions, ParameterDefinition> = {
  slope: {
    type: 'number',
    label: 'Уклон участка',
    description: 'Наклон поверхности к югу. На 30 м участка 10° — это перепад высот около 5,3 м.',
    min: 0,
    max: 35,
    step: 1,
    unit: '°',
  },
  groundwaterDepth: {
    type: 'number',
    label: 'Глубина грунтовых вод',
    description: 'Расстояние от поверхности земли до воды в обычное время года.',
    min: 0,
    max: 30,
    step: 0.1,
    unit: 'м',
  },
  groundwaterRise: {
    type: 'number',
    label: 'Сезонный подъём воды',
    description: 'Насколько вода поднимается в дождливый сезон.',
    min: 0,
    max: 3,
    step: 0.1,
    unit: 'м',
  },
  flood: {
    type: 'level',
    label: 'Риск подтопления',
    description: 'Может ли участок залить река, ручей, ливневый поток или море.',
    valueLabels: LEVEL_VALUES,
  },
  landslide: {
    type: 'level',
    label: 'Риск оползня',
    description: 'Есть ли признаки, что склон способен двигаться.',
    valueLabels: LEVEL_VALUES,
  },
  erosion: {
    type: 'level',
    label: 'Риск эрозии',
    description: 'Насколько легко вода и ветер уносят верхний грунт.',
    valueLabels: LEVEL_VALUES,
  },
  seismicity: {
    type: 'level',
    label: 'Сейсмичность',
    description: 'Насколько сильных землетрясений ждут в районе.',
    valueLabels: { none: 'нет', low: 'низкая', medium: 'средняя', high: 'высокая' },
  },
  liquefaction: {
    type: 'level',
    label: 'Возможность разжижения грунта',
    description:
      'Оценка из изысканий или карт: может ли рыхлый водонасыщенный песок потерять прочность при толчках.',
    valueLabels: LEVEL_VALUES,
  },
  neighbours: {
    type: 'level',
    label: 'Близость соседних зданий',
    description: 'Насколько близки и чувствительны соседние постройки.',
    valueLabels: { none: 'рядом нет', low: 'далеко', medium: 'недалеко', high: 'вплотную' },
  },
  machineAccess: {
    type: 'level',
    label: 'Доступ техники',
    description: 'Может ли заехать экскаватор, миксер, бетононасос.',
    valueLabels: { none: 'нет подъезда', low: 'затруднён', medium: 'ограничен', high: 'свободный' },
  },
  utilities: {
    type: 'level',
    label: 'Инженерные сети',
    description: 'Есть ли у границы участка вода, электричество, канализация, связь.',
    valueLabels: { none: 'нет', low: 'далеко', medium: 'часть у границы', high: 'все у границы' },
  },
}

export const DEFAULT_SITE: SiteConditions = {
  slope: 3,
  groundwaterDepth: 8,
  groundwaterRise: 1,
  flood: 'low',
  landslide: 'low',
  erosion: 'low',
  seismicity: 'high',
  liquefaction: 'none',
  neighbours: 'low',
  machineAccess: 'high',
  utilities: 'medium',
}

/** Shallowest expected depth of water below ground, m: the wet-season level is what matters. */
export function highestGroundwater(site: SiteConditions): number {
  return Math.max(0, site.groundwaterDepth - site.groundwaterRise)
}

/** Difference of ground levels over a horizontal distance (default: the 30 m plot), m. */
export function heightDifference(site: SiteConditions, distance = 30): number {
  return Math.tan((site.slope * Math.PI) / 180) * distance
}
