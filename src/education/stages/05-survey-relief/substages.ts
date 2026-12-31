import type { Substage } from '@/domain/education'

const TOP = -Math.PI / 2

export const substages: Substage[] = [
  {
    id: 'survey-points',
    title: 'Съёмка: точки с высотой',
    purpose: 'Увидеть, из чего состоит топографический план.',
    inputs: ['Документы на участок', 'Доступ на участок'],
    materials: [],
    tools: ['total-station', 'gnss-receiver'],
    equipment: [],
    people: ['Геодезист', 'Помощник с вехой'],
    visualChange: 'В середине участка тахеометр. Красные лучи идут к вехам, у каждой подписана высота.',
    doneWhen: [
      'Измерены углы, край дороги, деревья и соседние стены',
      'Точек достаточно, чтобы увидеть все изломы',
    ],
    commonMistakes: [
      {
        mistake: 'Измерить только четыре угла',
        consequence: 'Бугор или ложбина посередине исчезнут с плана и появятся во время копки.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { target: { x: 7.5, y: 0, z: 3.2 }, alpha: -1.25, beta: 0.95, radius: 60 },
      overlays: ['survey'],
    },
  },
  {
    id: 'benchmark',
    title: 'Репер и нивелир',
    purpose: 'Понять, как переносят высоту с одной точки на другую.',
    inputs: ['Точка с известной высотой'],
    materials: ['ready-mix-concrete'],
    tools: ['optical-level', 'laser-level'],
    equipment: [],
    people: ['Геодезист'],
    visualChange:
      'Горизонтальный красный луч пересекает две рейки. Отсчёты разные, потому что земля на разной высоте.',
    doneWhen: ['Посчитали перепад по двум отсчётам', 'Есть второй репер вне зоны работ'],
    commonMistakes: [
      {
        mistake: 'Поставить метку на временном заборе',
        consequence: 'Забор качнут, и все следующие высоты станут неверными, но никто этого не заметит.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { target: { x: 7, y: 0.7, z: 4.8 }, alpha: -0.12, beta: 1.38, radius: 22 },
      overlays: ['levelling'],
    },
  },
  {
    id: 'relief-shapes',
    title: 'Формы рельефа',
    purpose: 'Научиться узнавать холм, ложбину и крутой склон по рисунку линий.',
    inputs: ['Понятие горизонтали'],
    materials: [],
    tools: [],
    equipment: [],
    people: ['Геодезист', 'Архитектор'],
    visualChange: 'Отдельная учебная модель: холм с кольцами линий, ложбина с потоком и крутой край.',
    doneWhen: ['Нашли место, где дом перегородил бы путь воде'],
    commonMistakes: [
      {
        mistake: 'Перепутать ложбину с гребнем',
        consequence: 'Дом встаёт на пути воды, хотя рядом было сухое место.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { target: { x: 7, y: 1.4, z: 3.8 }, alpha: -1.35, beta: 0.62, radius: 26 },
      overlays: ['shapes'],
    },
  },
  {
    id: 'contours',
    title: 'Горизонтали нашего участка',
    purpose: 'Прочитать настоящий уклон на виде сверху и увидеть, как в него ложится дом.',
    inputs: ['Готовая съёмка'],
    materials: [],
    tools: ['total-station'],
    equipment: [],
    people: ['Архитектор'],
    visualChange: 'Вид сверху. Коричневые линии с высотами пересекают место дома.',
    doneWhen: ['Определили перепад под домом', 'Показали направление вниз'],
    commonMistakes: [
      {
        mistake: 'Нарисовать дом на плане без горизонталей',
        consequence: 'Высоту крыльца, террасы и подъезда придётся угадывать.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { target: { x: 7.5, y: -0.4, z: 3.8 }, alpha: TOP, beta: 0.12, radius: 47 },
      overlays: ['contours'],
    },
  },
  {
    id: 'slope',
    title: 'Уклон в числах',
    purpose: 'Связать градусы, проценты и сантиметры.',
    inputs: ['Две высоты и расстояние'],
    materials: [],
    tools: ['laser-level', 'tape-measure'],
    equipment: [],
    people: ['Геодезист', 'Архитектор'],
    visualChange: 'На траве лежит клин длиной 10 м. Подписаны расстояние, перепад и уклон.',
    doneWhen: ['Перевели градусы в проценты', 'Оценили перепад на длине дома'],
    commonMistakes: [
      {
        mistake: 'Считать проценты и градусы одним и тем же',
        consequence: 'Заезд на 15 % построят как 15°, и он станет почти вдвое круче.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { target: { x: 8.5, y: -0.2, z: 5.2 }, alpha: -0.15, beta: 1.25, radius: 18 },
      overlays: ['slope'],
    },
  },
  {
    id: 'cut-fill',
    title: 'Площадка: срезать и насыпать',
    purpose: 'Увидеть, откуда берут землю и куда её кладут.',
    inputs: ['Горизонтали', 'Отметка пола дома', 'Отчёт о грунте'],
    materials: ['crushed-stone', 'geotextile'],
    tools: ['laser-level', 'plate-compactor'],
    equipment: ['eq-excavator', 'eq-truck'],
    people: ['Архитектор', 'Геотехник', 'Инженер-конструктор', 'Экскаваторщик'],
    visualChange: 'Склон в профиль. Красное срезают, зелёное насыпают, дом стоит на границе между ними.',
    doneWhen: ['Объёмы посчитаны до начала работ', 'Известно, как проверят уплотнение насыпи'],
    commonMistakes: [
      {
        mistake: 'Сбросить вынутую землю вниз и поставить на неё угол дома',
        consequence: 'Рыхлая сторона осядет сильнее, и по стене пойдёт косая трещина.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { target: { x: 8, y: 5, z: 4.8 }, alpha: -0.1, beta: 1.42, radius: 24 },
      overlays: ['balanced'],
    },
  },
  {
    id: 'runoff',
    title: 'Куда пойдёт дождь',
    purpose: 'Провести воду мимо дома, пока это только линии на плане.',
    inputs: ['Горизонтали', 'Место дома'],
    materials: ['crushed-stone', 'geotextile'],
    tools: ['laser-level'],
    equipment: [],
    people: ['Архитектор', 'Инженер по водоотводу'],
    visualChange: 'Готовый дом на склоне. Синие стрелки доходят до канавы и огибают стены.',
    doneWhen: ['Для каждой стороны дома понятно, куда уходит вода', 'Поток не направлен к соседу'],
    commonMistakes: [
      {
        mistake: 'Поднять клумбу у верхней стены дома',
        consequence: 'Клумба работает как запруда, и вода стоит у фундамента.',
      },
    ],
    view: {
      at: 'complete',
      layers: [
        'terrain',
        'landscape',
        'foundation',
        'frame',
        'slab',
        'walls',
        'openings',
        'roof',
        'insulation',
        'facade',
      ],
      camera: { target: { x: 7.5, y: 0, z: 5 }, alpha: 0.9, beta: 0.85, radius: 44 },
      overlays: ['runoff'],
    },
  },
]
