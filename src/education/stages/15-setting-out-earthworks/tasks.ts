import type { StageTask } from '@/domain/education'

const text = (value: number, digits = 1) => value.toFixed(digits).replace('.', ',')
/** Teaching values of the truck task. */
const BULKING = 1.25
const TRUCK = 10

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'square-corners',
    title: 'Выправьте разметку',
    intro:
      'Южная сторона дома вынесена верно. Два северных колышка сбили ногой вдоль оси. Двигайте их, пока диагонали не сравняются, а северная сторона не получит проектную длину. Допуск задачи — 5 мм.',
    controls: [
      {
        id: 'west',
        label: 'Сдвиг северо-западного колышка',
        unit: 'мм',
        min: -120,
        max: 120,
        step: 10,
        initial: 60,
      },
      {
        id: 'east',
        label: 'Сдвиг северо-восточного колышка',
        unit: 'мм',
        min: -120,
        max: 120,
        step: 10,
        initial: 60,
      },
    ],
    compute: ({ west = 60, east = 60 }, { model }) => {
      const length = model.params.length - 0.3
      const width = model.params.width - 0.3
      const first = Math.hypot(length + east / 1000, width)
      const second = Math.hypot(length - west / 1000, width)
      const side = length + (east - west) / 1000
      const difference = Math.abs(first - second) * 1000
      const sideError = Math.abs(side - length) * 1000
      const solved = difference <= 5 && sideError <= 5
      return {
        outputs: [
          {
            label: 'Диагональ 1',
            value: first,
            unit: 'м',
            digits: 3,
            formula: '√((длина + сдвиг СВ)² + ширина²)',
          },
          {
            label: 'Диагональ 2',
            value: second,
            unit: 'м',
            digits: 3,
            formula: '√((длина − сдвиг СЗ)² + ширина²)',
          },
          {
            label: 'Разница диагоналей',
            value: difference,
            unit: 'мм',
            digits: 0,
            formula: '|диагональ 1 − диагональ 2|',
          },
          {
            label: 'Ошибка северной стороны',
            value: sideError,
            unit: 'мм',
            digits: 0,
            formula: '|сдвиг СВ − сдвиг СЗ|',
          },
        ],
        solved,
        feedback: solved
          ? 'Готово: стороны и диагонали верны, значит, углы прямые. Поэтому на площадке проверяют и то и другое.'
          : sideError <= 5
            ? 'Северная сторона нужной длины, но диагонали разные: получился параллелограмм. По одним сторонам его не заметить.'
            : difference <= 5
              ? 'Диагонали равны, но северная сторона не той длины: это трапеция. Одних диагоналей тоже мало.'
              : 'Не сходятся ни стороны, ни диагонали. Двигайте колышки по одному и смотрите, какое число меняется.',
      }
    },
    view: {
      at: { operation: 'earth.setout' },
      layers: ['soil', 'site'],
      camera: { target: { x: 7.5, y: 0, z: 4.8 }, alpha: -Math.PI / 2, beta: 0.15, radius: 27 },
      overlays: ['diagonals'],
    },
    limits: 'Размеры взяты по осям колонн. Допуск 5 мм придуман для задачи, настоящий указывают в проекте.',
  },
  {
    type: 'calculation',
    id: 'truck-trips',
    title: 'Сколько рейсов сделает самосвал?',
    intro:
      'Представьте, что вывозят весь грунт из выемки. Умножьте объём в плотном теле на коэффициент разрыхления, разделите на вместимость кузова и округлите вверх.',
    givens: ({ model }) => [
      {
        label: 'Объём выемки в плотном теле',
        value: Number(model.metrics.excavationVolume.toFixed(1)),
        unit: 'м³',
      },
      { label: 'Коэффициент разрыхления (учебный)', value: BULKING, unit: '' },
      { label: 'Вместимость кузова (учебная)', value: TRUCK, unit: 'м³' },
    ],
    answer: ({ model }) => {
      const solid = Number(model.metrics.excavationVolume.toFixed(1))
      const loose = solid * BULKING
      const trips = Math.ceil(loose / TRUCK)
      return {
        value: trips,
        unit: 'рейсов',
        tolerance: 0.5,
        solution: `${text(solid)} × ${text(BULKING, 2)} = ${text(loose)} м³ рыхлого грунта. ${text(loose)} ÷ ${TRUCK} = ${text(loose / TRUCK)}, значит, ${trips} рейсов. Без разрыхления вышло бы ${Math.ceil(solid / TRUCK)}: разница и есть спор с перевозчиком.`,
      }
    },
    limits: 'Часть грунта обычно оставляют для обратной засыпки, поэтому в смете дома вывоз меньше.',
  },
  {
    type: 'choice',
    id: 'after-storm',
    title: 'Ночью прошёл ливень',
    intro:
      'Утром в котловане стоит вода. Грунт глинистый. Самосвал со щебнем уже у ворот, водитель торопит. Что делать?',
    options: [
      {
        id: 'gravel',
        label: 'Сыпать щебень прямо в воду: он её вытеснит',
        verdict: 'bad',
        explanation:
          'Щебень утонет в мягкой глине, а размокший слой останется под домом. На разрезе он показан синей полосой: нагрузка сожмёт его позже и неравномерно.',
        view: {
          at: { operation: 'fnd.gravel' },
          layers: ['soil', 'earthworks', 'foundation'],
          section: { axis: 'x', position: 7.4 },
          camera: { target: { x: 7.4, y: -0.4, z: 2.4 }, alpha: -0.15, beta: 1.3, radius: 7 },
          overlays: ['gravel-on-mud'],
        },
      },
      {
        id: 'dry-out',
        label: 'Откачать воду и подождать, пока глина подсохнет сама',
        verdict: 'acceptable',
        explanation:
          'Откачать нужно сразу. Но высохшая корка не означает, что глина под ней снова прочная. Без осмотра и снятия мягкого слоя это только половина решения.',
        view: {
          at: { operation: 'earth.drainage' },
          layers: ['terrain', 'soil', 'earthworks'],
          camera: { target: { x: 8, y: -0.7, z: 4.5 }, alpha: -0.9, beta: 0.85, radius: 23 },
          overlays: ['flooded'],
        },
      },
      {
        id: 'inspect',
        label: 'Откачать, снять размокший слой, позвать инженера и только потом сыпать',
        verdict: 'good',
        explanation:
          'Сначала компетентный человек осматривает стенки сверху; до этого вниз никто не спускается. Дно снова должно стать нетронутым и плотным. Инженер скажет, сколько снять и чем заменить. Один рейс щебня можно разгрузить рядом: простой дешевле просадки.',
        view: {
          at: { operation: 'earth.drainage' },
          layers: ['soil', 'earthworks'],
          camera: { target: { x: 7.5, y: -0.8, z: 4.8 }, alpha: -1.4, beta: 0.75, radius: 25 },
          overlays: ['bottom-check'],
        },
      },
    ],
    limits:
      'Сцена не рассчитывает прочность размокшего грунта. Её оценивают осмотром и испытаниями на месте.',
  },
]
