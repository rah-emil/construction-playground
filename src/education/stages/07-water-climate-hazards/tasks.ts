import type { StageTask, StageView } from '@/domain/education'

const HOUSE: StageView = {
  at: 'complete',
  layers: ['terrain', 'walls', 'roof', 'facade', 'openings', 'frame', 'slab'],
  camera: { target: { x: 7.5, y: 0, z: 5.5 }, alpha: 1.2, beta: 0.82, radius: 46 },
}
const text = (value: number, digits = 1) => value.toFixed(digits).replace('.', ',')

// Teaching pool: the same outer size as the pool of the model, m.
const INNER = { length: 7, width: 3.5, depth: 1.5 }

export const tasks: StageTask[] = [
  {
    type: 'choice',
    id: 'runoff-choice',
    title: 'К северной стене идёт вода со склона',
    intro:
      'После сильного дождя вдоль северной стены стоит вода. Она пришла сверху, с чужой земли. С чего начать?',
    options: [
      {
        id: 'membrane',
        label: 'Нанести на стену ещё один слой гидроизоляции',
        verdict: 'acceptable',
        explanation:
          'Гидроизоляция нужна, но она последняя линия обороны. Вода продолжит стоять у стены и найдёт слабое место у ввода трубы или порога.',
        view: { ...HOUSE, highlight: ['wall.north.*'] },
      },
      {
        id: 'intercept',
        label: 'Поймать воду выше дома и увести в обход',
        verdict: 'good',
        explanation:
          'Причина устранена раньше, чем вода коснулась дома. Канаве нужны уклон и законное место выпуска, поэтому её рисуют по съёмке, а не на глаз.',
        view: { ...HOUSE, overlays: ['runoff'] },
      },
      {
        id: 'neighbour',
        label: 'Поднять забор-стенку и развернуть поток к соседу',
        verdict: 'bad',
        explanation:
          'Вода станет чужой проблемой и вашим спором. К тому же глухая стенка держит воду, как плотина, и сама может опрокинуться.',
        view: { ...HOUSE, highlight: ['landscape.fence'], layers: [...HOUSE.layers!, 'landscape'] },
      },
    ],
    limits: 'Размер канавы и выпуск считает инженер по площади водосбора и расчётному ливню.',
  },
  {
    type: 'calculation',
    id: 'roof-rain',
    title: 'Сколько воды соберёт крыша?',
    intro:
      'Один миллиметр дождя на одном квадратном метре — это один литр. Посчитайте, сколько кубометров упадёт на крышу за самый дождливый месяц.',
    givens: ({ model, environment }) => [
      { label: 'Площадь крыши', value: model.metrics.roofArea, unit: 'м²' },
      { label: 'Дождь за месяц', value: Math.max(...environment.climate.monthlyPrecipitation), unit: 'мм' },
    ],
    answer: ({ model, environment }) => {
      const area = model.metrics.roofArea
      const rain = Math.max(...environment.climate.monthlyPrecipitation)
      const value = (area * rain) / 1000
      return {
        value,
        unit: 'м³',
        tolerance: Math.max(0.3, value * 0.04),
        solution: `${text(area)} м² × ${text(rain, 0)} мм = ${text(area * rain, 0)} л = ${text(value)} м³. Всю эту воду воронки должны собрать, а участок — принять или отвести.`,
      }
    },
    limits: 'Для подбора труб нужна сила короткого ливня в литрах в секунду, а не сумма за месяц.',
  },
  {
    type: 'parameter',
    id: 'floating-pool',
    title: 'Не дайте бассейну всплыть',
    intro:
      'Вода в грунте стоит на 1,2 м выше низа чаши. Найдите решение, при котором вес хотя бы на 10 % больше выталкивающей силы, а бетона уходит не больше 13 м³.',
    controls: [
      { id: 'wall', label: 'Толщина дна и стен', unit: 'м', min: 0.15, max: 0.4, step: 0.01, initial: 0.2 },
      { id: 'fill', label: 'Вода внутри чаши', unit: 'м', min: 0, max: 1.4, step: 0.1, initial: 0 },
    ],
    compute: ({ wall = 0.2, fill = 0 }) => {
      const outer = (INNER.length + 2 * wall) * (INNER.width + 2 * wall)
      const inner = INNER.length * INNER.width
      const concrete = outer * (INNER.depth + wall) - inner * INNER.depth
      const weight = concrete * 24 + inner * fill * 9.81
      const uplift = outer * 1.2 * 9.81
      const ratio = weight / uplift
      const solved = ratio >= 1.1 && concrete <= 13
      return {
        outputs: [
          {
            label: 'Бетон чаши',
            value: concrete,
            unit: 'м³',
            digits: 1,
            formula: 'наружный объём − внутренний',
          },
          { label: 'Вес', value: weight, unit: 'кН', digits: 0, formula: 'бетон × 24 + вода внутри × 9,81' },
          {
            label: 'Выталкивание',
            value: uplift,
            unit: 'кН',
            digits: 0,
            formula: 'площадь дна × 1,2 м × 9,81',
          },
          { label: 'Запас', value: ratio, unit: '×', digits: 2, formula: 'вес ÷ выталкивание' },
        ],
        solved,
        feedback: solved
          ? 'Чаша лежит спокойно. Вода внутри оказалась самым дешёвым грузом: поэтому зимой бассейн не сливают, пока не проверят уровень воды снаружи.'
          : ratio < 1.1
            ? 'Чаша близка к всплытию. Сделайте её тяжелее или оставьте внутри воду.'
            : 'Держится, но бетона слишком много. Попробуйте другой груз.',
      }
    },
    view: {
      at: 'complete',
      params: { pool: true },
      layers: ['terrain', 'soil', 'landscape'],
      section: { axis: 'x', position: 5.5 },
      camera: { target: { x: 5.5, y: -1.2, z: -6.6 }, alpha: -0.18, beta: 1.36, radius: 11 },
      overlays: ['high-water'],
    },
    limits:
      'Закон Архимеда настоящий, а уровень воды, размеры и запас 10 % учебные. Трение грунта, прочность дна и якоря считает конструктор.',
  },
  {
    type: 'sort',
    id: 'who-knows',
    title: 'Где искать ответ?',
    intro: 'Разложите вопросы по способу, который даст самый надёжный ответ.',
    buckets: [
      { id: 'maps', label: 'Официальные карты и архив' },
      { id: 'hole', label: 'Скважины и замеры' },
      { id: 'walk', label: 'Осмотр на месте' },
    ],
    items: [
      {
        id: 'flood',
        label: 'Попадает ли участок в зону паводка',
        bucketId: 'maps',
        why: 'Паводок приходит издалека. С участка его источник не виден.',
      },
      {
        id: 'level',
        label: 'На какой глубине вода в феврале',
        bucketId: 'hole',
        why: 'Уровень видно только в скважине, и только если измерять его в разные сезоны.',
      },
      {
        id: 'cracks',
        label: 'Есть ли дуги трещин и наклонённые деревья',
        bucketId: 'walk',
        why: 'Это следы движения склона. Их видит геолог, который обошёл землю выше и ниже участка.',
      },
      {
        id: 'sand',
        label: 'Рыхлый ли песок под водой',
        bucketId: 'hole',
        why: 'Плотность песка на глубине проверяют зондированием и образцами.',
      },
      {
        id: 'puddle',
        label: 'Где вода стоит на поверхности после ливня',
        bucketId: 'walk',
        why: 'Приезжайте сразу после дождя и сфотографируйте лужи.',
      },
    ],
  },
]
