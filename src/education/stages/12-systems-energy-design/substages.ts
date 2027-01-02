import type { StageView, Substage } from '@/domain/education'

/** Pipes and cables before the plaster, walls are transparent. */
const NETWORKS: StageView = {
  at: { operation: 'mep.low-current' },
  layers: [
    'foundation',
    'walls',
    'partitions',
    'frame',
    'plumbing',
    'sewer',
    'electrical',
    'ventilation',
    'hvac',
  ],
  ghost: ['walls', 'partitions', 'frame'],
  camera: { target: { x: 7.3, y: 0.8, z: 5 }, alpha: -1.05, beta: 0.78, radius: 29 },
}

export const substages: Substage[] = [
  {
    id: 'nodes',
    title: 'Собрать воду и технику вместе',
    purpose: 'Найти на плане узлы, от которых сети расходятся короткими ветками.',
    inputs: ['План с мебелью', 'Точки подключения на улице'],
    materials: [],
    tools: [],
    equipment: [],
    people: ['Инженер по сетям', 'Архитектор'],
    visualChange:
      'Стены стали прозрачными. Жёлтым выделена техническая комната, синим санузлы, бирюзовым кухня.',
    doneWhen: ['Щит, коллекторы и стояк имеют своё место', 'До дальнего крана не десятки метров трубы'],
    commonMistakes: [
      {
        mistake: 'Выбрать место для щита и коллектора в последнюю неделю',
        consequence: 'Они окажутся за шкафом, а по спальне пройдёт короб.',
      },
    ],
    view: { ...NETWORKS, overlays: ['nodes'] },
  },
  {
    id: 'priority',
    title: 'Кто не умеет поворачивать',
    purpose: 'Раздать место по порядку: сначала тем, кто не может обойти препятствие.',
    inputs: ['Уклоны канализации', 'Размеры воздуховодов', 'План балок'],
    materials: ['pvc-sewer-pipe', 'ventilation-duct', 'copper-cable'],
    tools: ['laser-level'],
    equipment: [],
    people: ['Инженер по сетям', 'Инженер-конструктор'],
    visualChange:
      'Остались канализация, воздух и кабель. Номера показывают очередь: коричневый сток первый, жёлтый кабель последний.',
    doneWhen: [
      'Уклон канализации проверен по высотам',
      'Воздуховоды не пересекают балки',
      'Проходы нанесены на чертёж плиты',
    ],
    commonMistakes: [
      {
        mistake: 'Сначала проложить кабель, потому что электрик приехал раньше',
        consequence: 'Канализация не может поднять трубу над кабелем, и кабель перекладывают.',
      },
    ],
    view: {
      ...NETWORKS,
      layers: ['foundation', 'walls', 'partitions', 'sewer', 'ventilation'],
      ghost: ['walls', 'partitions', 'foundation'],
      camera: { target: { x: 7.6, y: 1.2, z: 6 }, alpha: 1.05, beta: 1, radius: 29 },
      overlays: ['priority'],
    },
  },
  {
    id: 'clash',
    title: 'Поймать конфликт на бумаге',
    purpose: 'Сравнить пробитую балку и трубу, которой заранее нашли место.',
    inputs: ['Чертежи каркаса', 'Чертежи сетей'],
    materials: ['ventilation-duct'],
    tools: [],
    equipment: [],
    people: ['Инженер-конструктор', 'Инженер по сетям', 'Архитектор'],
    visualChange:
      'Две одинаковые балки. Левую пробила красная труба, под правой прошла зелёная, а потолок опустили только в этом месте.',
    doneWhen: ['Все чертежи наложены друг на друга', 'Каждое отверстие в бетоне одобрил конструктор'],
    commonMistakes: [
      {
        mistake: 'Решить на месте: «тут немного просверлим»',
        consequence: 'Можно перерезать главную арматуру. Вернуть её невозможно.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: [],
      camera: { target: { x: 8.4, y: 0.5, z: 0.4 }, alpha: -1.4, beta: 1.32, radius: 27 },
      overlays: ['clash'],
    },
  },
  {
    id: 'access',
    title: 'До каждого крана дотянуться',
    purpose: 'Проверить обслуживание: через двадцать лет сюда придёт другой мастер.',
    inputs: ['План технической комнаты'],
    materials: ['distribution-board', 'pex-pipe'],
    tools: ['tape-measure'],
    equipment: [],
    people: ['Инженер-электрик', 'Сантехник', 'Владелец'],
    visualChange:
      'Техническая комната разрезана. Подсвечены щит и водяной коллектор, на полу оставлено свободное место.',
    doneWhen: [
      'Перед щитом ничего не стоит',
      'Краны подписаны и достижимы',
      'Для протечки есть путь к трапу или поддон',
    ],
    commonMistakes: [
      {
        mistake: 'Зашить коллектор плиткой без люка',
        consequence: 'Ремонт прокладки за минуту превращается в разбитую стену.',
      },
    ],
    view: {
      at: 'complete',
      layers: [
        'foundation',
        'walls',
        'partitions',
        'frame',
        'slab',
        'finishes',
        'plumbing',
        'electrical',
        'low-current',
        'openings',
        'solar',
      ],
      highlight: ['electrical.panel', 'water.manifold'],
      // South of the inverter, north of the board.
      section: { axis: 'z', position: 8.86 },
      camera: { target: { x: 1.25, y: 1.4, z: 7.6 }, alpha: 1.5, beta: 1.2, radius: 5.6 },
      overlays: ['access'],
    },
  },
  {
    id: 'heat-flow',
    title: 'Пять дорог тепла',
    purpose: 'Понять, с какой стороны дом перегревается сильнее всего.',
    inputs: ['Ориентация дома', 'Состав крыши и стен', 'Размер окон'],
    materials: ['aluminium-window'],
    tools: ['thermal-camera'],
    equipment: [],
    people: ['Инженер по энергоэффективности', 'Архитектор'],
    visualChange:
      'Дом разрезан поперёк. Толстые стрелки — крыша и стекло, тонкие — стена, щели и тепло людей.',
    doneWhen: ['Для каждой дороги выбрана мера', 'Зимний режим проверен отдельно'],
    commonMistakes: [
      {
        mistake: 'Купить кондиционер побольше и не трогать крышу',
        consequence: 'Плита греет комнату до ночи, а вы платите за это каждый месяц.',
      },
    ],
    view: {
      at: 'complete',
      layers: [
        'foundation',
        'walls',
        'partitions',
        'frame',
        'slab',
        'roof',
        'insulation',
        'finishes',
        'openings',
        'facade',
      ],
      section: { axis: 'x', position: 7.5 },
      camera: { target: { x: 7.5, y: 2, z: 4.8 }, alpha: -0.1, beta: 1.42, radius: 23 },
      overlays: ['heat-flow'],
    },
  },
  {
    id: 'wall-layers',
    title: 'Где стена останавливает тепло',
    purpose: 'Прочитать температуру внутри стены и увидеть работу каждого слоя.',
    inputs: ['Толщины слоёв', 'Теплопроводность из документов производителя'],
    materials: ['eps', 'hollow-clay-block', 'gypsum-plaster', 'facade-render'],
    tools: ['tape-measure'],
    equipment: [],
    people: ['Инженер по энергоэффективности'],
    visualChange:
      'Один кусок стены увеличен. Красная линия температуры круто падает в белом утеплителе и полого идёт в блоке.',
    doneWhen: [
      'U-значение посчитано для реальных слоёв',
      'Теплопроводность взята из декларации, а не из рекламы',
    ],
    commonMistakes: [
      {
        mistake: 'Сравнивать стены только по толщине',
        consequence: 'Восемь сантиметров EPS удерживают тепло лучше, чем четверть метра блока.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: [],
      camera: { target: { x: 2, y: 2.4, z: 1 }, alpha: -1.45, beta: 1.36, radius: 15.5 },
      overlays: ['wall-layers'],
    },
  },
  {
    id: 'bridges',
    title: 'Мостик в обход утеплителя',
    purpose: 'Найти места, где бетон соединяет улицу и комнату.',
    inputs: ['Узлы фасада', 'План каркаса'],
    materials: ['eps', 'xps'],
    tools: ['thermal-camera'],
    equipment: [],
    people: ['Архитектор', 'Инженер по энергоэффективности'],
    visualChange:
      'Дом до утепления. Толстые стрелки идут через колонну и балку, тонкая — через кладку. Справа начат белый слой.',
    doneWhen: [
      'Линию утеплителя можно обвести карандашом без отрыва',
      'Нарисованы узлы окна, цоколя и парапета',
    ],
    commonMistakes: [
      {
        mistake: 'Утеплить кладку и оставить колонны «они же толстые»',
        consequence: 'Там теряется тепло, а зимой возле холодной полосы может появиться плесень.',
      },
    ],
    view: {
      at: { operation: 'walls.junctions' },
      layers: ['foundation', 'walls', 'frame', 'slab'],
      highlight: ['column.B1', 'column.C1', 'beam.1'],
      camera: { target: { x: 8.6, y: 1.6, z: 0.5 }, alpha: -1, beta: 1.25, radius: 23 },
      overlays: ['bridges'],
    },
  },
  {
    id: 'strategy',
    title: 'Порядок важнее оборудования',
    purpose: 'Расставить меры: сначала уменьшить потребность, потом закрывать её техникой.',
    inputs: ['Расчёт нагрузок на охлаждение и отопление'],
    materials: ['pv-module', 'split-ac', 'solar-collector'],
    tools: [],
    equipment: [],
    people: ['Инженер по энергоэффективности', 'Инженер-механик', 'Инженер-электрик'],
    visualChange: 'Готовый дом с номерами: тень, утепление, плотность, техника и только потом панели.',
    doneWhen: [
      'Кондиционеры подобраны после расчёта оболочки',
      'Место и путь кабеля для панелей предусмотрены',
    ],
    commonMistakes: [
      {
        mistake: 'Поставить панели и решить, что дом стал экономным',
        consequence: 'Дом тратит столько же, просто часть счёта закрывает крыша.',
      },
    ],
    view: {
      at: 'complete',
      camera: { target: { x: 7.5, y: 2, z: 3.5 }, alpha: -1.15, beta: 1.0, radius: 29 },
      overlays: ['strategy'],
    },
  },
]
