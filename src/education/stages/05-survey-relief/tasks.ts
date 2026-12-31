import type { StageTask, StageView } from '@/domain/education'
import { formatFixed, formatNumber } from '@/utils/units'
import { cutAndFill, plotRelief } from './relief'

const PROFILE: StageView = {
  at: 'empty-plot',
  layers: ['terrain'],
  camera: { target: { x: 8, y: 5, z: 4.8 }, alpha: -0.1, beta: 1.42, radius: 24 },
}
/** Platform of the second task, m. */
const DEPTH = 14
const LENGTH = 19
/** Good enough: about one small truck. A teaching goal. */
const TOLERANCE = 6
/** Share of the dug soil that is good enough to be used again. A teaching value. */
const REUSABLE = 0.8

export const tasks: StageTask[] = [
  {
    type: 'calculation',
    id: 'slope-percent',
    title: 'Посчитайте уклон участка',
    intro:
      'Геодезист измерил высоту в двух точках: одну у южной границы, вторую у северной. Найдите уклон в процентах: перепад ÷ расстояние × 100.',
    givens: ({ model, environment }) => {
      const ground = plotRelief(environment.site.slope, model.params.width)
      return [
        { label: 'Высота на юге', value: Number((100.3 + ground(0, -10)).toFixed(2)), unit: 'м' },
        { label: 'Высота на севере', value: Number((100.3 + ground(0, 18)).toFixed(2)), unit: 'м' },
        { label: 'Расстояние', value: 28, unit: 'м' },
      ]
    },
    answer: ({ model, environment }) => {
      const ground = plotRelief(environment.site.slope, model.params.width)
      const difference = ground(0, 18) - ground(0, -10)
      const value = (difference / 28) * 100
      return {
        value,
        unit: '%',
        tolerance: 0.2,
        solution: `Перепад ${formatFixed(difference, 2)} м. ${formatFixed(difference, 2)} ÷ 28 × 100 ≈ ${formatNumber(value, 1)} %. В градусах это ${formatNumber(environment.site.slope, 1)}°.`,
      }
    },
  },
  {
    type: 'parameter',
    id: 'balance',
    title: 'Меньше рейсов грузовика',
    intro: `Под дом нужна площадка ${LENGTH} × ${DEPTH} м. Обратно в насыпь годится 80 % вынутой земли. Остальные 20 % — корни и мусор, их считаем отдельно. Подберите высоту площадки, чтобы годной земли хватило на насыпь: лишней или недостающей должно быть не больше ${TOLERANCE} м³.`,
    controls: [
      {
        id: 'offset',
        label: 'Площадка выше середины склона',
        unit: 'м',
        min: -0.6,
        max: 0.6,
        step: 0.05,
        initial: 0.4,
      },
      { id: 'slope', label: 'Уклон участка', unit: '°', min: 1, max: 12, step: 1, initial: 6 },
    ],
    compute: ({ offset = 0.4, slope = 6 }) => {
      const { cut, fill } = cutAndFill(slope, offset, DEPTH, LENGTH)
      const surplus = cut * REUSABLE - fill
      const solved = Math.abs(surplus) <= TOLERANCE
      return {
        outputs: [
          {
            label: 'Срезка',
            value: cut,
            unit: 'м³',
            digits: 0,
            formula: 'площадь треугольника × длина площадки',
          },
          {
            label: 'Насыпь',
            value: fill,
            unit: 'м³',
            digits: 0,
            formula: 'площадь треугольника × длина площадки',
          },
          {
            label: surplus >= 0 ? 'Лишняя годная земля' : 'Не хватает годной земли',
            value: Math.abs(surplus),
            unit: 'м³',
            digits: 0,
            formula: '|0,8 × срезка − насыпь|',
          },
          {
            label: 'В насыпь не годится',
            value: cut * (1 - REUSABLE),
            unit: 'м³',
            digits: 0,
            formula: '0,2 × срезка',
          },
        ],
        solved,
        feedback: solved
          ? 'Баланс найден: годной земли почти столько, сколько нужно насыпи. Но рейсы остались: негодную часть всё равно придётся вывезти или разместить отдельно. Увеличьте уклон и посмотрите, как растут все объёмы.'
          : surplus > 0
            ? 'Годной земли слишком много, лишнюю придётся вывозить. Поднимите площадку.'
            : 'На насыпь не хватает годной земли, её придётся привозить. Опустите площадку.',
      }
    },
    view: { ...PROFILE, overlays: ['balanced'] },
    limits:
      'Считаем ровный склон без откосов, разрыхления и усадки. Доля 80 % и допуск 6 м³ учебные. Сцена показывает уклон вашего участка, а не ползунка.',
  },
  {
    type: 'choice',
    id: 'platform-kind',
    title: 'Как поставить дом на склон?',
    intro:
      'Участок с уклоном, под травой плотный природный грунт. Экскаваторщик предлагает срезать верх и столкнуть землю вниз: «Утрамбуем гусеницами, и нормально». Что ответить?',
    options: [
      {
        id: 'push',
        label: 'Согласиться: землю не нужно ни покупать, ни вывозить',
        verdict: 'bad',
        explanation:
          'Идея баланса хорошая, исполнение опасное. Гусеницы уплотняют только верх, а половина дома окажется на рыхлой земле. Она осядет сильнее другой половины.',
        view: { ...PROFILE, overlays: ['balanced'] },
      },
      {
        id: 'cut',
        label: 'Обсудить с конструктором площадку целиком в срезке, землю пустить под сад',
        verdict: 'good',
        explanation:
          'Весь дом стоит на нетронутом грунте, осадка равномернее. Цена — больше земли и стенка с верхней стороны, её тоже надо рассчитать. Объёмы видны на схеме.',
        view: { ...PROFILE, overlays: ['cut-only'] },
      },
      {
        id: 'fill',
        label: 'Поднять всё насыпью, чтобы ничего не копать',
        verdict: 'acceptable',
        explanation:
          'Так делают, когда мешает вода или дорога выше участка. Но насыпь получается высокой: нужны подходящий грунт, уплотнение слоями с проверкой и расчёт осадки.',
        view: { ...PROFILE, overlays: ['fill-only'] },
      },
    ],
    limits: 'Решение для настоящего склона принимают геотехник и конструктор по исследованию участка.',
  },
]
