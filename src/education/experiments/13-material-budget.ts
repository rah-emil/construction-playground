import type { HouseParams } from '@/domain/building'
import type { BuildingModel } from '@/domain/building'
import type { Experiment } from '@/domain/education'
import { estimateOf, num, withParams } from './shared/helpers'

const FLOORS = '30-tiles-floors-paint'
const stage = (model: BuildingModel) => estimateOf(model, { type: 'stage', stageId: FLOORS }).total

const NAMES: Record<HouseParams['floorFinish'], string> = {
  'porcelain-tile': 'керамогранит',
  laminate: 'ламинат',
  'engineered-wood': 'инженерная доска',
}

const experiment: Experiment = {
  id: 'material-budget',
  title: 'Заменим один материал',
  question: 'Сколько в общем счёте значит пол, о котором спорили месяц?',
  stageIds: ['13-permits-budget', '30-tiles-floors-paint'],
  baseline: 'Меняется покрытие в сухих комнатах. В двух санузлах плитка остаётся.',
  parameterLabel: 'Пол в комнатах',
  control: {
    type: 'options',
    options: [
      { value: 'porcelain-tile', label: 'Керамогранит' },
      { value: 'laminate', label: 'Ламинат' },
      { value: 'engineered-wood', label: 'Инженерная доска' },
    ],
    initial: 'engineered-wood',
  },
  apply: (state, value) => withParams(state, { floorFinish: value as HouseParams['floorFinish'] }),
  view: {
    at: { operation: 'fin.floors' },
    layers: ['finishes', 'walls', 'partitions', 'frame', 'slab', 'openings'],
    section: { axis: 'y', position: 1.6 },
    camera: { target: { x: 7.5, y: 0.2, z: 4.4 }, alpha: -1.35, beta: 0.5, radius: 22 },
  },
  metrics: [
    {
      label: 'Этап «Плитка, полы, покраска»',
      unit: '€',
      digits: 0,
      formula: 'Σ упаковки × цена + работа × объём + доставка',
      value: ({ model }) => stage(model),
    },
    {
      label: 'Весь дом',
      unit: '€',
      digits: 0,
      formula: 'Σ всех строк сметы + доставка',
      value: ({ model }) => estimateOf(model).total,
    },
    {
      label: 'Доля этапа в доме',
      unit: '%',
      digits: 1,
      formula: 'этап ÷ весь дом × 100',
      value: ({ model }) => (stage(model) / estimateOf(model).total) * 100,
    },
    {
      label: 'Весь дом на 1 м² комнат',
      unit: '€/м²',
      digits: 0,
      formula: 'весь дом ÷ площадь комнат',
      value: ({ model }) => estimateOf(model).total / model.metrics.netFloorArea,
    },
  ],
  explain: (before, after) => {
    const a = before.model
    const b = after.model
    if (a.params.floorFinish === b.params.floorFinish)
      return `В доме уже ${NAMES[b.params.floorFinish]}. Выберите другое покрытие.`
    const delta = estimateOf(b).total - estimateOf(a).total
    const part = (stage(b) / stage(a) - 1) * 100
    const whole = (delta / estimateOf(a).total) * 100
    return (
      `Замена (${NAMES[a.params.floorFinish]} → ${NAMES[b.params.floorFinish]}) ${delta > 0 ? 'добавила' : 'сэкономила'} ${num(Math.abs(delta), 0)} €. ` +
      `Свой этап изменился на ${num(part)} %, а весь дом только на ${num(whole)} %. ` +
      'Вместе с материалом меняются клей, затирка или подложка и работа мастера, поэтому сравнивать цену за метр в магазине мало. ' +
      'Смотрите и на срок: дешёвый пол, который поменяют дважды, может оказаться дорогим.'
    )
  },
  limits:
    'Все цены демонстрационные. Не учтены замена через годы, порожки, звук шагов и то, как покрытие дружит с тёплым полом.',
}

export default experiment
