import type { Substage } from '@/domain/education'
import { EXPLODE } from './scene'

const ENVELOPE = [
  'foundation',
  'frame',
  'slab',
  'walls',
  'partitions',
  'openings',
  'roof',
  'insulation',
  'waterproofing',
  'facade',
  'solar',
] as const
const NETWORKS = ['plumbing', 'sewer', 'electrical', 'low-current', 'ventilation', 'hvac', 'solar'] as const

export const substages: Substage[] = [
  {
    id: 'whole',
    title: 'Дом целиком',
    purpose: 'Запомнить, где юг, терраса, вход и крыша: дальше всё привязано к этим ориентирам.',
    inputs: [],
    materials: [],
    tools: [],
    equipment: [],
    people: ['Собственник', 'Архитектор'],
    visualChange: 'Готовый дом на участке. Подписаны терраса, крыша, солнечное оборудование и север.',
    doneWhen: ['Можете показать южную сторону и вход', 'Знаете длину и ширину дома'],
    commonMistakes: [
      {
        mistake: 'Обсуждать дом только по картинке фасада',
        consequence: 'Самые дорогие решения — грунт, каркас и сети — остаются без вопросов.',
      },
    ],
    view: {
      at: 'complete',
      camera: { target: { x: 8.6, y: 0.6, z: 4 }, alpha: -1.05, beta: 1.0, radius: 35 },
      overlays: ['orientation'],
      dimensions: true,
    },
  },
  {
    id: 'skeleton',
    title: 'Скелет: что держит дом',
    purpose: 'Увидеть путь веса от крыши до грунта и убедиться, что стены в нём не участвуют.',
    inputs: ['Проект каркаса', 'Отчёт о грунте'],
    materials: ['ready-mix-concrete', 'rebar-b500'],
    tools: [],
    equipment: [],
    people: ['Инженер-конструктор'],
    visualChange: 'Остаются фундамент, колонны, балки и плита. Стрелки 1–4 показывают путь нагрузки.',
    doneWhen: [
      'Можете провести пальцем путь веса от крыши до земли',
      'Можете объяснить, почему балка над стеной ещё не доказывает её роль',
      'Понимаете, почему при толчке длинная бетонная стена берёт на себя больше силы, чем колонна',
    ],
    commonMistakes: [
      {
        mistake: 'Считать любую толстую стену несущей, а тонкую — нет',
        consequence: 'Толщина ничего не доказывает. Ошибка ведёт к опасной перепланировке.',
      },
      {
        mistake: 'Решить, что стена несущая или нет, по одной балке над ней',
        consequence: 'Бетонный пояс на несущей кладке принимают за балку каркаса и сносят опору плиты.',
      },
      {
        mistake: 'Прорезать дверь в железобетонной стене, потому что дом каркасный',
        consequence: 'Дом теряет часть защиты от боковой силы, а перерезанную арматуру не вернуть.',
      },
    ],
    view: {
      at: { operation: 'slab.strip' },
      layers: ['foundation', 'frame', 'slab'],
      camera: { target: { x: 7.8, y: 1.2, z: 3.4 }, alpha: -1.15, beta: 1.2, radius: 24 },
      overlays: ['skeleton'],
    },
  },
  {
    id: 'layers',
    title: 'Слои: дом в разобранном виде',
    purpose: 'Понять порядок слоёв: что лежит ниже, то строят раньше.',
    inputs: ['Представление о каркасе'],
    materials: ['hollow-clay-block', 'eps', 'bitumen-membrane', 'aluminium-window'],
    tools: [],
    equipment: [],
    people: ['Архитектор', 'Подрядчик'],
    visualChange: 'Дом раздвинут по высоте: фундамент, полы, стены с каркасом, плита, кровля, солнце.',
    doneWhen: ['Назвали слои снизу вверх', 'Заметили, что на бетонной крыше лежит ещё несколько слоёв'],
    commonMistakes: [
      {
        mistake: 'Думать, что бетонная крыша сама не пропускает воду',
        consequence: 'Бетон трескается. Без гидроизоляции вода найдёт дорогу в комнату.',
      },
    ],
    view: {
      at: 'complete',
      layers: [...ENVELOPE],
      explode: EXPLODE,
      camera: { target: { x: 8.5, y: 5.2, z: 4.5 }, alpha: -0.95, beta: 1.2, radius: 32 },
      overlays: ['layers'],
    },
  },
  {
    id: 'rooms',
    title: 'Комнаты',
    purpose: 'Прочитать планировку: где общие комнаты, где спальни, почему санузлы рядом.',
    inputs: [],
    materials: [],
    tools: ['tape-measure'],
    equipment: [],
    people: ['Архитектор', 'Будущие жильцы'],
    visualChange: 'Верх дома срезан. Видны комнаты с площадями, вид почти сверху.',
    doneWhen: ['Нашли вход, коридор и техническое помещение', 'Прошли мысленно путь из машины на кухню'],
    commonMistakes: [
      {
        mistake: 'Выбирать планировку только по площади комнат',
        consequence: 'Неудобный проход или дверь, которая бьётся о шкаф, раздражают каждый день.',
      },
    ],
    view: {
      at: 'complete',
      layers: ['frame', 'walls', 'partitions', 'openings', 'finishes', 'furniture', 'facade', 'insulation'],
      section: { axis: 'y', position: 1.4 },
      camera: { target: { x: 6.9, y: 0.4, z: 4.7 }, alpha: -Math.PI / 2, beta: 0.12, radius: 25 },
      overlays: ['rooms'],
    },
  },
  {
    id: 'services',
    title: 'Инженерные сети',
    purpose: 'Увидеть, сколько спрятано в стенах, полу и над потолком.',
    inputs: ['Планировка', 'Расположение санузлов и кухни'],
    materials: ['pex-pipe', 'pvc-sewer-pipe', 'copper-cable', 'ventilation-duct', 'split-ac'],
    tools: [],
    equipment: [],
    people: ['Инженеры по сетям', 'Сантехник', 'Электрик'],
    visualChange: 'Стены и каркас полупрозрачны, видны трубы, кабели, воздуховоды и оборудование.',
    doneWhen: [
      'Нашли, откуда начинается каждая система, и опору, от которой приходит ток',
      'Поняли, зачем дому техническое помещение',
    ],
    commonMistakes: [
      {
        mistake: 'Оставить сети «на потом, электрик разберётся»',
        consequence: 'Стены штробят заново, трубы идут в обход, оборудованию не хватает места.',
      },
    ],
    view: {
      at: 'complete',
      layers: ['frame', 'walls', 'partitions', ...NETWORKS],
      ghost: ['frame', 'walls', 'partitions'],
      camera: { target: { x: 5.2, y: 2, z: 10 }, alpha: 2.8, beta: 1.02, radius: 33 },
      overlays: ['services'],
    },
  },
  {
    id: 'power-supply',
    title: 'Электричество: с опоры или из-под земли',
    purpose:
      'Понять, почему к одному дому ток идёт по столбам, а к другому под землёй, и чем эти способы отличаются.',
    inputs: ['Какая сеть проходит по улице'],
    materials: ['copper-cable', 'conduit'],
    tools: [],
    equipment: [],
    people: ['Электрик с лицензией', 'EAC', 'Собственник'],
    visualChange:
      'Оранжевый путь идёт от опоры к стойке на стене. Синий показывает тот же ввод под землёй. Оба приходят в шкаф счётчика.',
    doneWhen: [
      'Показали путь тока от опоры до щита',
      'Можете сказать, что решает EAC и о чём может попросить владелец',
      'Знаете, где кончается линия сети и начинается ваша',
    ],
    commonMistakes: [
      {
        mistake: 'Решить, что ввод будет под землёй, когда дорожки и газон уже готовы',
        consequence: 'Двор, скорее всего, вскроют полосой от улицы до дома, и за него заплатят второй раз.',
      },
    ],
    view: {
      at: 'complete',
      layers: ['frame', 'walls', 'partitions', 'electrical'],
      ghost: ['frame', 'walls', 'partitions'],
      camera: { target: { x: 0.6, y: 3.1, z: 14.2 }, alpha: 2.85, beta: 1.3, radius: 20 },
      overlays: ['power-ways'],
    },
  },
  {
    id: 'panel',
    title: 'Щит: как ток делится по дому',
    purpose: 'Проследить путь тока от счётчика через щит до розеток и света.',
    inputs: ['Ввод электричества до счётчика'],
    materials: ['distribution-board', 'copper-cable'],
    tools: [],
    equipment: [],
    people: ['Электрик с лицензией', 'Собственник'],
    visualChange:
      'Щит открыт: снизу входит один кабель, сверху выходят отдельные медные линии к розеткам и свету, снизу ещё две на крышу.',
    doneWhen: [
      'Показали, где начинается медная линия розеток вашей комнаты',
      'Назвали по порядку, что ток проходит внутри щита',
    ],
    commonMistakes: [
      {
        mistake: 'Решить, что после главного выключателя весь щит без напряжения',
        consequence: 'Кабель от счётчика до выключателя остался под напряжением, и его касаются отвёрткой.',
      },
    ],
    view: {
      at: 'complete',
      layers: ['electrical', 'partitions'],
      ghost: ['partitions'],
      camera: { target: { x: 2.2, y: 1.6, z: 8.7 }, alpha: 2.95, beta: 1.5, radius: 3 },
      overlays: ['panel'],
    },
  },
  {
    id: 'inverter',
    title: 'Инвертор: зачем он и где висит',
    purpose: 'Понять, в каком доме нужен инвертор, где его вешают и как солнечный ток попадает в дом.',
    inputs: ['Путь тока от счётчика до щита'],
    materials: ['pv-inverter', 'copper-cable'],
    tools: [],
    equipment: [],
    people: ['Электрик с лицензией', 'EAC', 'Собственник'],
    visualChange:
      'Мы снаружи, у северной стены. Рядом со шкафом счётчика висит инвертор: сверху в него входит кабель с крыши, снизу выходит кабель к автомату панелей.',
    doneWhen: [
      'Можете сказать, нужен ли солнечный инвертор дому без панелей',
      'Знаете, что проверить в месте для инвертора: тень, воздух, доступ',
      'Можете показать, где ток панелей встречается с током сети',
    ],
    commonMistakes: [
      {
        mistake: 'Думать, что с панелями на крыше свет не погаснет при аварии сети',
        consequence: 'Сеть пропала, обычный инвертор остановился, и солнечным днём дом остался без света.',
      },
    ],
    view: {
      at: 'complete',
      layers: ['electrical', 'solar', 'walls', 'facade', 'foundation'],
      camera: { target: { x: 1.1, y: 1.45, z: 9.8 }, alpha: 1.45, beta: 1.4, radius: 3.4 },
      overlays: ['inverter'],
    },
  },
  {
    id: 'technologies',
    title: 'Четыре технологии рядом',
    purpose: 'Сравнить, что именно держит крышу в разных системах.',
    inputs: ['Представление о пути нагрузки'],
    materials: ['ready-mix-concrete', 'hollow-clay-block', 'formwork-timber'],
    tools: [],
    equipment: [],
    people: ['Архитектор', 'Инженер-конструктор', 'Подрядчик'],
    visualChange:
      'Вместо дома на участке стоят четыре угла: железобетонный каркас, несущая кладка, дерево, сталь. Щёлкните по любой части, чтобы увидеть, из чего она сделана.',
    doneWhen: ['На каждой модели показали, по чему вес уходит вниз'],
    commonMistakes: [
      {
        mistake: 'Выбрать технологию по ролику в интернете, не найдя местную бригаду с опытом',
        consequence: 'Узлы придумывают на площадке, а проверить их некому.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { target: { x: 6.6, y: 0.6, z: 1.2 }, alpha: -1.4, beta: 0.98, radius: 18 },
      overlays: ['technologies'],
    },
  },
  {
    id: 'people',
    title: 'Кто за что отвечает',
    purpose: 'Связать каждого участника с местом на стройке, за которое он отвечает.',
    inputs: [],
    materials: [],
    tools: ['total-station', 'scaffold', 'hard-hat'],
    equipment: ['eq-scaffold'],
    people: [
      'Собственник',
      'Архитектор',
      'Инженер-конструктор',
      'Геотехник',
      'Геодезист',
      'Подрядчик и прораб',
      'Инженер надзора',
      'Координатор безопасности',
    ],
    visualChange: 'Стройка в середине кладки. Подписи показывают, чья работа перед вами.',
    doneWhen: ['Для любого вопроса о стройке можете назвать, к кому идти первым'],
    commonMistakes: [
      {
        mistake: 'Дать подрядчику проверять самого себя',
        consequence: 'Ошибку закроют следующим слоем, и о ней никто не скажет.',
      },
    ],
    view: {
      at: { operation: 'walls.to-lintel' },
      camera: { target: { x: 7.5, y: 0.4, z: 2.4 }, alpha: -1.35, beta: 1.1, radius: 29 },
      overlays: ['people'],
    },
  },
]
