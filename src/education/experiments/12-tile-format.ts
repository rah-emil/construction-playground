import type { HouseParams } from '@/domain/building'
import { piecesAlong } from '@/construction'
import type { BuildingModel } from '@/domain/building'
import type { Experiment } from '@/domain/education'
import { num, withParams } from './shared/helpers'

/** Whole tiles needed for all rooms when a cut piece is not used again. */
function layout(model: BuildingModel) {
  const size = model.params.tileSize
  let pieces = 0
  let area = 0
  let joints = 0
  for (const room of model.rooms) {
    const [a, b] = [room.x1 - room.x0, room.z1 - room.z0]
    const [na, nb] = [piecesAlong(a, size), piecesAlong(b, size)]
    pieces += na * nb
    area += a * b
    joints += (na - 1) * b + (nb - 1) * a
  }
  const bought = pieces * size * size
  return { pieces, area, joints, waste: ((bought - area) / bought) * 100 }
}

const all = (value: number | string): Partial<HouseParams> => ({
  floorFinish: 'porcelain-tile',
  tileSize: Number(value),
})

const experiment: Experiment = {
  id: 'tile-format',
  title: 'Большая плитка, маленькая плитка',
  question: 'Крупный формат укладывать быстрее. А плитки уйдёт меньше?',
  stageIds: ['30-tiles-floors-paint'],
  baseline: 'Плитка лежит во всех комнатах, раскладка от угла, обрезки второй раз не используются.',
  parameterLabel: 'Сторона квадратной плитки',
  control: { type: 'range', min: 0.2, max: 1.2, step: 0.05, unit: 'м', initial: 1.2 },
  apply: (state, value) => withParams(state, all(value)),
  view: {
    at: { operation: 'fin.floors' },
    layers: ['finishes', 'walls', 'partitions', 'frame', 'slab'],
    section: { axis: 'y', position: 1 },
    camera: { target: { x: 7.5, y: 0.2, z: 4.8 }, alpha: -1.5708, beta: 0.3, radius: 25 },
  },
  metrics: [
    {
      label: 'Плиток целых',
      unit: 'pcs',
      digits: 0,
      formula: 'Σ ⌈длина ÷ сторона⌉ × ⌈ширина ÷ сторона⌉ по комнатам',
      value: ({ model }) => layout(model).pieces,
    },
    {
      label: 'Уйдёт в обрезки',
      unit: '%',
      digits: 1,
      formula: '(площадь плиток − площадь пола) ÷ площадь плиток × 100',
      value: ({ model }) => layout(model).waste,
    },
    {
      label: 'Длина швов',
      unit: 'm',
      digits: 0,
      formula: 'Σ (рядов − 1) × длина ряда в двух направлениях',
      value: ({ model }) => layout(model).joints,
    },
  ],
  explain: (before, after) => {
    const a = layout(before.model)
    const b = layout(after.model)
    if (before.model.params.tileSize === after.model.params.tileSize)
      return 'Формат тот же. Попробуйте 0,2 и 1,2 м.'
    return (
      `Плиток ${num(a.pieces, 0)} → ${num(b.pieces, 0)}, швов ${num(a.joints, 0)} → ${num(b.joints, 0)} м. ` +
      'Штук становится меньше очень быстро: сторона входит в площадь в квадрате. ' +
      `А обрезков ${num(a.waste)} → ${num(b.waste)} %. ` +
      'Здесь правила нет: всё решает, делится ли комната на плитку без остатка. Крупная плитка чаще оставляет широкие обрезки, особенно в узких комнатах. ' +
      'Попробуйте соседние размеры: пара сантиметров иногда экономит целый ряд.'
    )
  },
  limits:
    'Шов не добавлен к размеру плитки, а мастер может использовать обрезки в другой комнате. Для крупной плитки нужен более ровный пол, и работа часто стоит дороже: модель этого не считает.',
}

export default experiment
