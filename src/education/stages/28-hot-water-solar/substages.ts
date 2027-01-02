import type { StageView, Substage } from '@/domain/education'

const scheme = (overlay: string, y = 1.5, x = 7.5): StageView => ({
  at: { operation: 'solar.thermal' },
  layers: [],
  camera: { target: { x, y, z: -4 }, alpha: -1.57, beta: 1.42, radius: 8.8 },
  overlays: [overlay],
})
const ROOF: NonNullable<StageView['layers']> = [
  'solar',
  'roof',
  'slab',
  'frame',
  'walls',
  'openings',
  'foundation',
]

export const substages: Substage[] = [
  {
    id: 'sun-path',
    title: 'Путь солнца над домом',
    purpose: 'Увидеть, откуда приходит энергия зимой и летом.',
    inputs: ['Широта участка', 'Поворот дома относительно юга'],
    materials: [],
    tools: [],
    equipment: ['Солнечная карта участка'],
    people: ['Архитектор', 'Проектировщик солнечной системы'],
    visualChange: 'Три дуги над домом: низкая декабрьская, средняя мартовская и высокая июньская.',
    doneWhen: ['Известны тени соседей, деревьев и бака', 'Выбрана сторона для панелей'],
    commonMistakes: [
      {
        mistake: 'Осмотреть крышу один раз, летом',
        consequence: 'Зимой низкое солнце прячется за соседним домом, и расчёт не сходится.',
      },
    ],
    view: {
      at: 'complete',
      layers: ROOF,
      camera: { target: { x: 7.5, y: 4.5, z: 2.5 }, alpha: -1.15, beta: 1.12, radius: 38 },
      overlays: ['sun-path'],
    },
  },
  {
    id: 'tilt',
    title: 'Угол панели',
    purpose: 'Понять, почему коллектор для воды ставят круче, чем PV.',
    inputs: ['Высота солнца в декабре и июне'],
    materials: ['solar-collector', 'pv-module'],
    tools: [],
    equipment: [],
    people: ['Проектировщик солнечной системы'],
    visualChange: 'Две панели под одними и теми же лучами: крутая ловит зимний луч, плоская его теряет.',
    doneWhen: ['Угол выбран под задачу: зимняя вода или годовая выработка'],
    commonMistakes: [
      {
        mistake: 'Гнаться за идеальным углом и поднять панели повыше',
        consequence: 'Ветер давит сильнее, тень на соседний ряд длиннее, а прибавка крошечная.',
      },
    ],
    view: scheme('tilt', 1.5, 7.2),
  },
  {
    id: 'supports',
    title: 'Опоры на крыше',
    purpose: 'Передать вес бака и рывок ветра на бетон, не продырявив гидроизоляцию.',
    inputs: ['Расчёт крыши и опор', 'Плита набрала прочность'],
    materials: ['ready-mix-concrete', 'rebar-b500'],
    tools: ['laser-level', 'rotary-hammer'],
    equipment: ['Ограждение края крыши'],
    people: ['Инженер-конструктор', 'Кровельщик', 'Монтажник'],
    visualChange: 'На плите появились опоры. Кровельный ковёр поднимется на них потом.',
    doneWhen: ['Опоры стоят по чертежу', 'Ковёр заведён на каждую опору', 'Есть проход для обслуживания'],
    commonMistakes: [
      {
        mistake: 'Прикрутить раму сквозь готовый ковёр',
        consequence: 'Каждый болт становится отверстием, а гарантия кровельщика заканчивается.',
      },
      {
        mistake: 'Думать только о весе и забыть о ветре',
        consequence: 'Панель работает как крыло, и незакреплённый ряд срывает.',
      },
    ],
    operations: ['solar.supports'],
    view: {
      at: { operation: 'solar.supports' },
      layers: ['solar', 'slab', 'frame', 'roof', 'foundation', 'walls'],
      highlight: ['solar.supports'],
      camera: { target: { x: 5.8, y: 3.4, z: 4.8 }, alpha: -1.2, beta: 0.95, radius: 19 },
      overlays: ['supports'],
    },
  },
  {
    id: 'thermosiphon',
    title: 'Круг без насоса',
    purpose: 'Понять, почему бак стоит выше коллектора.',
    inputs: ['Коллектор и бак одного комплекта'],
    materials: ['solar-collector', 'hot-water-tank'],
    tools: [],
    equipment: ['Трубы, разрешённые инструкцией системы, часто медные'],
    people: ['Сантехник по солнечным системам'],
    visualChange: 'Горячая вода поднимается в бак, холодная спускается вниз, и круг замыкается.',
    doneWhen: ['Трубы поднимаются без петель, где застревает воздух', 'Круг запускается в солнечный час'],
    commonMistakes: [
      {
        mistake: 'Спрятать бак ниже коллектора ради красоты',
        consequence: 'Сама вода больше не движется: понадобятся насос и автоматика.',
      },
      {
        mistake: 'Соединить коллектор с баком обычной пластиковой трубой',
        consequence:
          'Когда круг останавливается, коллектор перегревается. Пластик может лопнуть и выпустить кипяток.',
      },
    ],
    view: scheme('siphon', 1.7, 7.1),
  },
  {
    id: 'collector',
    title: 'Водонагреватель на крыше',
    purpose: 'Увидеть настоящие размеры коллектора, бака и труб в доме.',
    inputs: ['Опоры', 'Проходка в крыше', 'Холодная и горячая труба'],
    materials: ['solar-collector', 'hot-water-tank', 'pipe-insulation', 'sealant'],
    tools: ['spirit-level', 'pipe-press-tool', 'pressure-test-pump'],
    equipment: ['Подъёмник', 'Леса с ограждением края крыши', 'Страховка от падения'],
    people: ['Сантехник', 'Электрик для нагревателя в баке'],
    visualChange:
      'Два наклонных коллектора и бак стоят на северо-западном углу крыши. Леса и ограждение края на картинке скрыты, на стройке они ещё стоят.',
    doneWhen: [
      'Трубы утеплены и защищены от солнца',
      'Предохранительный клапан выведен в видимое место',
      'Вода из крана не обжигает',
    ],
    commonMistakes: [
      {
        mistake: 'Оставить изоляцию труб без защиты от солнца',
        consequence: 'За пару лет она рассыпается, и трубы греют небо.',
      },
      {
        mistake: 'Заглушить капающий предохранительный клапан',
        consequence: 'Расширению воды некуда деться, и давление рвёт бак.',
      },
    ],
    operations: ['solar.thermal'],
    view: {
      at: { operation: 'solar.thermal' },
      layers: ROOF,
      highlight: ['solar.tank'],
      camera: { target: { x: 2.2, y: 4.3, z: 7.8 }, alpha: -0.95, beta: 1.12, radius: 7.5 },
    },
  },
  {
    id: 'tank',
    title: 'Внутри бака',
    purpose: 'Разобраться, как хранить горячую воду и не обжечься.',
    inputs: ['Бак', 'Холодный ввод'],
    materials: ['hot-water-tank', 'pex-pipe'],
    tools: [],
    equipment: ['Термометр', 'Термостатический смесительный клапан'],
    people: ['Сантехник'],
    visualChange:
      'Слои в баке: красный сверху, синий снизу. За клапаном вода смешана до заданной температуры.',
    doneWhen: [
      'Температура в баке и у крана измерена',
      'Клапан стоит рядом с душем, а не у бака на крыше',
      'Хозяин знает, когда включать электрический нагрев',
    ],
    commonMistakes: [
      {
        mistake: 'Снизить температуру бака до 45 °C ради экономии',
        consequence:
          'Энергии уйдёт немного меньше, но опасность останется. Ребёнка и пожилого человека 45 °C всё ещё может обжечь, а бактериям становится удобнее. Бак держат горячим, а воду для душа остужает клапан.',
      },
    ],
    view: scheme('tank', 1.6, 7.7),
  },
  {
    id: 'pv',
    title: 'Ряды панелей',
    purpose: 'Разместить модули так, чтобы они не грелись и не закрывали друг друга.',
    inputs: ['Опоры', 'Карта теней', 'Решение о числе модулей'],
    materials: ['pv-module', 'copper-cable'],
    tools: ['multimeter', 'laser-level'],
    equipment: ['Подъёмник', 'Леса с ограждением края крыши', 'Страховка от падения'],
    people: ['Монтажник PV', 'Электрик с лицензией'],
    visualChange:
      'Панели стоят рядами с промежутками, под ними проходит воздух. Леса и ограждение края на картинке скрыты, на стройке они ещё стоят.',
    doneWhen: ['Под модулями есть зазор', 'К каждому ряду можно подойти', 'Модули соединены с заземлением'],
    commonMistakes: [
      {
        mistake: 'Заполнить крышу целиком, без проходов',
        consequence: 'Ряды затеняют друг друга, а до треснувшей панели или протечки не добраться.',
      },
    ],
    operations: ['solar.pv'],
    view: {
      at: { operation: 'solar.pv' },
      layers: ROOF,
      highlight: ['solar.pv'],
      camera: { target: { x: 7, y: 3.8, z: 2.8 }, alpha: -0.85, beta: 1.2, radius: 14 },
      overlays: ['pv-rows'],
    },
  },
  {
    id: 'energy',
    title: 'От крыши до розетки',
    purpose: 'Проследить, куда ток уходит сначала и что происходит с излишком.',
    inputs: ['Место для автомата панелей у счётчика', 'Договор с сетью'],
    materials: ['pv-inverter', 'copper-cable'],
    tools: ['multimeter', 'insulation-tester'],
    equipment: ['Двусторонний счётчик от сети'],
    people: ['Электрик с лицензией', 'Инспектор EAC'],
    visualChange:
      'Ток идёт с крыши к инвертору, оттуда к автомату у счётчика. Дальше часть уходит в щит и комнаты, а остаток на улицу.',
    doneWhen: [
      'Инвертор висит в тени и проветривается',
      'Есть протокол измерений',
      'Сеть разрешила включение',
    ],
    commonMistakes: [
      {
        mistake: 'Повесить инвертор в закрытый тёплый шкаф',
        consequence: 'Он перегревается и сам снижает мощность в лучшие часы.',
      },
    ],
    view: {
      at: { operation: 'solar.pv' },
      layers: ['solar', 'electrical', 'partitions', 'walls', 'foundation'],
      ghost: ['partitions', 'walls'],
      highlight: ['solar.inverter', 'solar.pv-cable', 'solar.ac-cable'],
      camera: { target: { x: 4.8, y: 1.8, z: 6.8 }, alpha: 2.45, beta: 1.05, radius: 20 },
      overlays: ['energy'],
    },
  },
]
