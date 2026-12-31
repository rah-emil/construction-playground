import { getMaterial } from '@/catalog'
import { thermalResistance } from '@/construction'
import type { Experiment } from '@/domain/education'
import type { HouseParams } from '@/domain/building'
import { BLOCK_ID, BLOCK_NAME, conductivityOf, num, WALL, withParams } from './shared/helpers'

const blockR = (params: HouseParams) =>
  thermalResistance([{ thickness: WALL, conductivity: conductivityOf(BLOCK_ID[params.wallBlock]) }])

const experiment: Experiment = {
  id: 'wall-mass',
  title: 'Три стены одинаковой толщины',
  question: 'Стены выглядят одинаково. Насколько они разные на весах?',
  stageIds: ['10-structural-loads', '11-seismic-design', '21-masonry-walls'],
  baseline: 'Толщина стены 25 см и площадь кладки одни и те же. Меняется только блок.',
  parameterLabel: 'Блок наружной стены',
  control: {
    type: 'options',
    options: [
      { value: 'hollow-clay', label: 'Керамический пустотелый' },
      { value: 'aac', label: 'Газобетон' },
      { value: 'concrete-block', label: 'Бетонный' },
    ],
    initial: 'concrete-block',
  },
  apply: (state, value) => withParams(state, { wallBlock: value as HouseParams['wallBlock'] }),
  view: {
    at: { operation: 'walls.to-beam' },
    layers: ['walls', 'frame', 'foundation', 'slab'],
    ghost: ['slab'],
    camera: { target: { x: 8, y: 1.2, z: 3 }, alpha: -1, beta: 1.1, radius: 22 },
  },
  overlays: ({ model }) => {
    const { length } = model.params
    return [
      {
        id: 'mass',
        title: 'Масса наружной кладки',
        items: [
          {
            id: 'value',
            label: `${num(model.metrics.wallMass / 1000)} т: ${BLOCK_NAME[model.params.wallBlock]}`,
            labelAt: { x: length * 0.66, y: 2.2, z: -0.02 },
          },
          {
            id: 'load',
            arrow: {
              from: { x: length * 0.66, y: 1.9, z: -0.35 },
              to: { x: length * 0.66, y: 0.2, z: -0.35 },
              flow: true,
              // Width follows the mass, so a heavy wall draws a thick arrow.
              width: 0.04 + model.metrics.wallMass / 300000,
            },
            look: { color: '#c2410c', pattern: 'plain' },
          },
        ],
      },
    ]
  },
  metrics: [
    {
      label: 'Масса наружной кладки',
      unit: 't',
      digits: 1,
      formula: 'площадь кладки × 0,25 м × плотность блока',
      value: ({ model }) => model.metrics.wallMass / 1000,
    },
    {
      label: 'Масса 1 м² стены',
      unit: 'кг/м²',
      digits: 0,
      formula: '0,25 м × плотность блока',
      value: ({ model }) => WALL * (getMaterial(BLOCK_ID[model.params.wallBlock])?.density?.numeric ?? 0),
    },
    {
      label: 'Сопротивление теплу самого блока',
      unit: 'м²·К/Вт',
      digits: 2,
      formula: 'R = толщина ÷ теплопроводность',
      value: ({ model }) => blockR(model.params),
    },
  ],
  explain: (before, after) => {
    const a = before.model
    const b = after.model
    if (a.params.wallBlock === b.params.wallBlock)
      return 'Это тот же блок, что стоит в доме сейчас. Выберите другой.'
    const ratio = b.metrics.wallMass / a.metrics.wallMass
    return (
      `${ratio > 1 ? 'Стена стала тяжелее' : 'Стена стала легче'}: масса изменилась в ${num(ratio, 2)} раза. ` +
      'Объём прежний, а воздуха внутри блока другое количество. Воздух почти ничего не весит и плохо проводит тепло, поэтому лёгкий блок обычно ещё и теплее. ' +
      'Каркас почувствует разницу дважды: каждый день как вес и при землетрясении, ведь сила инерции растёт вместе с массой.'
    )
  },
  limits:
    'Масса посчитана без раствора и штукатурки, плотности — типичные значения каталога. Лёгкий блок не делает дом сейсмостойким: это работа каркаса и его расчёта.',
}

export default experiment
