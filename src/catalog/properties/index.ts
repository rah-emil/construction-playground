import type { Material, MaterialProperty } from '@/domain/catalog'
import type { MaterialId } from '../ids'
import type { PropertyGuideId } from './guides'
import { PROPERTY_MEANINGS } from './meanings'

export { PROPERTY_GUIDES, getPropertyGuide, type PropertyGuide, type PropertyGuideId } from './guides'

const LABELS: Record<PropertyGuideId, string[]> = {
  'reaction-to-fire': ['Реакция на огонь'],
  'thermal-conductivity': ['Теплопроводность λ', 'Разброс λ у трёх составов', 'Пример с тёплым блоком'],
  density: ['Плотность', 'Плотность смеси', 'Вес'],
  'surface-weight': ['Поверхностная плотность', 'Нагрузка слоя 50 мм'],
  'compressive-strength': [
    'Прочность на сжатие',
    'Класс прочности',
    'Марка',
    'Работа на растяжение',
    'Потеря прочности без ухода',
  ],
  'foam-compression': ['Сжатие при 10 % деформации', 'Сжатие'],
  'steel-strength': ['Предел текучести', 'Удлинение Agt', 'Отношение прочности к текучести Rm/Re'],
  adhesion: ['Сцепление', 'Площадь контакта клея'],
  'heat-transfer': ['Коэффициент теплопередачи Uw', 'Теплопередача Ud'],
  'solar-factor': ['Солнечный фактор g'],
  vapour: ['Сопротивление пару'],
  'water-absorption': ['Водопоглощение', 'Группа поглощения'],
  'slip-resistance': ['Скользкость'],
  'wear-class': ['Класс нагрузки'],
  'temperature-limits': [
    'Гибкость на холоде',
    'Теплостойкость',
    'Предел постоянной температуры среды',
    'Температура стоков',
    'Рабочая температура',
    'Допустимый нагрев жилы',
    'Прокладка',
  ],
  movement: ['Тепловое расширение', 'Движение от влаги'],
  'water-pressure': [
    'Рабочее давление',
    'Рабочие давление и температура',
    'Напор самотёком',
    'Зачем гидробак',
  ],
  'ring-stiffness': ['Кольцевая жёсткость'],
  size: [
    'Толщина',
    'Толщина слоя',
    'Слой',
    'Слои',
    'Число слоёв',
    'Зерно и слой',
    'Ширина',
    'Высота',
    'Высота края',
    'Глубина и высота',
    'Размер',
    'Обычные размеры',
    'Учебный формат',
    'Учебный размер',
    'Диаметр',
    'Диаметры',
    'Объём',
    'Шов',
    'Ширина шва',
    'Толщина шва',
    'Пример керамической перемычки',
  ],
  laying: [
    'Шаг',
    'Шаг укладки',
    'Шаг столбов',
    'Нахлёст',
    'Боковой и торцевой нахлёст',
    'Покрытие раствором',
    'Опирание',
    'Радиус изгиба',
    'Длина петли',
    'Длина линии',
    'Свес капельника',
  ],
  slope: ['Уклон', 'Уклон пола к трапу'],
  consumption: ['Расход', 'Выход', 'Количество', 'Оборачиваемость'],
  flow: ['Расход капельницы', 'Смыв', 'Скорость воздуха'],
  electrical: [
    'Напряжение',
    'Обычные сечения',
    'Номинал',
    'Двухполюсный',
    'Чувствительность УЗО для розеток',
  ],
  'ip-rating': ['Защита IP'],
  light: ['Цветовая температура', 'Световая отдача'],
  energy: [
    'Мощность',
    'Мощность для комнаты',
    'Сезонная эффективность SEER',
    'КПД',
    'Потеря мощности от нагрева',
    'Общая оценка для кремния',
    'Точка отсчёта',
    'Доля солнца в горячей воде',
  ],
  general: [
    'Стандарт группы',
    'Срок замены прибора',
    'Скорость Cat 6',
    'Где встречается',
    'Типичная система на Кипре',
    'Учебный комплект',
  ],
}

const guideByLabel = new Map(
  Object.entries(LABELS).flatMap(([id, labels]) => labels.map((label) => [label, id as PropertyGuideId])),
)

/** The same word means another thing here: air per hour, not material per square metre. */
const EXCEPTIONS: Partial<Record<MaterialId, Record<string, PropertyGuideId>>> = {
  'ventilation-fan': { Расход: 'flow' },
}

const number = (value: number, digits = 0) =>
  new Intl.NumberFormat('ru-RU', { maximumFractionDigits: digits }).format(value)

/** "в 2,4 раза", "в 30 раз" */
function times(ratio: number): string {
  const rounded = ratio < 10 ? Math.round(ratio * 10) / 10 : Math.round(ratio)
  const few = !Number.isInteger(rounded) || (/[234]$/.test(`${rounded}`) && !/1[234]$/.test(`${rounded}`))
  return `в ${number(rounded, 1)} ${few ? 'раза' : 'раз'}`
}

/** kg/m3 in words, compared with water (1000 kg/m3). */
export function weightText(density: number): string {
  const weight = density >= 1000 ? `${number(density / 1000, 2)} т` : `${number(density)} кг`
  const ratio = density / 1000
  const compared =
    ratio === 1
      ? 'как вода'
      : ratio > 1
        ? `${times(ratio)} тяжелее воды`
        : ratio > 0.8
          ? 'чуть легче воды'
          : `${times(1 / ratio)} легче воды`
  return `1 м³ весит около ${weight}, ${compared}.`
}

/** Steady heat flow through 1 m2 of a layer 0.1 m thick with 10 K between its faces: q = λ · ΔT / d. */
export const layerHeat = (lambda: number) => (lambda * 10) / 0.1

export const heatText = (lambda: number) =>
  `Через 1 м² слоя 10 см при разнице 10 °C проходит около ${number(layerHeat(lambda), lambda < 0.1 ? 1 : 0)} Вт.`

/** All properties of a material in the order of its card. */
export function propertiesOf(material: Material): MaterialProperty[] {
  const { density, thermalConductivity, strength, fireReaction, otherProperties = [] } = material
  return [density, thermalConductivity, strength, fireReaction, ...otherProperties].filter(
    (item) => item !== undefined,
  )
}

export interface PropertyExplanation {
  /** What this value means for this material. */
  meaning: string
  guideId: PropertyGuideId
}

export function explainProperty(
  materialId: string,
  property: MaterialProperty,
): PropertyExplanation | undefined {
  const id = materialId as MaterialId
  const text = PROPERTY_MEANINGS[id]?.[property.label]
  const guideId = EXCEPTIONS[id]?.[property.label] ?? guideByLabel.get(property.label)
  if (text === undefined || !guideId) return undefined
  const meaning = text
    .replace('{weight}', () => weightText(property.numeric!))
    .replace('{heat}', () => heatText(property.numeric!))
    .trim()
  return { meaning, guideId }
}
