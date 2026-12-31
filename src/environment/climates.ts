import type { ClimateProfile, DataOrigin, EnvironmentParameter, Level } from '@/domain/environment'

/**
 * Monthly temperature, precipitation, yearly humidity and irradiation of the profiles marked `series: 'power'`
 * are NASA POWER climatology (2001-2025) for one grid cell, rounded. Coordinates: docs/environment-model.md.
 * Everything else (extremes, frost depth, levels, freeze-thaw cycles) is a teaching value.
 */
const POWER = 'nasa-power-climatology'

export const DEFAULT_CLIMATE_ID = 'mediterranean-coast'

export const CLIMATES: ClimateProfile[] = [
  {
    id: 'mediterranean-coast',
    name: { ru: 'Средиземноморское побережье', en: 'Mediterranean coast' },
    description:
      'Окрестности Лимассола: жаркое сухое лето, мягкая дождливая зима, мороза в грунте практически нет. ' +
      'Главные темы — солнце и перегрев, зимние ливни, влажный солёный воздух.',
    minTemperature: 3,
    maxTemperature: 40,
    monthlyTemperature: [13.9, 14.0, 15.4, 17.6, 21.2, 25.0, 27.6, 28.1, 26.4, 23.6, 19.7, 16.0],
    monthlyPrecipitation: [93, 61, 34, 17, 11, 3, 1, 1, 5, 19, 41, 90],
    relativeHumidity: 69,
    snow: 'none',
    wind: 'medium',
    solarRadiation: 1914,
    frostDepth: 0,
    seaProximity: 'high',
    salinity: 'high',
    overheatingRisk: 'high',
    freezeThawCycles: 0,
    origin: {
      kind: 'verified',
      note:
        'Проверены: помесячные температура и осадки, средняя влажность, годовая солнечная радиация (NASA POWER, ' +
        'ячейка сетки 34,71° с. ш., 33,02° в. д., 2001–2025, модельно-спутниковые данные, не метеостанция). ' +
        'Учебные: крайние температуры, глубина промерзания, число циклов и все уровни «низкий — высокий».',
      referenceIds: [POWER, 'nasa-power-methodology'],
    },
  },
  {
    id: 'mediterranean-mountain',
    name: { ru: 'Средиземноморские горы', en: 'Mediterranean mountains' },
    description:
      'Синтетический горный климат: лето мягче, чем у моря, зимой бывает снег, а температура часто переходит ' +
      'через ноль. Дождей заметно больше, чем на берегу.',
    minTemperature: -12,
    maxTemperature: 34,
    monthlyTemperature: [3, 3.5, 6, 10, 15, 19.5, 22, 22, 18.5, 14, 8.5, 4.5],
    monthlyPrecipitation: [190, 150, 100, 55, 40, 20, 10, 10, 15, 45, 95, 180],
    relativeHumidity: 60,
    snow: 'medium',
    wind: 'medium',
    solarRadiation: 1800,
    frostDepth: 0.4,
    seaProximity: 'none',
    salinity: 'none',
    overheatingRisk: 'medium',
    freezeThawCycles: 40,
    origin: {
      kind: 'demo',
      note: 'Все числа придуманы для обучения: сетка NASA POWER слишком крупная и не описывает горный рельеф.',
    },
  },
  {
    id: 'cold-continental',
    name: { ru: 'Холодный континентальный', en: 'Cold continental' },
    description:
      'Долгая морозная зима, снег и глубокое промерзание грунта, тёплое лето. Главные темы — отопление, ' +
      'морозное пучение, снеговая нагрузка и конденсат внутри конструкций.',
    minTemperature: -35,
    maxTemperature: 35,
    monthlyTemperature: [-13.9, -12.7, -5.6, 3.2, 12.7, 16.5, 19.4, 17.5, 11.5, 3.5, -4.4, -11.8],
    monthlyPrecipitation: [45, 37, 46, 44, 53, 69, 72, 61, 54, 63, 50, 51],
    relativeHumidity: 87,
    snow: 'high',
    wind: 'medium',
    solarRadiation: 1121,
    frostDepth: 1.6,
    seaProximity: 'none',
    salinity: 'none',
    overheatingRisk: 'low',
    freezeThawCycles: 60,
    origin: {
      kind: 'demo',
      note:
        'Учебный тип климата. Помесячный ряд, влажность и радиация взяты из NASA POWER для точки 55,8° с. ш., ' +
        '49,1° в. д.; глубина промерзания, крайние температуры и уровни — учебные, не нормативные.',
      referenceIds: [POWER, 'nasa-power-methodology'],
    },
  },
  {
    id: 'hot-arid',
    name: { ru: 'Жаркий сухой', en: 'Hot arid' },
    description:
      'Пустынный климат: сильное солнце, сухой воздух, редкие, но резкие ливни, большие перепады температуры ' +
      'поверхностей. Главные темы — тень, охлаждение, быстрое высыхание бетона.',
    minTemperature: 0,
    maxTemperature: 48,
    monthlyTemperature: [13.8, 16.6, 21.2, 26.5, 32.0, 34.5, 36.0, 35.7, 32.4, 27.1, 20.4, 15.1],
    monthlyPrecipitation: [6, 4, 2, 5, 1, 0, 0, 0, 0, 0, 7, 6],
    relativeHumidity: 24,
    snow: 'none',
    wind: 'medium',
    solarRadiation: 2267,
    frostDepth: 0,
    seaProximity: 'none',
    salinity: 'low',
    overheatingRisk: 'high',
    freezeThawCycles: 0,
    origin: {
      kind: 'demo',
      note:
        'Учебный тип климата. Помесячный ряд, влажность и радиация взяты из NASA POWER для точки 24,7° с. ш., ' +
        '46,7° в. д.; остальные значения — учебные.',
      referenceIds: [POWER, 'nasa-power-methodology'],
    },
  },
  {
    id: 'temperate-humid',
    name: { ru: 'Умеренный влажный', en: 'Temperate humid' },
    description:
      'Прохладное лето, сырая неморозная зима, дожди равномерно весь год. Конструкции подолгу остаются мокрыми и ' +
      'медленно сохнут, грунтовые воды часто высоки.',
    minTemperature: -12,
    maxTemperature: 34,
    monthlyTemperature: [3.5, 3.5, 5.6, 9.2, 12.7, 15.8, 17.9, 18.0, 15.3, 11.6, 7.7, 4.6],
    monthlyPrecipitation: [75, 64, 53, 40, 57, 63, 81, 90, 70, 78, 76, 81],
    relativeHumidity: 85,
    snow: 'low',
    wind: 'high',
    solarRadiation: 1085,
    frostDepth: 0.6,
    seaProximity: 'medium',
    salinity: 'low',
    overheatingRisk: 'low',
    freezeThawCycles: 30,
    origin: {
      kind: 'demo',
      note:
        'Учебный тип климата. Помесячный ряд, влажность и радиация взяты из NASA POWER для точки 52,4° с. ш., ' +
        '4,9° в. д.; остальные значения — учебные.',
      referenceIds: [POWER, 'nasa-power-methodology'],
    },
  },
  {
    id: 'tropical-humid',
    name: { ru: 'Тропический влажный', en: 'Tropical humid' },
    description:
      'Круглый год тепло, влажно и дождливо, сезонов почти нет. Главные темы — ливни, плесень, осушение воздуха и ' +
      'поток влаги снаружи внутрь охлаждаемого дома.',
    minTemperature: 21,
    maxTemperature: 35,
    monthlyTemperature: [25.9, 26.2, 27.0, 27.8, 28.1, 27.6, 27.1, 27.1, 27.1, 27.3, 26.9, 26.3],
    monthlyPrecipitation: [235, 102, 168, 193, 199, 164, 174, 173, 167, 210, 283, 300],
    relativeHumidity: 85,
    snow: 'none',
    wind: 'low',
    solarRadiation: 1677,
    frostDepth: 0,
    seaProximity: 'medium',
    salinity: 'medium',
    overheatingRisk: 'high',
    freezeThawCycles: 0,
    origin: {
      kind: 'demo',
      note:
        'Учебный тип климата. Помесячный ряд, влажность и радиация взяты из NASA POWER для точки 1,35° с. ш., ' +
        '103,8° в. д.; остальные значения — учебные.',
      referenceIds: [POWER, 'nasa-power-methodology'],
    },
  },
  {
    id: 'cold-maritime',
    name: { ru: 'Холодный морской', en: 'Cold maritime' },
    description:
      'Очень дождливое ветреное побережье: температура зимой держится около нуля, поэтому мокрые поверхности ' +
      'многократно замерзают и оттаивают, а воздух несёт морскую соль.',
    minTemperature: -15,
    maxTemperature: 28,
    monthlyTemperature: [1.7, 1.2, 2.4, 5.6, 8.8, 12.0, 14.4, 14.5, 12.0, 8.4, 5.1, 2.9],
    monthlyPrecipitation: [256, 190, 181, 132, 116, 125, 144, 179, 233, 246, 257, 274],
    relativeHumidity: 85,
    snow: 'medium',
    wind: 'high',
    solarRadiation: 865,
    frostDepth: 0.5,
    seaProximity: 'high',
    salinity: 'high',
    overheatingRisk: 'none',
    freezeThawCycles: 70,
    origin: {
      kind: 'demo',
      note:
        'Учебный тип климата. Помесячный ряд, влажность и радиация взяты из NASA POWER для точки 60,4° с. ш., ' +
        '5,3° в. д.; остальные значения — учебные.',
      referenceIds: [POWER, 'nasa-power-methodology'],
    },
  },
]

