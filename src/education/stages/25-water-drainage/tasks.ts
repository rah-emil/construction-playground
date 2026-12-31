import type { StageTask, StageView } from '@/domain/education'

const SCHEME: StageView = {
  at: { operation: 'mep.sewer' },
  layers: [],
  camera: { target: { x: 7.6, y: 1.75, z: -4 }, alpha: -1.57, beta: 1.45, radius: 7.4 },
}

export const tasks: StageTask[] = [
  {
    type: 'choice',
    id: 'smell',
    title: 'Запах после отпуска',
    intro:
      'Вы вернулись через два месяца. В гостевом санузле пахнет канализацией, в главном всё хорошо. Краны сухие, труб никто не трогал. С чего начать?',
    options: [
      {
        id: 'refill',
        label: 'Пролить воду во все приборы и трап гостевого санузла',
        verdict: 'good',
        explanation:
          'Сифоном не пользовались, вода испарилась, и путь для газа открылся. Стакан воды возвращает пробку. После долгого отъезда воду сначала сливают без брызг, лейку душа опускают к трапу и не дышат над ней: в стоячей воде могли размножиться легионеллы. Если запах вернётся через день, ищут другую причину: срыв пробки или негерметичный стык.',
        view: { ...SCHEME, overlays: ['trap'] },
      },
      {
        id: 'plug',
        label: 'Заклеить вентиляционный стояк на крыше: запах идёт оттуда',
        verdict: 'bad',
        explanation:
          'Стояк выпускает газ выше крыши и впускает воздух. Без него каждый слив будет вытягивать воду уже из всех сифонов, и запах появится во всём доме.',
        view: { ...SCHEME, overlays: ['trap-dry'] },
      },
      {
        id: 'fan',
        label: 'Включить вытяжку посильнее и надолго',
        verdict: 'bad',
        explanation:
          'Вентилятор создаёт в санузле разрежение. При пустом сифоне он начнёт тянуть воздух прямо из канализации, и станет только хуже.',
        view: { ...SCHEME, overlays: ['trap-dry'] },
      },
    ],
    limits:
      'Если запах похож на газ для плиты, это уже не сифон. Не включайте и не выключайте свет и вентилятор, не зажигайте огонь. Откройте дверь и окна, если они по пути, выйдите и звоните в аварийную службу с улицы.',
  },
  {
    type: 'parameter',
    id: 'hot-wait',
    title: 'Сколько ждать горячую воду?',
    intro:
      'Пока не вытечет вся остывшая вода из трубы, горячая не придёт. Добейтесь ожидания не больше 12 секунд, но не разгоняйте воду быстрее 2 м/с: иначе труба шумит.',
    controls: [
      { id: 'length', label: 'Длина трубы', unit: 'м', min: 4, max: 20, step: 1, initial: 18 },
      { id: 'diameter', label: 'Внутренний диаметр', unit: 'мм', min: 8, max: 20, step: 1, initial: 16 },
      { id: 'flow', label: 'Расход у крана', unit: 'л/мин', min: 4, max: 12, step: 1, initial: 6 },
    ],
    compute: ({ length = 18, diameter = 16, flow = 6 }) => {
      const section = (Math.PI * (diameter / 1000) ** 2) / 4
      const litres = section * length * 1000
      const seconds = (litres / flow) * 60
      const speed = flow / 60_000 / section
      const solved = seconds <= 12 && speed <= 2
      return {
        outputs: [
          { label: 'Вода в трубе', value: litres, unit: 'л', digits: 2, formula: 'π × диаметр² ÷ 4 × длина' },
          { label: 'Ожидание', value: seconds, unit: 'с', digits: 0, formula: 'вода в трубе ÷ расход' },
          { label: 'Скорость', value: speed, unit: 'м/с', digits: 1, formula: 'расход ÷ сечение' },
        ],
        solved,
        feedback: solved
          ? 'Готово. Сильнее всего помог диаметр: он входит в объём в квадрате. Но короткая труба лучше тонкой, потому что ничего не требует взамен.'
          : speed > 2
            ? 'Вода летит слишком быстро. Возьмите трубу чуть толще или уменьшите расход.'
            : 'Ждать ещё долго. Сократите путь или уменьшите диаметр.',
      }
    },
    view: {
      at: { operation: 'mep.water' },
      layers: ['plumbing', 'partitions'],
      ghost: ['partitions'],
      highlight: ['water.hot'],
      camera: { target: { x: 4, y: 0.2, z: 6.6 }, alpha: -1.25, beta: 0.72, radius: 11.5 },
      overlays: ['hot-path'],
    },
    limits:
      'Пределы 12 с и 2 м/с выбраны для задачи. Труба сама забирает тепло, поэтому на деле ждать чуть дольше. Диаметр подбирает проектировщик и по потере давления.',
  },
  {
    type: 'calculation',
    id: 'roof-rain',
    title: 'Сколько воды принесёт ливень?',
    intro:
      'За час выпало 40 мм дождя. Сколько кубометров воды должны принять две воронки? Помните: 1 мм на 1 м² — это 1 литр.',
    givens: ({ model }) => [
      { label: 'Длина крыши', value: model.params.length, unit: 'м' },
      { label: 'Ширина крыши', value: model.params.width, unit: 'м' },
      { label: 'Дождь (учебный)', value: 40, unit: 'мм' },
    ],
    answer: ({ model }) => {
      const { length, width } = model.params
      const area = length * width
      const volume = (area * 40) / 1000
      const text = (value: number, digits = 1) => value.toFixed(digits).replace('.', ',')
      return {
        value: volume,
        unit: 'м³',
        tolerance: 0.15,
        solution: `${text(length)} × ${text(width)} = ${text(area, 0)} м². Умножаем на 40 мм: ${text(area * 40, 0)} л, то есть ${text(volume, 2)} м³. Это несколько десятков полных ванн за час, и каждая воронка принимает свою половину. Если одна забита, вода сначала скопится возле неё и только потом перельётся ко второй. Поэтому проверяют и аварийный перелив.`,
      }
    },
    limits: 'Расчётный ливень для вашего места берёт проектировщик из местных данных, здесь число условное.',
  },
]
