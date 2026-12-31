import type { Substage } from '@/domain/education'

const CUT = { axis: 'x', position: 7.4 } as const

export const substages: Substage[] = [
  {
    id: 'water-path',
    title: 'Куда уходит дождь',
    purpose: 'Увидеть три пути воды: по поверхности, в грунт и обратно в воздух.',
    inputs: ['Топографическая съёмка', 'Состав верхнего слоя грунта'],
    materials: [],
    tools: ['optical-level'],
    equipment: [],
    people: ['Геодезист', 'Инженер по водоотведению'],
    visualChange:
      'Пустой участок разрезан. Стрелки показывают дождь, сток вниз по уклону, впитывание и испарение.',
    doneWhen: [
      'Известно, откуда вода приходит на участок и где уходит',
      'Отмечены места, где вода стоит после дождя',
    ],
    commonMistakes: [
      {
        mistake: 'Осмотреть участок только сухим летом',
        consequence: 'Ложбина, по которой зимой идёт вода, выглядит как удобная ровная площадка.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain', 'soil'],
      section: CUT,
      camera: { target: { x: 7.4, y: -1.5, z: 4 }, alpha: -0.2, beta: 1.25, radius: 41 },
      overlays: ['water-path'],
    },
  },
  {
    id: 'water-table',
    title: 'Уровень воды под землёй',
    purpose: 'Узнать самое высокое положение воды, а не то, которое попалось в день бурения.',
    inputs: ['Скважины', 'Замеры в сухой и мокрый сезон'],
    materials: [],
    tools: ['drilling-rig', 'tape-measure'],
    equipment: ['Наблюдательная труба в скважине'],
    people: ['Инженер-геолог', 'Гидрогеолог'],
    visualChange:
      'На разрезе две синие линии: обычный уровень и уровень после дождей. Рядом труба для замеров.',
    doneWhen: ['Есть замеры минимум в двух сезонах', 'В отчёте указан расчётный высокий уровень'],
    commonMistakes: [
      {
        mistake: 'Записать «вода не встречена» и забыть',
        consequence:
          'Скважина могла быть короткой, августовской или только что пробурённой. Зимой вода окажется в котловане.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain', 'soil', 'water'],
      section: CUT,
      camera: { target: { x: 7.4, y: -4, z: 4 }, alpha: -0.05, beta: 1.45, radius: 42 },
      overlays: ['water-table'],
    },
  },
  {
    id: 'high-water',
    title: 'Когда вода выталкивает',
    purpose: 'Понять, почему пустой бак или бассейн может подняться из земли.',
    inputs: ['Высокий уровень воды', 'Вес конструкции'],
    materials: ['ready-mix-concrete', 'drainage-pipe'],
    tools: [],
    equipment: ['Насос для понижения воды'],
    people: ['Инженер-конструктор', 'Геотехник'],
    visualChange:
      'Чаша бассейна разрезана. Вода в грунте выше дна и давит вверх. Вниз тянет вес бетона и воды в бассейне: слейте её, и останется только бетон.',
    doneWhen: ['Конструктор сравнил вес и выталкивающую силу', 'Записано, когда чашу нельзя опорожнять'],
    commonMistakes: [
      {
        mistake: 'Слить бассейн зимой для ремонта, не проверив воду вокруг',
        consequence: 'Пустая чаша легче вытесненной воды: она всплывает и рвёт трубы.',
      },
    ],
    view: {
      at: 'complete',
      params: { pool: true },
      layers: ['terrain', 'soil', 'landscape'],
      section: { axis: 'x', position: 5.5 },
      camera: { target: { x: 5.5, y: -1.2, z: -6.6 }, alpha: -0.18, beta: 1.36, radius: 11 },
      overlays: ['high-water'],
    },
  },
  {
    id: 'runoff',
    title: 'Чужая вода со склона',
    purpose: 'Перехватить сток до стены дома и провести его в обход.',
    inputs: ['Карта водосбора выше участка', 'Безопасное место выпуска'],
    materials: ['drainage-pipe', 'crushed-stone', 'geotextile'],
    tools: ['excavator', 'laser-level'],
    equipment: ['eq-excavator'],
    people: ['Инженер по водоотведению', 'Ландшафтный архитектор'],
    visualChange:
      'Готовый дом с северной стороны: вода идёт сверху, голубая канава ловит её и уводит по бокам.',
    doneWhen: [
      'Канава имеет уклон к выпуску',
      'Вода не направлена к соседу',
      'Земля у стен наклонена от дома',
    ],
    commonMistakes: [
      {
        mistake: 'Считать только дождь, который падает на свой участок',
        consequence: 'К северной стене придёт вода со всего склона, и дренаж вокруг дома не справится.',
      },
    ],
    view: {
      at: 'complete',
      layers: ['terrain', 'soil', 'walls', 'roof', 'facade', 'openings', 'frame', 'slab', 'landscape'],
      ghost: ['landscape'],
      camera: { target: { x: 7.5, y: 0, z: 5.5 }, alpha: 1.2, beta: 0.82, radius: 46 },
      overlays: ['runoff'],
    },
  },
  {
    id: 'flood',
    title: 'Паводок и высота пола',
    purpose: 'Сравнить уровни редкой и частой воды с отметкой пола и электрики.',
    inputs: ['Официальная карта паводков', 'Отметки участка'],
    materials: [],
    tools: ['total-station'],
    equipment: [],
    people: ['Гидролог', 'Архитектор', 'Инженер-электрик'],
    visualChange: 'Вокруг дома три синих контура разной высоты. Красная линия на стене — чистый пол.',
    doneWhen: ['Известны глубина и скорость воды для редких паводков', 'Пол и щит выше принятого уровня'],
    commonMistakes: [
      {
        mistake: 'Думать, что «раз в 100 лет» наступит через сто лет',
        consequence: 'Это вероятность около 1 % каждый год. Два таких паводка могут прийти подряд.',
      },
    ],
    view: {
      at: 'complete',
      layers: ['terrain', 'soil', 'walls', 'facade', 'openings', 'roof', 'frame', 'slab', 'landscape'],
      ghost: ['landscape'],
      camera: { target: { x: 8.5, y: 0.6, z: 6 }, alpha: 0.95, beta: 1.25, radius: 25 },
      overlays: ['flood'],
    },
  },
  {
    id: 'landslide',
    title: 'Как сползает склон',
    purpose: 'Понять, что держит склон и какие действия на стройке отнимают эту опору.',
    inputs: ['Карта оползней', 'Осмотр склона геологом'],
    materials: [],
    tools: ['drilling-rig'],
    equipment: ['Инклинометр в скважине'],
    people: ['Инженер-геолог', 'Геотехник'],
    visualChange: 'Отдельный разрез склона: светлая масса лежит на красной поверхности скольжения.',
    doneWhen: [
      'Геолог осмотрел склон выше и ниже участка',
      'Устойчивость посчитана до, во время и после стройки',
    ],
    commonMistakes: [
      {
        mistake: 'Срезать низ склона, чтобы получить ровную площадку',
        consequence: 'Нижняя часть подпирала верхнюю. Без неё склон может двинуться вместе с домом.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: [],
      camera: { target: { x: 9.5, y: 2.6, z: 2 }, alpha: -1.45, beta: 1.36, radius: 30 },
      overlays: ['landslide'],
    },
  },
  {
    id: 'erosion',
    title: 'Эрозия после расчистки',
    purpose: 'Увидеть, что происходит с землёй, когда с неё сняли растения.',
    inputs: ['Снятый растительный слой', 'Прогноз дождей'],
    materials: ['geotextile', 'plant'],
    tools: ['excavator'],
    equipment: ['Временные барьеры для наносов'],
    people: ['Прораб', 'Ландшафтный архитектор'],
    visualChange:
      'На голой площадке появились тёмные промоины, внизу лежит смытый грунт. На траве справа их нет.',
    doneWhen: ['Оголена только нужная часть участка', 'Отвалы укрыты', 'Поток разбит на короткие участки'],
    commonMistakes: [
      {
        mistake: 'Расчистить весь участок осенью, а стройку начать весной',
        consequence: 'Зимние ливни унесут плодородный слой к соседу и в ливневую канализацию.',
      },
    ],
    view: {
      at: { operation: 'earth.topsoil' },
      layers: ['terrain', 'soil', 'earthworks'],
      camera: { target: { x: 10, y: -0.6, z: 2 }, alpha: -1.25, beta: 0.8, radius: 38 },
      overlays: ['erosion'],
    },
  },
  {
    id: 'climate-year',
    title: 'Год на одном графике',
    purpose: 'Найти в климате участка время ливней, жары и окна для работ.',
    inputs: ['Помесячные данные о температуре и дожде'],
    materials: [],
    tools: ['anemometer'],
    equipment: [],
    people: ['Архитектор', 'Прораб'],
    visualChange:
      'Столбики показывают дождь по месяцам, оранжевая линия — среднюю температуру. График меняется вместе с климатом.',
    doneWhen: ['Выбраны месяцы для земляных работ', 'Перегрев и ливни учтены в проекте'],
    commonMistakes: [
      {
        mistake: 'Смотреть только годовую сумму осадков',
        consequence: 'Небольшая сумма за год может выпасть несколькими сильными ливнями.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: [],
      camera: { target: { x: 7.6, y: 3, z: 0 }, alpha: -1.54, beta: 1.42, radius: 24 },
      overlays: ['climate-year'],
    },
  },
]
