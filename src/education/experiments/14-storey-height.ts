import type { SceneContext, Experiment } from '@/domain/education'
import { change, estimateOf, num, withParams } from './shared/helpers'

/** Clear height of a column of the default house, m. */
const REFERENCE = 2.8

const clearHeight = ({ model }: SceneContext) => model.params.storeyHeight - 0.5
const columnSteel = ({ model }: SceneContext) =>
  model.elements
    .filter((element) => element.id.startsWith('rebar.column.'))
    .flatMap((element) => element.takeoff)
    .reduce((sum, line) => sum + (line.itemId === 'rebar-b500' ? line.quantity : 0), 0)
/** Side stiffness of a column with fixed ends is proportional to 1 / height^3. */
const stiffness = (context: SceneContext) => (REFERENCE / clearHeight(context)) ** 3

const experiment: Experiment = {
  id: 'storey-height',
  title: 'Потолок выше',
  question: 'Если поднять потолок, что изменится сильнее: счёт или гибкость колонн?',
  stageIds: ['19-concrete-frame', '11-seismic-design'],
  baseline: 'План, сечение колонн 0,30 × 0,30 м и правила для хомутов прежние. Растёт только высота этажа.',
  parameterLabel: 'Высота этажа',
  control: { type: 'range', min: 3.2, max: 4, step: 0.1, unit: 'м', initial: 3.8 },
  apply: (state, value) => withParams(state, { storeyHeight: Number(value) }),
  view: {
    at: { operation: 'frame.beam-rebar' },
    layers: ['foundation', 'rebar'],
    camera: { target: { x: 7.5, y: 1.6, z: 3 }, alpha: -1.2, beta: 1.25, radius: 21 },
  },
  metrics: [
    {
      label: 'Высота колонны в свету',
      unit: 'm',
      digits: 2,
      formula: 'высота этажа − высота балки 0,5',
      value: clearHeight,
    },
    {
      label: 'Боковая жёсткость колонны',
      unit: '×',
      digits: 2,
      formula: '(2,8 / высота в свету)³',
      value: stiffness,
    },
    {
      label: 'Сталь колонн',
      unit: 'kg',
      digits: 0,
      formula: 'Σ длина стержней и хомутов × масса 1 м',
      value: columnSteel,
    },
    {
      label: 'Наружные стены без проёмов',
      unit: 'm2',
      digits: 1,
      formula: '2 × (длина + ширина) × высота − окна − двери',
      value: ({ model }) => model.metrics.externalWallArea,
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
    const verb = change(clearHeight(before), clearHeight(after), 'длиннее', 'короче')
    if (!verb) return 'Высота та же, поэтому и каркас тот же. Сдвиньте ползунок.'
    const percent = (get: (context: SceneContext) => number) => (get(after) / get(before) - 1) * 100
    const cost = percent(({ model }) => estimateOf(model).total)
    return (
      `Колонны стали ${verb} на ${num(Math.abs(clearHeight(after) - clearHeight(before)) * 100, 0)} см. ` +
      `Стоимость изменилась на ${num(cost)} %, сталь колонн на ${num(percent(columnSteel), 0)} %, а боковая жёсткость сразу на ${num(percent(stiffness), 0)} %: она зависит от куба высоты. ` +
      'При одинаковой боковой силе более высокая колонна отклонится сильнее. При землетрясении меняется и сама сила, поэтому перемещения дома считают отдельно. Решение о высоте потолка принимают вместе с конструктором.'
    )
  },
  limits:
    'Сечение колонн в модели не меняется, хотя конструктор мог бы его увеличить. Жёсткость посчитана для одной упругой колонны без стен и трещин.',
}

export default experiment
