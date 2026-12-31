import type { SceneContext, StageTask, StageView } from '@/domain/education'
import { blockedDepth, NORMAL_DEPTH, overflowHead, WATER_LIMIT } from './water'

const detailView = (overlay: string, x: number, y: number, radius: number): StageView => ({
  at: 'empty-plot',
  layers: [],
  camera: { target: { x, y, z: 0.5 }, alpha: -1.5, beta: 1.4, radius },
  overlays: [overlay],
})

const text = (value: number, digits = 1) => value.toFixed(digits).replace('.', ',')
const SAG = 20
const rain = ({ model, environment }: SceneContext) => {
  const depth = environment.climate.monthlyPrecipitation[0] ?? 0
  return { depth, area: model.metrics.roofArea, litres: depth * model.metrics.roofArea }
}
const WET_VIEW: StageView = {
  at: { operation: 'roof.insulation' },
  layers: ['foundation', 'frame', 'slab', 'walls', 'roof', 'insulation', 'waterproofing'],
  camera: { target: { x: 7.5, y: 3.4, z: 4.8 }, alpha: -1.2, beta: 0.95, radius: 22 },
}

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'real-fall',
    title: 'Уклон, который останется после прогиба',
    intro: `Плита со временем прогибается. Возьмём учебный прогиб ${SAG} мм между высокой точкой и воронкой. Добейтесь, чтобы после него осталось не меньше 1,25 %, а стяжка в толстом месте не превысила 16 см.`,
    controls: [
      { id: 'slope', label: 'Уклон по проекту', unit: '%', min: 0.5, max: 3, step: 0.25, initial: 1 },
      { id: 'distance', label: 'Путь воды до воронки', unit: 'м', min: 3, max: 9, step: 1, initial: 8 },
    ],
    compute: ({ slope = 1, distance = 8 }) => {
      const rest = slope - (SAG / 1000 / distance) * 100
      const thick = 3 + slope * distance
      const solved = rest >= 1.25 && thick <= 16
      return {
        outputs: [
          {
            label: 'Уклон после прогиба',
            value: rest,
            unit: '%',
            digits: 2,
            formula: 'уклон − прогиб ÷ путь × 100',
          },
          {
            label: 'Стяжка в высокой точке',
            value: thick,
            unit: 'см',
            digits: 1,
            formula: '3 см + уклон × путь',
          },
        ],
        solved,
        feedback: solved
          ? 'Готово. Вода уйдёт и после прогиба, а плита не несёт лишнюю стяжку.'
          : rest < 1.25
            ? 'После прогиба почти плоско, появятся лужи. Увеличьте уклон.'
            : 'Уклон хорош, но стяжка слишком толстая и тяжёлая. Сократите путь: поставьте больше воронок или уменьшите уклон.',
      }
    },
    view: {
      at: { operation: 'roof.falls' },
      layers: ['frame', 'slab', 'walls', 'roof'],
      highlight: ['roof.drains'],
      camera: { target: { x: 7.5, y: 3.3, z: 4.8 }, alpha: -1.4, beta: 0.72, radius: 22 },
      overlays: ['water-flow'],
    },
    limits:
      'Порог 1,25 % (1:80) взят из британского руководства. Прогиб, 16 см и линейная формула учебные: прогиб считает конструктор.',
  },
  {
    type: 'order',
    id: 'warm-roof',
    title: 'Соберите тёплую кровлю',
    intro: 'Расставьте слои снизу вверх, от плиты к небу.',
    items: [
      { id: 'slab', label: 'Железобетонная плита', why: 'Несёт все слои и остаётся в тепле.' },
      { id: 'screed', label: 'Стяжка с уклоном', why: 'Задаёт путь воды для всех слоёв сверху.' },
      { id: 'vapour', label: 'Пароизоляция', why: 'Останавливает влажный воздух до холодной зоны.' },
      { id: 'insulation', label: 'Утеплитель', why: 'Лежит между паром снизу и дождём сверху.' },
      {
        id: 'membrane',
        label: 'Гидроизоляционный ковёр',
        why: 'Закрывает утеплитель от дождя и поднимается на парапет.',
      },
      { id: 'textile', label: 'Геотекстиль', why: 'Не даёт камням продавить ковёр.' },
      { id: 'gravel', label: 'Гравий', why: 'Защищает от солнца и прижимает слои к плите.' },
    ],
    limits: 'В инверсионной кровле порядок другой: ковёр лежит под утеплителем.',
  },
  {
    type: 'calculation',
    id: 'january-rain',
    title: 'Сколько воды примет крыша в январе?',
    intro:
      'Один миллиметр дождя на квадратный метр равен одному литру. Посчитайте, сколько литров уйдёт через воронки за средний январь.',
    givens: (context) => {
      const { depth, area } = rain(context)
      return [
        { label: 'Осадки в январе для выбранного климата', value: depth, unit: 'мм' },
        { label: 'Площадь крыши', value: Number(area.toFixed(1)), unit: 'м²' },
      ]
    },
    answer: (context) => {
      const { depth, area, litres } = rain(context)
      return {
        value: litres,
        unit: 'л',
        tolerance: Math.max(20, litres * 0.01),
        solution: `${depth} × ${text(area)} = ${text(litres, 0)} л, или ${text(litres / 1000)} м³. Это месячная сумма. Диаметр труб подбирают по самому сильному короткому ливню.`,
      }
    },
    limits: 'Испарение и вода, оставшаяся в гравии, не учтены.',
  },
  {
    type: 'choice',
    id: 'wet-boards',
    title: 'Ночью прошёл дождь',
    intro:
      'Минеральная вата уже лежала на пароизоляции, ковра ещё не было. Утром плиты тяжёлые. Кровельщики готовы варить ковёр. Ваше решение?',
    options: [
      {
        id: 'cover',
        label: 'Закрыть ковром: летом всё высохнет',
        verdict: 'bad',
        explanation:
          'Снизу пароизоляция, сверху ковёр. Воде некуда деться. Она ухудшит утепление, а на солнце давление пара вздует ковёр пузырями.',
        view: { ...WET_VIEW, at: { operation: 'roof.membrane' } },
      },
      {
        id: 'remove',
        label: 'Снять мокрые плиты, высушить основание и заменить их',
        verdict: 'good',
        explanation:
          'Замена видна в смете один раз. Дальше укладывайте столько, сколько успеете закрыть до вечера.',
        view: { ...WET_VIEW, at: { operation: 'roof.vapour' } },
      },
      {
        id: 'wait',
        label: 'Подождать два солнечных дня и измерить влажность',
        verdict: 'acceptable',
        explanation:
          'Годится только при измерении внутри плит и у основания. Сверху вата высохнет быстро, а внизу вода останется на плёнке.',
        view: WET_VIEW,
      },
    ],
    limits:
      'Можно ли сохранить материал, решают производитель и технадзор после измерений. На модели лежит XPS: он почти не впитывает воду, в задаче речь о вате.',
  },
  {
    type: 'parameter',
    id: 'overflow-height',
    title: 'На какой высоте прорезать запасной слив?',
    intro: `Возьмём одну чашу крыши: воронка в ней забита, идёт ливень. Все сливы стоят в этой же чаше на одной высоте, и меряем её от самой низкой точки ковра. Конструктор разрешил не больше ${WATER_LIMIT} кг воды на квадратный метр. В обычный ливень у чистой воронки стоит ${NORMAL_DEPTH} мм. Найдите высоту и число сливов.`,
    controls: [
      {
        id: 'sill',
        label: 'Низ слива над низшей точкой',
        unit: 'мм',
        min: 10,
        max: 150,
        step: 10,
        initial: 120,
      },
      { id: 'count', label: 'Число сливов', unit: '', min: 1, max: 3, step: 1, initial: 1 },
    ],
    compute: ({ sill = 120, count = 1 }) => {
      const depth = blockedDepth(sill, count)
      const early = sill <= NORMAL_DEPTH
      const heavy = depth > WATER_LIMIT
      return {
        outputs: [
          {
            label: 'Слой воды над порогом слива',
            value: overflowHead(count),
            unit: 'мм',
            digits: 0,
            formula: 'учебные 60 мм ÷ число сливов в степени ⅔',
          },
          {
            label: 'Самое глубокое место',
            value: depth,
            unit: 'мм',
            digits: 0,
            formula: 'низ слива + слой над порогом',
          },
          {
            label: 'Вес воды там',
            value: depth,
            unit: 'кг/м²',
            digits: 0,
            formula: '1 мм воды на 1 м² весит 1 кг',
          },
        ],
        solved: !early && !heavy,
        feedback: early
          ? 'Слив потечёт в каждый сильный дождь. Он перестанет предупреждать о засоре.'
          : heavy
            ? 'Воды больше, чем разрешил конструктор. Опустите слив или добавьте ещё один.'
            : 'Хорошо. В обычный дождь слив сухой, а при засоре вода уйдёт раньше опасного веса.',
      }
    },
    view: detailView('overflow', 7.2, 1.8, 21),
    limits:
      'Все числа придуманы. Сливы за гребнем уклона этой чаше не помогут: у каждой должен быть свой выход. Настоящие сливы считают по местному ливню, площади крыши и форме отверстия.',
  },
  {
    type: 'sort',
    id: 'roof-visitors',
    title: 'До ковра или после?',
    intro: 'На крышу хотят сразу пять бригад. Кто работает до гидроизоляции, а кто ждёт её приёмки?',
    buckets: [
      { id: 'before', label: 'До ковра' },
      { id: 'after', label: 'После приёмки' },
    ],
    items: [
      {
        id: 'pipes',
        label: 'Вывести трубы от солнечного бака',
        bucketId: 'before',
        why: 'Тогда ковёр сразу поднимут на манжеты.',
      },
      {
        id: 'plinths',
        label: 'Отлить тумбы под раму',
        bucketId: 'before',
        why: 'Ковёр заведут на тумбу, и болты останутся сухими.',
      },
      {
        id: 'frame',
        label: 'Прикрутить раму к готовым тумбам',
        bucketId: 'after',
        why: 'Болты входят в тумбу выше воды. Под ноги кладут защитные щиты.',
      },
      {
        id: 'gravel',
        label: 'Рассыпать гравий',
        bucketId: 'after',
        why: 'Под гравием шов уже не осмотришь.',
      },
      {
        id: 'cable',
        label: 'Поставить гильзу для кабеля панелей',
        bucketId: 'before',
        why: 'Поздняя дыра под кабель — частая причина спора, чья это течь.',
      },
    ],
  },
  {
    type: 'choice',
    id: 'stain',
    title: 'Пятно на потолке спальни',
    intro:
      'После первого осеннего ливня на потолке пятно. Крыша сделана три года назад, сверху гравий. С чего начать?',
    options: [
      {
        id: 'patch',
        label: 'Снять гравий над пятном и наклеить заплатку',
        verdict: 'bad',
        explanation: 'Дыра редко прямо над пятном. Заплатка закроет целое место, а вода пойдёт дальше.',
        view: detailView('leak', 5.6, 1.6, 17),
      },
      {
        id: 'trace',
        label: 'Осмотреть края, трубы и воронки выше по уклону',
        verdict: 'good',
        explanation:
          'Начинают со слабых мест. Потом проверяют участки по одному и записывают, когда пятно ответило.',
        view: detailView('leak', 5.6, 1.6, 17),
      },
      {
        id: 'flood',
        label: 'Закрыть воронки и залить всю крышу водой на сутки',
        verdict: 'bad',
        explanation:
          'Если дыра есть, вы нальёте воду в утеплитель и комнату. А выдержит ли плита, знает только конструктор.',
        view: detailView('overflow', 7.2, 1.8, 21),
      },
    ],
    limits:
      'Пятно бывает и от трубы, и от конденсата. Если оно растёт в сухую погоду, крыша может быть ни при чём.',
  },
]
