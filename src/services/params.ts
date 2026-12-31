/** Russian names of the house options and the numbers people compare. */
import { thermalResistance } from '@/construction'
import type { HouseParams } from '@/domain/building'
import type { SceneContext } from '@/domain/education'
import { getMaterial } from '@/catalog'
import { getEstimate } from './model'

type ChoiceKey = 'foundation' | 'wallBlock' | 'wallInsulation' | 'roofCover' | 'facade' | 'floorFinish'

export const PARAM_CHOICES: { [K in ChoiceKey]: { label: string; options: Record<HouseParams[K], string> } } =
  {
    foundation: {
      label: 'Фундамент',
      options: { raft: 'Плита', strip: 'Лента', pad: 'Отдельные под колонны', pile: 'Сваи' },
    },
    wallBlock: {
      label: 'Блоки стен',
      options: { 'hollow-clay': 'Пустотелая керамика', aac: 'Газобетон', 'concrete-block': 'Бетонные блоки' },
    },
    wallInsulation: {
      label: 'Утеплитель стен',
      options: { eps: 'Пенополистирол EPS', xps: 'Экструдированный XPS', 'mineral-wool': 'Минеральная вата' },
    },
    facade: {
      label: 'Фасад',
      options: { etics: 'Утеплитель со штукатуркой', 'plain-render': 'Только штукатурка' },
    },
    roofCover: {
      label: 'Кровельный ковёр',
      options: { bitumen: 'Битумный', 'pvc-membrane': 'ПВХ-мембрана' },
    },
    floorFinish: {
      label: 'Чистовой пол',
      options: {
        'porcelain-tile': 'Керамогранит',
        laminate: 'Ламинат',
        'engineered-wood': 'Инженерная доска',
      },
    },
  }
export const CHOICE_KEYS = Object.keys(PARAM_CHOICES) as ChoiceKey[]

export function choiceLabel(params: HouseParams, key: ChoiceKey): string {
  return (PARAM_CHOICES[key].options as Record<string, string>)[params[key]] ?? params[key]
}

const BLOCK_MATERIAL = {
  'hollow-clay': 'hollow-clay-block',
  aac: 'aac-block',
  'concrete-block': 'concrete-block',
}
const WALL_THICKNESS = 0.25

/** Resistance of the external wall across its layers, without surface films and thermal bridges. */
export function wallResistance(params: HouseParams): number | null {
  const block = getMaterial(BLOCK_MATERIAL[params.wallBlock])?.thermalConductivity?.numeric
  const insulation = getMaterial(params.wallInsulation)?.thermalConductivity?.numeric
  if (!block || !insulation) return null
  return thermalResistance([
    { thickness: WALL_THICKNESS, conductivity: block },
    { thickness: params.facade === 'etics' ? params.wallInsulationThickness : 0, conductivity: insulation },
  ])
}

export interface HouseMetric {
  id: string
  label: string
  short: string
  unit: string
  digits: number
  value: number
}

export function houseMetrics({ model }: SceneContext): HouseMetric[] {
  const { metrics, params } = model
  const estimate = getEstimate(model)
  const resistance = wallResistance(params)
  return [
    {
      id: 'cost',
      label: 'Стоимость, демо-цены',
      short: 'Стоимость',
      unit: '€',
      digits: 0,
      value: estimate.total,
    },
    {
      id: 'area',
      label: 'Площадь помещений',
      short: 'Помещения',
      unit: 'м²',
      digits: 1,
      value: metrics.netFloorArea,
    },
    {
      id: 'gross',
      label: 'Площадь по наружным размерам',
      short: 'Застройка',
      unit: 'м²',
      digits: 1,
      value: metrics.grossArea,
    },
    { id: 'concrete', label: 'Бетон', short: 'Бетон', unit: 'м³', digits: 1, value: metrics.concreteTotal },
    {
      id: 'rebar',
      label: 'Арматура',
      short: 'Арматура',
      unit: 'т',
      digits: 2,
      value: metrics.rebarMass / 1000,
    },
    {
      id: 'excavation',
      label: 'Выемка грунта',
      short: 'Выемка',
      unit: 'м³',
      digits: 0,
      value: metrics.excavationVolume,
    },
    {
      id: 'walls',
      label: 'Масса наружных стен',
      short: 'Масса стен',
      unit: 'т',
      digits: 1,
      value: metrics.wallMass / 1000,
    },
    { id: 'windows', label: 'Площадь окон', short: 'Окна', unit: 'м²', digits: 1, value: metrics.windowArea },
    ...(resistance === null
      ? []
      : [
          {
            id: 'resistance',
            label: 'Тепловое сопротивление стены по слоям',
            short: 'R стены',
            unit: 'м²·К/Вт',
            digits: 2,
            value: resistance,
          },
        ]),
  ]
}
