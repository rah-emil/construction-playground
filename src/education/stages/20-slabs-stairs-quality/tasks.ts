import type { StageTask } from '@/domain/education'

const text = (value: number, digits = 1) => value.toFixed(digits).replace('.', ',')
const THICKNESS = 0.2
const DENSITY = 2.5
/** Free length in plan given by the stair task, mm. */
const PLACE = 4600

export const tasks: StageTask[] = [
  {
    type: 'calculation',
    id: 'fresh-weight',
    title: 'Сколько весит свежая плита?',
    intro:
      'В день бетонирования весь этот вес стоит на временных стойках. Перемножьте размеры плиты и умножьте на массу кубометра железобетона.',
    givens: ({ model }) => [
      { label: 'Длина плиты', value: model.params.length, unit: 'м' },
      { label: 'Ширина плиты', value: model.params.width, unit: 'м' },
      { label: 'Толщина (учебная)', value: THICKNESS, unit: 'м' },
      { label: 'Масса 1 м³ железобетона (для оценки)', value: DENSITY, unit: 'т' },
    ],
    answer: ({ model }) => {
      const volume = model.params.length * model.params.width * THICKNESS
      return {
        value: volume * DENSITY,
        unit: 'т',
        tolerance: 1,
        solution: `${text(model.params.length)} × ${text(model.params.width)} × 0,2 = ${text(volume)} м³. ${text(volume)} × 2,5 = ${text(volume * DENSITY)} т. Это десятки легковых машин на фанере. Балки, люди и насос добавят ещё, поэтому стойки считает специалист.`,
      }
    },
    limits: 'Балки ниже плиты и рабочая нагрузка не включены.',
  },
  {
    type: 'parameter',
    id: 'stair-geometry',
    title: 'Лестница, на которой не спотыкаются',
    intro:
      'Представьте второй этаж. Высота подъёма равна высоте этажа в модели, в плане есть 4,6 м. Подберите число подъёмов и проступь, чтобы выполнить все условия английского руководства и поместиться.',
    controls: [
      { id: 'risers', label: 'Число подъёмов', unit: 'шт', min: 14, max: 24, step: 1, initial: 15 },
      { id: 'going', label: 'Проступь', unit: 'мм', min: 200, max: 320, step: 10, initial: 230 },
    ],
    compute: ({ risers = 15, going = 230 }, { model }) => {
      const rise = (model.params.storeyHeight * 1000) / risers
      const step = 2 * rise + going
      const pitch = (Math.atan(rise / going) * 180) / Math.PI
      const run = (risers - 1) * going
      const riseOk = rise >= 150 && rise <= 220
      const goingOk = going >= 220 && going <= 300
      const stepOk = step >= 550 && step <= 700
      const solved = riseOk && goingOk && stepOk && pitch <= 42 && run <= PLACE
      return {
        outputs: [
          {
            label: 'Высота ступени',
            value: rise,
            unit: 'мм',
            digits: 0,
            formula: 'высота этажа / число подъёмов',
          },
          {
            label: 'Два подъёма и проступь',
            value: step,
            unit: 'мм',
            digits: 0,
            formula: '2 × подъём + проступь',
          },
          { label: 'Уклон', value: pitch, unit: '°', digits: 1, formula: 'arctg(подъём / проступь)' },
          {
            label: 'Длина в плане',
            value: run,
            unit: 'мм',
            digits: 0,
            formula: '(число подъёмов − 1) × проступь',
          },
        ],
        solved,
        feedback: solved
          ? 'Готово: лестница удобна и помещается. Теперь прибавьте место перед ней и проверьте просвет не менее 2 м: чаще всего мешает край проёма.'
          : !riseOk
            ? rise > 220
              ? 'Ступени слишком высокие. Добавьте подъёмы.'
              : 'Ступени слишком низкие: нога сбивается с шага, а лестница растягивается.'
            : !goingOk
              ? 'Проступь вне пределов 220–300 мм.'
              : pitch > 42
                ? 'Слишком круто, похоже на стремянку. Увеличьте проступь или число подъёмов.'
                : !stepOk
                  ? 'Шаг неудобный: сумма двух подъёмов и проступи должна быть от 550 до 700 мм.'
                  : 'По ступени удобно, но лестница не помещается. Уменьшите проступь или число подъёмов.',
      }
    },
    view: {
      at: { operation: 'slab.strip' },
      layers: [],
      camera: { target: { x: 7.4, y: 1.5, z: 0.5 }, alpha: -Math.PI / 2 - 0.15, beta: 1.3, radius: 10 },
      overlays: ['stairs'],
    },
    limits:
      'Пределы взяты из Approved Document K для частной лестницы в Англии. Требования Кипра проверяет архитектор. Картинка служит образцом и не меняется с ползунками.',
  },
  {
    type: 'choice',
    id: 'props-early',
    title: 'Стойки нужны на другом объекте',
    intro:
      'Плите несколько дней, ночи были холодные. Подрядчик просит забрать все стойки сегодня: «бетон уже твёрдый, по нему ходят». Результатов испытаний нет. Что ответить?',
    options: [
      {
        id: 'take-all',
        label: 'Разрешить: если по плите ходят, она держит',
        verdict: 'bad',
        explanation:
          'Люди весят намного меньше самой плиты, а её пока несут стойки. Без них слабый бетон прогнётся и потрескается, а холод ещё и замедлил набор прочности.',
        view: {
          at: { operation: 'slab.strip' },
          layers: ['foundation', 'frame', 'slab'],
          camera: { target: { x: 7.5, y: 2.2, z: 1.5 }, alpha: -Math.PI / 2 + 0.25, beta: 1.36, radius: 22 },
          overlays: ['early-strike'],
        },
      },
      {
        id: 'some',
        label: 'Отдать часть стоек, если проект допускает поэтапное снятие',
        verdict: 'acceptable',
        explanation:
          'Такие схемы есть: щиты снимают, а часть стоек остаётся на месте. Но какие именно и когда, указывает проектировщик. Выдёргивать каждую вторую на глаз нельзя.',
        view: {
          at: { operation: 'slab.cure' },
          layers: ['foundation', 'frame', 'slab', 'formwork'],
          highlight: ['props.roof-slab'],
          camera: { target: { x: 7.5, y: 1.8, z: 2.5 }, alpha: -1.35, beta: 1.46, radius: 17 },
        },
      },
      {
        id: 'verify',
        label: 'Подождать: проверить прочность и получить решение инженера',
        verdict: 'good',
        explanation:
          'Инженер оценивает прочность по образцам, которые твердели при той же температуре и влажности, что и плита, или другим назначенным методом. Образцы из тёплой лаборатории могут показать больше, чем есть в плите после холодных ночей. Аренда стоек на неделю дешевле ремонта прогнувшейся плиты.',
        view: {
          at: { operation: 'slab.cure' },
          layers: ['frame', 'slab', 'formwork'],
          camera: { target: { x: 7.5, y: 3.7, z: 2 }, alpha: -Math.PI / 2 + 0.2, beta: 1.22, radius: 23 },
          overlays: ['strength-curve'],
        },
      },
    ],
    limits: 'Модель не считает прочность по дням и температуре. Срок снятия назначает инженер.',
  },
]
