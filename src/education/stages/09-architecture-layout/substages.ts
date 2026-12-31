import type { StageView, Substage } from '@/domain/education'

/** A plan: the house is cut 1.3 m above the slab and seen from above. */
const PLAN: StageView = {
  at: 'complete',
  layers: [
    'terrain',
    'landscape',
    'walls',
    'partitions',
    'openings',
    'finishes',
    'furniture',
    'facade',
    'frame',
  ],
  section: { axis: 'y', position: 1.3 },
  camera: { target: { x: 7.5, y: 0.2, z: 4.6 }, alpha: -Math.PI / 2, beta: 0.22, radius: 25 },
}
const HOUSE: StageView['layers'] = [
  'terrain',
  'landscape',
  'walls',
  'facade',
  'roof',
  'openings',
  'frame',
  'slab',
  'partitions',
  'finishes',
]

export const substages: Substage[] = [
  {
    id: 'massing',
    title: 'Сначала форма',
    purpose: 'Сравнить простые объёмы до того, как появятся стены комнат.',
    inputs: ['Разрешённый объём', 'Задание семьи', 'Рельеф и вид'],
    materials: [],
    tools: [],
    equipment: ['Бумага или картонный макет'],
    people: ['Архитектор', 'Семья'],
    visualChange: 'Рядом стоят три дома по 144 м²: квадратный, вытянутый и Г-образный с двором.',
    doneWhen: ['Сравнены хотя бы три формы', 'Записано, что дом даёт двору, а двор дому'],
    commonMistakes: [
      {
        mistake: 'Начать с фасада из журнала',
        consequence: 'Комнаты приходится втискивать в чужую красивую оболочку.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: [],
      camera: { target: { x: 11, y: 0, z: 1 }, alpha: -1.4, beta: 0.72, radius: 58 },
      overlays: ['massing'],
    },
  },
  {
    id: 'zones',
    title: 'День, ночь и вода',
    purpose: 'Собрать похожие по жизни комнаты вместе.',
    inputs: ['Список комнат', 'Распорядок семьи'],
    materials: [],
    tools: ['tape-measure'],
    equipment: [],
    people: ['Архитектор'],
    visualChange:
      'Крыша снята. Комнаты окрашены: жёлтые дневные, синие ночные, бирюзовые мокрые и технические.',
    doneWhen: ['Шумные комнаты не граничат с кроватью', 'Мокрые комнаты собраны рядом'],
    commonMistakes: [
      {
        mistake: 'Разбросать санузлы по углам',
        consequence: 'Больше труб, стояков, шума и мест возможной протечки.',
      },
    ],
    view: {
      ...PLAN,
      layers: ['walls', 'partitions', 'openings', 'finishes', 'facade', 'frame'],
      overlays: ['zones'],
    },
  },
  {
    id: 'routes',
    title: 'Пройдите свой день',
    purpose: 'Проверить план ногами: с покупками, ночью, с мокрым полотенцем.',
    inputs: ['План с мебелью и дверями'],
    materials: ['internal-door'],
    tools: ['tape-measure'],
    equipment: ['Малярный крестовый скотч для разметки на полу'],
    people: ['Семья', 'Архитектор'],
    visualChange: 'На плане с мебелью стрелки: вход, кухня, терраса и короткий ночной путь к санузлу.',
    doneWhen: [
      'Маршруты не идут сквозь спальню и рабочую зону кухни',
      'Двери и дверцы не бьются друг о друга',
    ],
    commonMistakes: [
      {
        mistake: 'Рисовать план без мебели',
        consequence: 'Кровать встаёт только поперёк двери, и это видно лишь после переезда.',
      },
    ],
    view: {
      ...PLAN,
      camera: { target: { x: 7.5, y: 0.2, z: 4.2 }, alpha: -1.75, beta: 0.45, radius: 25 },
      overlays: ['routes'],
    },
  },
  {
    id: 'sides',
    title: 'У каждой стены свой характер',
    purpose: 'Связать комнату с утром, вечером, видом и улицей.',
    inputs: ['Направление на север', 'Улица и соседи'],
    materials: ['aluminium-window'],
    tools: [],
    equipment: ['Компас или данные геодезиста'],
    people: ['Архитектор', 'Геодезист'],
    visualChange:
      'Вокруг дома стрелки солнца в разное время и шум улицы. Стрелка севера поворачивается вместе с настройкой ориентации.',
    doneWhen: ['Север взят из съёмки', 'Для каждого большого окна названа польза и способ затенения'],
    commonMistakes: [
      {
        mistake: 'Сделать западную стену стеклянной ради заката',
        consequence: 'Летом низкое солнце греет комнату часами, а козырёк от него не закрывает.',
      },
    ],
    view: {
      at: 'complete',
      layers: HOUSE,
      camera: { target: { x: 7.5, y: 0, z: 5 }, alpha: -1.2, beta: 0.7, radius: 47 },
      overlays: ['sides'],
    },
  },
  {
    id: 'sun-path',
    title: 'Три дуги солнца',
    purpose: 'Увидеть, почему летнее и зимнее солнце приходят под разными углами.',
    inputs: ['Широта 34,7°', 'Поворот дома'],
    materials: [],
    tools: [],
    equipment: [],
    people: ['Архитектор', 'Инженер по энергоэффективности'],
    visualChange: 'Над домом три дуги. Летняя почти над головой, зимняя низкая и короткая.',
    doneWhen: ['Проверены июнь, март и декабрь', 'Для поворота дома сравнили хотя бы два варианта'],
    commonMistakes: [
      {
        mistake: 'Проверить тень только в июне',
        consequence: 'В сентябре солнце уже ниже, а жара ещё держится: комната перегревается.',
      },
    ],
    view: {
      at: 'complete',
      layers: HOUSE,
      camera: { target: { x: 7.5, y: 4.5, z: 3 }, alpha: -0.75, beta: 1.12, radius: 52 },
      overlays: ['sun-path'],
    },
  },
  {
    id: 'shade',
    title: 'Козырёк различает сезоны',
    purpose: 'Понять, как одна и та же плита закрывает летнее солнце и пропускает зимнее.',
    inputs: ['Высота окна', 'Полуденная высота солнца'],
    materials: ['aluminium-window'],
    tools: ['tape-measure'],
    equipment: [],
    people: ['Архитектор'],
    visualChange:
      'Дом разрезан через южное окно. Красный летний луч падает снаружи, синий зимний лежит на полу комнаты.',
    doneWhen: ['Тень проверена для разных месяцев и часов', 'Крепление козырька передано конструктору'],
    commonMistakes: [
      {
        mistake: 'Повесить шторы вместо наружной тени',
        consequence: 'Солнце уже прошло стекло и стало теплом внутри комнаты.',
      },
    ],
    view: {
      at: 'complete',
      layers: [
        'terrain',
        'landscape',
        'walls',
        'facade',
        'roof',
        'openings',
        'frame',
        'slab',
        'finishes',
        'foundation',
      ],
      section: { axis: 'x', position: 7.5 },
      camera: { target: { x: 7.5, y: 1.9, z: 0.6 }, alpha: -0.12, beta: 1.42, radius: 12.5 },
      overlays: ['shade'],
    },
  },
  {
    id: 'privacy',
    title: 'Тишина и воздух',
    purpose: 'Проверить план на слух и на сквозняк.',
    inputs: ['Зоны', 'Окна', 'Источники шума'],
    materials: ['internal-door', 'mineral-wool'],
    tools: [],
    equipment: [],
    people: ['Архитектор', 'Инженер по вентиляции'],
    visualChange:
      'Оранжевая часть плана доступна гостям, синяя принадлежит семье, бирюзовые санузлы стоят между входом и спальнями. Голубая стрелка — воздух.',
    doneWhen: ['Гость не идёт мимо спален', 'В главных комнатах есть путь для воздуха'],
    commonMistakes: [
      {
        mistake: 'Поставить изголовье к стене санузла или кухни',
        consequence: 'Слышны вода, бак и холодильник. Дополнительный слой штукатурки это почти не исправит.',
      },
    ],
    view: {
      ...PLAN,
      camera: { target: { x: 7.5, y: 0.2, z: 4.8 }, alpha: -1.2, beta: 0.55, radius: 26 },
      overlays: ['privacy'],
    },
  },
  {
    id: 'result',
    title: 'Концепция целиком',
    purpose: 'Проверить, что форма, план, терраса и солнце работают вместе.',
    inputs: ['Эскиз', 'Замечания семьи, конструктора и инженера'],
    materials: [],
    tools: [],
    equipment: [],
    people: ['Архитектор', 'Инженер-конструктор', 'Инженер по сетям'],
    visualChange:
      'Готовый дом с юга: большие окна открыты на террасу, пергола затеняет стекло, парковка осталась с другой стороны.',
    doneWhen: ['Семья подписала эскиз', 'Конструктор и инженер отметили места колонн, балок и шахт'],
    commonMistakes: [
      {
        mistake: 'Показать эскиз конструктору после согласования с семьёй',
        consequence: 'Колонна появляется посреди гостиной, и план приходится менять заново.',
      },
    ],
    view: {
      at: 'complete',
      camera: { target: { x: 7.5, y: 0.8, z: 1.5 }, alpha: -1.85, beta: 1.12, radius: 30 },
    },
  },
]
