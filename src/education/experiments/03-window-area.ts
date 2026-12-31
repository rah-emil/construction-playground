import type { Experiment } from '@/domain/education'
import { change, estimateOf, num, withParams } from './shared/helpers'

const opaqueAndGlass = (m: { externalWallArea: number; windowArea: number; doorArea: number }) =>
  m.externalWallArea + m.windowArea + m.doorArea

const experiment: Experiment = {
  id: 'window-area',
  title: 'Больше стекла',
  question: 'Широкие окна убирают часть стены. Значит, дом станет дешевле?',
  stageIds: ['09-architecture-layout', '12-systems-energy-design', '24-windows-airtightness'],
  baseline: 'Высота окон и их число прежние. Меняется ширина всех окон сразу.',
  parameterLabel: 'Ширина окон относительно проекта',
  control: { type: 'range', min: 0.6, max: 1.5, step: 0.05, unit: '×', initial: 1.4 },
  apply: (state, value) => withParams(state, { windowScale: Number(value) }),
  view: {
    at: { operation: 'windows.sealing' },
    layers: ['walls', 'openings', 'frame', 'slab', 'foundation'],
    camera: { target: { x: 8, y: 1.3, z: 2 }, alpha: -1.05, beta: 1.2, radius: 22 },
  },
  metrics: [
    {
      label: 'Площадь окон',
      unit: 'm2',
      digits: 1,
      formula: 'Σ ширина × высота окон',
      value: ({ model }) => model.metrics.windowArea,
    },
    {
      label: 'Доля стекла в фасаде',
      unit: '%',
      digits: 1,
      formula: 'окна ÷ (стены + окна + двери) × 100',
      value: ({ model }) => (model.metrics.windowArea / opaqueAndGlass(model.metrics)) * 100,
    },
    {
      label: 'Масса кладки',
      unit: 't',
      digits: 1,
      formula: 'площадь кладки × 0,25 м × плотность блока',
      value: ({ model }) => model.metrics.wallMass / 1000,
    },
    {
      label: 'Этап «Окна», демонстрационные цены',
      unit: '€',
      digits: 0,
      formula: 'Σ объём × цена этапа 24',
      value: ({ model }) => estimateOf(model, { type: 'stage', stageId: '24-windows-airtightness' }).total,
    },
    {
      label: 'Этап «Кладка», демонстрационные цены',
      unit: '€',
      digits: 0,
      formula: 'Σ объём × цена этапа 21',
      value: ({ model }) => estimateOf(model, { type: 'stage', stageId: '21-masonry-walls' }).total,
    },
  ],
  explain: (before, after) => {
    const a = before.model
    const b = after.model
    const verb = change(a.metrics.windowArea, b.metrics.windowArea, 'прибавилось', 'убавилось')
    if (!verb) return 'Окна не изменились. Попробуйте узкие 0,6 и широкие 1,5.'
    const cost = (model: typeof a, stageId: '24-windows-airtightness' | '21-masonry-walls') =>
      estimateOf(model, { type: 'stage', stageId }).total
    const windows = cost(b, '24-windows-airtightness') - cost(a, '24-windows-airtightness')
    const masonry = cost(b, '21-masonry-walls') - cost(a, '21-masonry-walls')
    return (
      `Стекла ${verb} ${num(Math.abs(b.metrics.windowArea - a.metrics.windowArea))} м². ` +
      `Окна ${windows > 0 ? 'подорожали' : 'подешевели'} на ${num(Math.abs(windows), 0)} €, а кладка ${masonry > 0 ? 'подорожала' : 'подешевела'} только на ${num(Math.abs(masonry), 0)} €: ` +
      'квадратный метр окна намного дороже квадратного метра блоков. ' +
      'Света и вида становится больше, но через стекло солнце греет комнату сильнее, чем через стену. На юге большие окна просят навеса.'
    )
  },
  limits:
    'Перемычки и колонны рядом с широким проёмом здесь не рассчитаны. Нагрев и потери тепла через стекло зависят от стеклопакета и тени, модель их не считает.',
}

export default experiment