/** Climate parameters a user may change one by one. */
export type ClimateParameter = Extract<
  EnvironmentParameter,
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
>

export type ParameterDefinition = { label: string; description: string } & (
  | { type: 'number'; min: number; max: number; step: number; unit: string }
  | { type: 'level'; valueLabels: Record<Level, string> }
)

const levels = (none: string, low: string, medium: string, high: string): Record<Level, string> => ({
  none,
  low,
  medium,
  high,
})

export const CLIMATE_PARAMETERS: Record<ClimateParameter, ParameterDefinition> = {
  minTemperature: {
    type: 'number',
    label: 'Минимальная температура',
    description: 'Насколько холодно бывает зимой: от этого зависят потери тепла и работы на морозе.',
    min: -45,
    max: 25,
    step: 1,
    unit: '°C',
  },
  maxTemperature: {
    type: 'number',
    label: 'Максимальная температура',
    description: 'Насколько жарко бывает летом: охлаждение, уход за бетоном, расширение материалов.',
    min: 20,
    max: 55,
    step: 1,
    unit: '°C',
  },
  precipitation: {
    type: 'number',
    label: 'Осадки за год',
    description: 'Сумма дождя и снега. Месячные значения меняются пропорционально.',
    min: 0,
    max: 3000,
    step: 10,
    unit: 'мм',
  },
  humidity: {
    type: 'number',
    label: 'Средняя влажность воздуха',
    description: 'Относительная влажность за год: скорость высыхания, плесень, конденсат.',
    min: 10,
    max: 95,
    step: 1,
    unit: '%',
  },
  snow: {
    type: 'level',
    label: 'Снег',
    description: 'Как часто и как долго на крыше лежит снег.',
    valueLabels: levels('нет', 'мало', 'умеренно', 'много'),
  },
  wind: {
    type: 'level',
    label: 'Ветер',
    description: 'Сила и частота сильного ветра на открытом участке.',
    valueLabels: levels('слабый', 'лёгкий', 'умеренный', 'сильный'),
  },
  solarRadiation: {
    type: 'number',
    label: 'Солнечная радиация за год',
    description: 'Энергия солнца на горизонтальную поверхность: перегрев и выработка солнечных систем.',
    min: 600,
    max: 2500,
    step: 10,
    unit: 'кВт·ч/м²',
  },
  frostDepth: {
    type: 'number',
    label: 'Глубина промерзания грунта',
    description: 'До какой глубины зимой замерзает грунт. Учебное, не нормативное значение.',
    min: 0,
    max: 2.5,
    step: 0.1,
    unit: 'м',
  },
  seaProximity: {
    type: 'level',
    label: 'Близость моря',
    description: 'Насколько близко берег: брызги, солёный туман, морской ветер.',
    valueLabels: levels('далеко', 'десятки километров', 'несколько километров', 'у берега'),
  },
  salinity: {
    type: 'level',
    label: 'Солёность среды',
    description: 'Сколько солей (хлоридов) попадает на конструкции из воздуха, воды и грунта.',
    valueLabels: levels('нет', 'низкая', 'средняя', 'высокая'),
  },
  overheatingRisk: {
    type: 'level',
    label: 'Риск перегрева дома',
    description: 'Насколько вероятно, что летом в доме без защиты от солнца станет слишком жарко.',
    valueLabels: levels('нет', 'низкий', 'средний', 'высокий'),
  },
  freezeThawCycles: {
    type: 'number',
    label: 'Циклы замораживания и оттаивания',
    description: 'Сколько раз за год мокрая поверхность замерзает и оттаивает (порядок величины).',
    min: 0,
    max: 150,
    step: 5,
    unit: 'в год',
  },
}

export function annualPrecipitation(climate: ClimateProfile): number {
  return climate.monthlyPrecipitation.reduce((sum, value) => sum + value, 0)
}

/** Parameters whose number comes from the NASA POWER series, when the profile has one. */
const SERIES_PARAMETERS: ReadonlySet<ClimateParameter> = new Set([
  'precipitation',
  'humidity',
  'solarRadiation',
])

/** Origin of one climate number: more exact than the origin of the whole profile. */
export function climateParameterOrigin(climate: ClimateProfile, parameter: ClimateParameter): DataOrigin {
  if (SERIES_PARAMETERS.has(parameter) && climate.origin.referenceIds?.includes(POWER)) {
    return {
      kind: 'verified',
      note: 'Климатология NASA POWER 2001–2025 для ячейки сетки, округлено. Не данные метеостанции.',
      referenceIds: [POWER],
    }
  }
  return { kind: 'demo', note: 'Учебное значение, выбрано для наглядности.' }
}
