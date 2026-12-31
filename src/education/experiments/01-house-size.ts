import type { Experiment } from '@/domain/education'
import { change, estimateOf, num, withParams } from './shared/helpers'

const experiment: Experiment = {
  id: 'house-size',
  title: 'Дом чуть длиннее',
  question: 'Если добавить дому два метра, что вырастет сильнее: пол, стены или счёт?',
  stageIds: ['09-architecture-layout', '13-permits-budget'],
  baseline: 'Ширина, высота, материалы и участок не меняются. Растёт только длина.',
  parameterLabel: 'Длина дома',
  control: { type: 'range', min: 13, max: 18, step: 0.5, unit: 'м', initial: 17 },
  apply: (state, value) => withParams(state, { length: Number(value) }),
  view: {
    at: 'complete',
    dimensions: true,
    camera: { target: { x: 7.5, y: 0.8, z: 3.5 }, alpha: -1.2, beta: 0.95, radius: 31 },
  },
  metrics: [
    {
      label: 'Площадь дома по контуру',
      unit: 'm2',
      digits: 1,
      formula: 'длина × ширина',
      value: ({ model }) => model.metrics.grossArea,
    },
    {
      label: 'Наружные стены без проёмов',
      unit: 'm2',
      digits: 1,
      formula: '2 × (длина + ширина) × высота − окна − двери',
      value: ({ model }) => model.metrics.externalWallArea,
    },
    {
      label: 'Стена на 1 м² дома',
      unit: 'м²/м²',
      digits: 3,
      formula: 'площадь наружных стен ÷ площадь дома',
      value: ({ model }) => model.metrics.externalWallArea / model.metrics.grossArea,
    },
    {
      label: 'Бетон всего дома',
      unit: 'm3',
      digits: 1,
      formula: 'Σ объёмов бетона по ведомости',
      value: ({ model }) => model.metrics.concreteTotal,
    },
    {
      label: 'Стоимость, демонстрационные цены',
      unit: '€',
      digits: 0,
      formula: 'Σ объём × цена + доставка',
      value: ({ model }) => estimateOf(model).total,
    },
  ],
  explain: (before, after) => {
    const a = before.model.metrics
    const b = after.model.metrics
    const verb = change(a.grossArea, b.grossArea, 'вырос', 'уменьшился')
    if (!verb) return 'Длина та же, поэтому и дом тот же. Сдвиньте ползунок.'
    const area = (b.grossArea / a.grossArea - 1) * 100
    const cost = (estimateOf(after.model).total / estimateOf(before.model).total - 1) * 100
    return (
      `Дом ${verb} на ${num(Math.abs(b.grossArea - a.grossArea))} м². Длина меняет пол, крышу, фундамент и две длинные стены. ` +
      'Торцевые стены остались прежними, как и кухня, щит, входная дверь. ' +
      `Поэтому площадь изменилась на ${num(area)} %, а стоимость на ${num(cost)} %. ` +
      'По той же причине большой дом часто дешевле за квадратный метр, но всегда дороже целиком.'
    )
  },
  limits:
    'Пролёты между колоннами растут вместе с домом, а сечения балок и арматура в модели остаются прежними. Настоящий каркас нужно пересчитать.',
}

export default experiment
