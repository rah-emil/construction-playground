import type { StageTask, StageView } from '@/domain/education'
import { formatNumber } from '@/utils/units'
import { CUT_X, CUT_Y } from './cuts'

const PLAN: StageView = {
  at: 'complete',
  layers: ['frame', 'walls', 'partitions', 'openings', 'insulation', 'finishes', 'facade'],
  section: { axis: 'y', position: CUT_Y },
  camera: { target: { x: 7.5, y: 0.5, z: 4.8 }, alpha: -Math.PI / 2, beta: 0.03, radius: 23 },
}
const SCALE = 50

export const tasks: StageTask[] = [
  {
    type: 'find',
    id: 'find-on-plan',
    title: 'Прочитайте план',
    intro: 'Дом разрезан на высоте 1,2 м, смотрите сверху. Нажимайте на то, о чём спрашивают.',
    view: PLAN,
    targets: [
      {
        prompt: 'Входная дверь. Подсказка: север вверху, вход с северной стороны',
        match: { idPrefix: 'door.entrance' },
        explanation: 'Дверь стоит в наружной стене, за ней прихожая.',
      },
      {
        prompt: 'Колонна каркаса, попавшая под нож',
        match: { kind: 'column' },
        explanation: 'Серый квадрат со штриховкой на пересечении осей. Бетон и кладка обозначены по-разному.',
      },
      {
        prompt: 'Перегородка между комнатами',
        match: { kind: 'partition' },
        explanation: 'Она тоньше наружной стены. Толщину видно прямо на плане.',
      },
      {
        prompt: 'Окно в наружной стене',
        match: { kind: 'window' },
        explanation: 'Нож прошёл выше подоконника, поэтому стекло попало в срез.',
      },
    ],
  },
  {
    type: 'calculation',
    id: 'paper-length',
    title: 'Сколько это на бумаге?',
    intro: `Архитектор печатает план в масштабе 1:${SCALE}. Какой длины будет кухня-гостиная на листе? Ответ в миллиметрах.`,
    givens: ({ model }) => {
      const room = model.rooms.find((item) => item.id === 'living') ?? model.rooms[0]!
      return [
        { label: 'Длина комнаты', value: Number((room.x1 - room.x0).toFixed(2)), unit: 'м' },
        { label: 'Знаменатель масштаба', value: SCALE, unit: '' },
      ]
    },
    answer: ({ model }) => {
      const room = model.rooms.find((item) => item.id === 'living') ?? model.rooms[0]!
      const metres = room.x1 - room.x0
      const value = (metres * 1000) / SCALE
      return {
        value,
        unit: 'мм',
        tolerance: 2,
        solution: `${formatNumber(metres, 2)} м = ${Math.round(metres * 1000)} мм. Делим на ${SCALE}: ${formatNumber(value, 0)} мм. На листе 1:100 было бы вдвое меньше.`,
      }
    },
  },
  {
    type: 'choice',
    id: 'right-drawing',
    title: 'Какой чертёж открыть?',
    intro:
      'Плиточник спрашивает: на какой высоте от пола начинается окно в ванной и сколько там места под ним? Какой лист ответит точно?',
    options: [
      {
        id: 'plan',
        label: 'План этажа',
        verdict: 'bad',
        explanation:
          'На плане видно, где комната, но не высоту. Окно ванной вообще выше ножа: на этом срезе вместо него сплошная стена.',
        view: PLAN,
      },
      {
        id: 'section',
        label: 'Поперечный разрез через ванную',
        verdict: 'good',
        explanation:
          'Нож прошёл через окно ванной. Видно низ окна, пол и расстояние между ними, а также слои пола под плиткой.',
        view: {
          at: 'complete',
          layers: [
            'foundation',
            'frame',
            'slab',
            'walls',
            'partitions',
            'openings',
            'roof',
            'finishes',
            'facade',
          ],
          section: { axis: 'x', position: CUT_X },
          camera: { target: { x: CUT_X, y: 1.4, z: 7.6 }, alpha: -0.08, beta: 1.45, radius: 8 },
        },
      },
      {
        id: 'facade',
        label: 'Северный фасад',
        verdict: 'acceptable',
        explanation:
          'Высота окна здесь есть, если на фасаде стоят отметки. Но пола и слоёв под плиткой снаружи не видно, поэтому разрез полезнее.',
        view: {
          at: 'complete',
          layers: ['foundation', 'frame', 'slab', 'walls', 'openings', 'roof', 'facade'],
          camera: { target: { x: 7.5, y: 1.7, z: 9.6 }, alpha: Math.PI / 2, beta: 1.55, radius: 20 },
        },
      },
    ],
  },
]
