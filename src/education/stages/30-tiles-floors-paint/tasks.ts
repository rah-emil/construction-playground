import type { SceneContext, StageTask, StageView } from '@/domain/education'

const SPARE = 1.1
/** Narrowest allowed cut, share of a tile. The margin absorbs binary rounding: exactly 40 % must pass. */
const MIN_CUT = 0.4 - 1e-6
const living = ({ model }: SceneContext) =>
  model.rooms.find((room) => room.id === 'living') ?? model.rooms[0]!
const comma = (value: number, digits: number) => value.toFixed(digits).replace('.', ',')

const FLOOR: StageView = {
  at: { operation: 'fin.floors' },
  layers: ['finishes', 'walls', 'partitions', 'frame', 'openings', 'foundation'],
  section: { axis: 'y', position: 1.6 },
  camera: { target: { x: 5.2, y: 0.2, z: 2.6 }, alpha: -1.4, beta: 0.7, radius: 12 },
}

/** Width of the last piece in a row that starts with a piece of `first` metres. */
function lastPiece(length: number, tile: number, first: number): number {
  const rest = (((length - first) % tile) + tile) % tile
  return rest < 0.001 ? tile : rest
}

export const tasks: StageTask[] = [
  {
    type: 'calculation',
    id: 'tile-count',
    title: 'Сколько плиток купить?',
    intro:
      'Посчитайте плитки для пола гостиной с запасом 10 % на подрезку, бой и будущий ремонт. Округлите вверх до целой плитки.',
    givens: (context) => [
      { label: 'Площадь пола', value: Number(living(context).area.toFixed(1)), unit: 'м²' },
      { label: 'Сторона плитки', value: context.model.params.tileSize, unit: 'м' },
      { label: 'Запас', value: 10, unit: '%' },
    ],
    answer: (context) => {
      const area = Number(living(context).area.toFixed(1))
      const size = context.model.params.tileSize
      const count = Math.ceil((area / (size * size)) * SPARE)
      return {
        value: count,
        unit: 'шт',
        tolerance: Math.max(1, Math.round(count * 0.015)),
        solution: `Одна плитка: ${comma(size, 2)} × ${comma(size, 2)} = ${comma(size * size, 3)} м². ${comma(area, 1)} ÷ ${comma(size * size, 3)} × 1,1 = ${count} шт. Затем округляют до целых коробок и просят одну партию.`,
      }
    },
    limits: 'Запас 10 % учебный. Для диагонали и крупной плитки он больше, точное число даёт раскладка.',
  },
  {
    type: 'parameter',
    id: 'cut-width',
    title: 'Избавьтесь от тонких полосок',
    intro:
      'Сдвигайте первый ряд и меняйте размер плитки. Добейтесь, чтобы у всех четырёх стен гостиной подрезка была не уже 40 % плитки.',
    controls: [
      { id: 'tile', label: 'Сторона плитки', unit: 'м', min: 0.3, max: 1.2, step: 0.1, initial: 0.6 },
      {
        id: 'column',
        label: 'Первая плитка вдоль комнаты',
        unit: '%',
        min: 10,
        max: 100,
        step: 10,
        initial: 100,
      },
      { id: 'row', label: 'Первая плитка поперёк', unit: '%', min: 10, max: 100, step: 10, initial: 100 },
    ],
    compute: ({ tile = 0.6, column = 100, row = 100 }, context) => {
      const room = living(context)
      const right = lastPiece(room.x1 - room.x0, tile, (tile * column) / 100)
      const top = lastPiece(room.z1 - room.z0, tile, (tile * row) / 100)
      const narrow = Math.min(column / 100, row / 100, right / tile, top / tile)
      const solved = narrow >= MIN_CUT
      return {
        outputs: [
          {
            label: 'Последняя плитка вдоль',
            value: right * 100,
            unit: 'см',
            digits: 0,
            formula: 'остаток от (длина − первая) ÷ плитка',
          },
          {
            label: 'Последняя плитка поперёк',
            value: top * 100,
            unit: 'см',
            digits: 0,
            formula: 'остаток от (ширина − первая) ÷ плитка',
          },
          {
            label: 'Самая узкая подрезка',
            value: narrow * 100,
            unit: '% плитки',
            digits: 0,
            formula: 'меньшая из четырёх сторон',
          },
        ],
        solved,
        feedback: solved
          ? 'Хорошая раскладка. Плитки понадобится почти столько же, а глаз больше не цепляется за край.'
          : right / tile < MIN_CUT
            ? 'У дальней стены вдоль комнаты осталась полоска. Обрежьте первую плитку, и полоска станет шире.'
            : top / tile < MIN_CUT
              ? 'Вдоль уже хорошо. Теперь сдвиньте ряды поперёк.'
              : 'Первая плитка слишком узкая. Ищите середину.',
      }
    },
    toParams: ({ tile = 0.6 }) => ({ tileSize: tile }),
    view: FLOOR,
    limits: 'Ширина швов не учтена. Модель дома меняет размер плитки, но сдвиг рядов показан только числами.',
  },
  {
    type: 'choice',
    id: 'floor-finish',
    title: 'Какой пол в гостиную?',
    intro:
      'Большие двери на террасу, дети бегают с бассейна, под полом трубы отопления, а летом жарко. Что положить?',
    options: [
      {
        id: 'porcelain',
        label: 'Керамогранит с матовой поверхностью',
        verdict: 'good',
        explanation:
          'Вода не страшна, тепло снизу проходит легко, летом пол прохладный. Проверьте, что он не скользкий мокрой ногой. Эхо уберут ковёр и шторы.',
        view: { ...FLOOR, params: { floorFinish: 'porcelain-tile' } },
      },
      {
        id: 'wood',
        label: 'Инженерная доска',
        verdict: 'acceptable',
        explanation:
          'Приятна босиком и тише. Нужна модель, разрешённая для тёплого пола, и привычка сразу вытирать воду. У дверей на террасу лучше оставить полосу плитки.',
        view: { ...FLOOR, params: { floorFinish: 'engineered-wood' } },
      },
      {
        id: 'laminate',
        label: 'Самый недорогой ламинат',
        verdict: 'bad',
        explanation:
          'Лужа у двери попадёт в стык, и кромка разбухнет. Заменить доску посередине трудно. В сухой спальне тот же ламинат был бы разумен.',
        view: { ...FLOOR, params: { floorFinish: 'laminate' } },
      },
    ],
  },
]
