import type { SceneContext, StageTask, StageView } from '@/domain/education'

const FRAME: StageView = {
  at: { operation: 'slab.strip' },
  layers: ['foundation', 'frame', 'slab'],
  camera: { target: { x: 7.5, y: 1.2, z: 3.5 }, alpha: -1.3, beta: 1.28, radius: 26 },
}
const text = (value: number, digits = 1) => value.toFixed(digits).replace('.', ',')

const bayArea = ({ model }: SceneContext) =>
  ((model.params.length - 0.3) / 3) * ((model.params.width - 0.3) / 2)
/** Teaching loads, kN/m2: 0.2 m of concrete and everything that lies on it. */
const SLAB = 5
const LAYERS_AND_PEOPLE = 3

export const tasks: StageTask[] = [
  {
    type: 'order',
    id: 'path-order',
    title: 'Проводите вес до земли',
    intro: 'На крыше стоит бак с водой. По каким частям дома его вес дойдёт до грунта?',
    items: [
      { id: 'slab', label: 'Плита крыши', why: 'Она первая принимает вес и гнётся между балками.' },
      { id: 'beam', label: 'Балка', why: 'Собирает нагрузку с полосы плиты и везёт её вбок, к опорам.' },
      { id: 'column', label: 'Колонна', why: 'Поворачивает силу вниз. Здесь бетон в основном сжат.' },
      {
        id: 'raft',
        label: 'Фундаментная плита',
        why: 'Делает маленький след колонны большим, чтобы грунт не продавился.',
      },
      {
        id: 'soil',
        label: 'Грунт',
        why: 'Последняя опора. Он тоже сжимается, поэтому осадку считают заранее.',
      },
    ],
  },
  {
    type: 'calculation',
    id: 'column-load',
    title: 'Сколько приходится на среднюю колонну?',
    intro:
      'Возьмите участок крыши, который ближе всего к средней колонне, и умножьте на вес одного квадратного метра.',
    givens: (context) => [
      { label: 'Доля крыши у колонны', value: bayArea(context), unit: 'м²' },
      { label: 'Бетонная плита 0,2 м', value: SLAB, unit: 'кН/м²' },
      { label: 'Слои крыши и люди (учебное)', value: LAYERS_AND_PEOPLE, unit: 'кН/м²' },
    ],
    answer: (context) => {
      const area = bayArea(context)
      const value = area * (SLAB + LAYERS_AND_PEOPLE)
      return {
        value,
        unit: 'кН',
        tolerance: value * 0.03,
        solution: `${text(area)} м² × (${SLAB} + ${LAYERS_AND_PEOPLE}) кН/м² = ${text(value, 0)} кН. Это вес примерно ${text(value / 9.81, 0)} тонн: полтора десятка легковых машин на одной колонне.`,
      }
    },
    limits:
      'Без балок, стен, коэффициентов запаса и того, что непрерывная плита распределяет вес неравномерно.',
  },
  {
    type: 'parameter',
    id: 'span-height',
    title: 'Комната без колонны',
    intro:
      'Семья просит пролёт не меньше 6 м. Архитектор даёт балке не больше 55 см высоты. Подберите пролёт и высоту так, чтобы прогиб был не больше учебного предела — 1/300 пролёта.',
    controls: [
      { id: 'span', label: 'Пролёт балки', unit: 'м', min: 3, max: 9, step: 0.5, initial: 7.5 },
      { id: 'height', label: 'Высота балки', unit: 'м', min: 0.25, max: 0.8, step: 0.05, initial: 0.35 },
    ],
    compute: ({ span = 7.5, height = 0.35 }) => {
      const breadth = 0.3
      const load = 25 + breadth * height * 25
      const inertia = (breadth * height ** 3) / 12
      const moment = (load * span ** 2) / 8
      const sag = ((5 * load * span ** 4) / (384 * 10e6 * inertia)) * 1000
      const limit = (span * 1000) / 300
      const stiff = sag <= limit
      const solved = span >= 6 && height <= 0.5501 && stiff
      return {
        outputs: [
          { label: 'Изгибающий момент', value: moment, unit: 'кН·м', digits: 0, formula: 'M = w × L² ÷ 8' },
          { label: 'Прогиб', value: sag, unit: 'мм', digits: 1, formula: 'δ = 5 × w × L⁴ ÷ (384 × E × I)' },
          { label: 'Учебный предел', value: limit, unit: 'мм', digits: 1, formula: 'L ÷ 300' },
          {
            label: 'Бетон на балку',
            value: breadth * height * span,
            unit: 'м³',
            digits: 2,
            formula: 'ширина 0,3 × высота × пролёт',
          },
        ],
        solved,
        feedback: solved
          ? 'Компромисс найден. Заметьте: высота спасает быстрее всего, потому что входит в жёсткость в третьей степени.'
          : span < 6
            ? `Комната уже, чем просили: нужно не меньше 6 м. ${stiff ? 'Прогиб пока в пределе' : 'И даже при таком пролёте прогиб больше предела: балке не хватает высоты'}${height > 0.5501 ? ', но балка выше 55 см' : ''}.`
            : height > 0.5501
              ? stiff
                ? 'Балка жёсткая, но выше 55 см. Убавьте высоту. Если прогиб выйдет за предел, уменьшите пролёт, но не ниже 6 м.'
                : 'И высоко, и всё ещё мягко. Начните с пролёта.'
              : 'Прогиб слишком большой. Уменьшите пролёт или добавьте высоты.',
      }
    },
    view: {
      at: 'empty-plot',
      layers: [],
      camera: { target: { x: 3.6, y: 2.3, z: 0.3 }, alpha: -1.5, beta: 1.45, radius: 14.5 },
      overlays: ['spans'],
    },
    limits:
      'Балка на двух свободных опорах, нагрузка 25 кН/м плюс свой вес. Жёсткость E = 10 ГПа и предел L/300 учебные: бетон трескается и со временем ползёт. Прочность, арматуру и сейсмику считает конструктор.',
  },
  {
    type: 'choice',
    id: 'remove-column',
    title: 'Колонна мешает дивану',
    intro:
      'Каркас уже стоит. Владелец просит убрать колонну на границе гостиной и коридора. Что ответит хороший конструктор?',
    options: [
      {
        id: 'cut',
        label: 'Срезать: соседние колонны с запасом',
        verdict: 'bad',
        explanation:
          'Колонны, может быть, и выдержат. Но балка внезапно получит двойной пролёт, а над срезанной опорой сталь лежит сверху, хотя растянется низ.',
        view: { ...FRAME, highlight: ['column.B2'] },
      },
      {
        id: 'design',
        label: 'Оставить и поискать место для мебели или стены',
        verdict: 'good',
        explanation:
          'Самая дешёвая прочность — та, что уже построена. Колонну можно спрятать в стеллаж, перегородку или кухонный остров.',
        view: { ...FRAME, highlight: ['column.B2', 'beam.2'] },
      },
      {
        id: 'steel',
        label: 'Рассчитать усиление и временные опоры',
        verdict: 'acceptable',
        explanation:
          'Иногда возможно. Но усилить придётся балку, соседние колонны и, возможно, фундамент, а сейсмическую схему считать заново.',
        view: { ...FRAME, highlight: ['column.A2', 'column.C2', 'beam.2'] },
      },
    ],
  },
]
