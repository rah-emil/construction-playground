import type { SceneContext, StageTask, StageView } from '@/domain/education'
import { BLOCK_FORMATS } from '@/catalog'

const BLOCK = {
  'hollow-clay': 'hollow-clay-block',
  aac: 'aac-block',
  'concrete-block': 'concrete-block',
} as const
const text = (value: number, digits = 1) => value.toFixed(digits).replace('.', ',')

/** Facade area taken by concrete: a 0.5 m band of beam and slab, and 14 faces of columns 0.3 m wide below it. */
const frameArea = ({ model }: SceneContext) =>
  2 * (model.params.length + model.params.width) * 0.5 + 14 * 0.3 * (model.params.storeyHeight - 0.5)

/** Net block area of the external walls, as laid in the model: no openings, frame, lintels or joints. */
const masonryArea = ({ model }: SceneContext) =>
  model.elements
    .filter((e) => /^wall\.(south|north|east|west)\./.test(e.id))
    .flatMap((e) => e.takeoff)
    .reduce((sum, line) => sum + (line.itemId === 'work-masonry' ? line.quantity : 0), 0)

const blocks = (context: SceneContext) => {
  const wall = context.model.metrics.externalWallArea
  const frame = frameArea(context)
  const perM2 = BLOCK_FORMATS[BLOCK[context.model.params.wallBlock]].perM2
  const masonry = masonryArea(context)
  /** Lintels, the soft joint under the beam and the damp-proof strip. */
  const other = wall - frame - masonry
  return { wall, frame, other, masonry, perM2, total: masonry * perM2 * 1.05 }
}

const QUAKE_VIEW: StageView = {
  at: { operation: 'walls.to-beam' },
  layers: ['terrain', 'soil', 'earthworks', 'foundation', 'frame', 'slab'],
  ghost: ['frame', 'slab'],
  camera: { target: { x: 10.2, y: 1.1, z: -4.8 }, alpha: -1.45, beta: 1.35, radius: 10 },
  overlays: ['quake'],
}

export const tasks: StageTask[] = [
  {
    type: 'calculation',
    id: 'block-count',
    title: 'Сколько блоков привезти?',
    intro:
      'Из площади наружных стен вычтите всё, где блоков нет: бетон каркаса, перемычки и швы. Остаток умножьте на расход блоков и добавьте 5 % на бой и подрезку.',
    givens: (context) => {
      const { wall, frame, other, perM2 } = blocks(context)
      return [
        { label: 'Стены без окон и дверей', value: Number(wall.toFixed(1)), unit: 'м²' },
        { label: 'Из них торцы балок, плиты и колонн', value: Number(frame.toFixed(1)), unit: 'м²' },
        {
          label: 'Перемычки, шов под балкой и полоса внизу',
          value: Number(other.toFixed(1)),
          unit: 'м²',
        },
        { label: 'Расход выбранного блока', value: perM2, unit: 'шт/м²' },
        { label: 'Запас (учебный)', value: 5, unit: '%' },
      ]
    },
    answer: (context) => {
      const { wall, frame, other, perM2, total } = blocks(context)
      return {
        value: total,
        unit: 'шт',
        tolerance: Math.max(15, total * 0.01),
        solution: `(${text(wall)} − ${text(frame)} − ${text(other)}) × ${text(perM2)} × 1,05 = ${text(total, 0)} шт. Если забыть про бетон и перемычки, на участке окажется лишний грузовой рейс.`,
      }
    },
    limits: 'Парапет и перегородки считают отдельно. Запас согласуют с бригадой: он зависит от числа резов.',
  },
  {
    type: 'choice',
    id: 'low-wall',
    title: 'Низкая стенка между колоннами',
    intro:
      'Собственник просит заложить пролёт террасы кирпичом на половину высоты, вплотную к обеим колоннам. Сверху останется открытый проём. Что ответить?',
    options: [
      {
        id: 'just-build',
        label: 'Согласиться: стенка низкая и ничего не несёт',
        verdict: 'bad',
        explanation:
          'При толчке низ колонны зажат стенкой, а двигаться может только короткий верх. Он намного жёстче соседних колонн и собирает на себя силу. Красный крест на схеме показывает опасное место.',
        view: QUAKE_VIEW,
      },
      {
        id: 'ask',
        label: 'Показать конструктору и обсудить отделение от колонн',
        verdict: 'good',
        explanation:
          'Конструктор проверит колонны и решит, нужен ли зазор и как удержать отделённую стенку от падения. Рисунок фасада при этом можно сохранить.',
        view: {
          ...QUAKE_VIEW,
          camera: { target: { x: 7, y: 1.1, z: -4.8 }, alpha: -1.5, beta: 1.35, radius: 18 },
        },
      },
      {
        id: 'light-rail',
        label: 'Поставить лёгкие металлические перила вместо стенки',
        verdict: 'acceptable',
        explanation:
          'Лёгкие перила не зажимают колонну, поэтому эта проблема исчезает. Остаётся проверить их крепление и высоту, а ещё решить, нужна ли здесь защита от ветра.',
        view: {
          at: { operation: 'walls.to-beam' },
          layers: ['terrain', 'soil', 'earthworks', 'foundation', 'frame', 'slab'],
          camera: { target: { x: 7.5, y: 1.6, z: 0 }, alpha: -1.4, beta: 1.3, radius: 22 },
        },
      },
    ],
    limits: 'Схема объясняет явление. Опасность конкретной стенки определяет расчёт.',
  },
  {
    type: 'sort',
    id: 'frame-or-wall',
    title: 'Чья это работа?',
    intro:
      'В нашем доме крышу держит железобетонный каркас. Разложите задачи: что делает каркас, а что стены между колоннами.',
    buckets: [
      { id: 'frame', label: 'Каркас' },
      { id: 'wall', label: 'Стена-заполнение' },
    ],
    items: [
      {
        id: 'roof',
        label: 'Держит вес крыши',
        bucketId: 'frame',
        why: 'Плита лежит на балках, балки на колоннах.',
      },
      {
        id: 'noise',
        label: 'Глушит шум улицы',
        bucketId: 'wall',
        why: 'Между колоннами тишину создаёт масса и плотность стены.',
      },
      {
        id: 'quake',
        label: 'Рассчитан на землетрясение',
        bucketId: 'frame',
        why: 'Сейсмическую работу проектируют для каркаса, но влияние стен учитывают.',
      },
      {
        id: 'window',
        label: 'Держит крепёж окна',
        bucketId: 'wall',
        why: 'Раму крепят к простенкам, поэтому важен подходящий анкер.',
      },
      {
        id: 'rain',
        label: 'Служит основой для защиты от дождя',
        bucketId: 'wall',
        why: 'На неё наносят штукатурку или фасадную систему.',
      },
      {
        id: 'ground',
        label: 'Передаёт нагрузку фундаменту от крыши',
        bucketId: 'frame',
        why: 'Вес крыши спускается по балкам и колоннам. Стена несёт свой вес, принимает ветер и участвует в работе при землетрясении.',
      },
    ],
  },
]
