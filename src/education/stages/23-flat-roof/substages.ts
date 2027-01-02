import type { Substage } from '@/domain/education'

const YARD = { target: { x: 7.4, y: 0.7, z: -5 }, alpha: -1.4, beta: 1.12, radius: 18.5 }
const ROOF = ['foundation', 'frame', 'slab', 'walls', 'roof', 'insulation', 'waterproofing'] as const
const CUT = { axis: 'x', position: 9.3 } as const

export const substages: Substage[] = [
  {
    id: 'types',
    title: 'Сравнить формы крыши',
    purpose: 'Понять, чем плоская крыша платит за полезную площадь и простую форму.',
    inputs: ['Климат', 'Архитектурная концепция', 'Место для солнечного оборудования'],
    materials: [],
    tools: [],
    equipment: [],
    people: ['Архитектор', 'Инженер-конструктор'],
    visualChange:
      'Перед домом три маленькие модели: плоская, односкатная и двускатная. Синие стрелки показывают воду.',
    doneWhen: ['Названы причины выбора формы', 'Учтены дождь, снег, ветер и обслуживание'],
    commonMistakes: [
      {
        mistake: 'Выбирать форму только по картинке',
        consequence: 'Выясняется, что негде поставить бак и панели или нечем отвести воду.',
      },
    ],
    view: {
      at: { operation: 'walls.junctions' },
      layers: ['soil', 'earthworks', 'terrain', 'foundation', 'frame', 'slab', 'walls'],
      ghost: ['frame', 'slab', 'walls', 'foundation'],
      camera: YARD,
      overlays: ['roof-types'],
    },
  },
  {
    id: 'build-ups',
    title: 'Выбрать порядок слоёв',
    purpose: 'Решить, где лежит гидроизоляция: над утеплителем или под ним.',
    inputs: ['Расчёт тепла и влаги', 'Нагрузка на плиту'],
    materials: ['vapour-barrier', 'xps', 'bitumen-membrane', 'pvc-membrane', 'roof-gravel'],
    tools: [],
    equipment: [],
    people: ['Архитектор', 'Кровельщик', 'Инженер-конструктор'],
    visualChange:
      'Три образца со ступенчатым срезом. Чёрный слой держит воду, жёлтый тепло. Их места разные.',
    doneWhen: ['Схема слоёв одна на всех чертежах', 'Материалы совместимы', 'Вес слоёв передан конструктору'],
    commonMistakes: [
      {
        mistake: 'Взять обычный утеплитель для инверсионной крыши',
        consequence: 'Он лежит над ковром и мокнет. Мокрый утеплитель почти перестаёт работать.',
      },
    ],
    view: {
      at: { operation: 'walls.junctions' },
      layers: ['soil', 'earthworks', 'terrain', 'foundation', 'frame', 'slab'],
      ghost: ['frame', 'slab', 'foundation'],
      camera: { ...YARD, target: { x: 7, y: 0.6, z: -5 }, alpha: -1.2, beta: 1.05 },
      overlays: ['build-ups'],
    },
  },
  {
    id: 'parapet',
    title: 'Поднять парапет',
    purpose: 'Создать край, на который можно завести гидроизоляцию.',
    inputs: ['Плита набрала прочность', 'Ограждение края установлено'],
    materials: ['hollow-clay-block', 'masonry-mortar'],
    tools: ['trowel', 'spirit-level', 'scaffold', 'harness'],
    equipment: ['eq-scaffold'],
    people: ['Каменщики', 'Координатор безопасности'],
    visualChange: 'По краю плиты вырос бортик. Перила лесов стоят выше него.',
    doneWhen: [
      'Высоты хватает для всех слоёв и подъёма ковра',
      'Проходы для аварийного слива оставлены',
      'Поверхность готова к наклейке',
    ],
    commonMistakes: [
      {
        mistake: 'Забыть толщину утеплителя при выборе высоты',
        consequence: 'После укладки слоёв бортик почти исчезнет, поднять на него ковёр будет некуда.',
      },
    ],
    operations: ['roof.parapet'],
    view: {
      at: { operation: 'roof.parapet' },
      layers: ['frame', 'slab', 'walls', 'roof', 'site'],
      highlight: ['parapet'],
      camera: { target: { x: 7, y: 3.4, z: 2.2 }, alpha: -1.2, beta: 0.95, radius: 14 },
      overlays: ['parapet-edge'],
    },
  },
  {
    id: 'falls',
    title: 'Сделать уклон и воронки',
    purpose: 'Заставить каждую каплю уйти, а не ждать солнца.',
    inputs: ['Схема уклонов', 'Высоты воронок', 'Число воронок по расчёту дождя'],
    materials: ['cement-screed', 'roof-drain'],
    tools: ['laser-level', 'screeding-rule', 'concrete-mixer'],
    equipment: ['eq-concrete-pump'],
    people: ['Бетонщики', 'Сантехник', 'Прораб'],
    visualChange:
      'Стяжка поднимается к центру крыши и опускается к двум воронкам. Стрелки повторяют путь воды.',
    doneWhen: [
      'Уклон проверен нивелиром',
      'Край каждой воронки рассчитан от верха будущего ковра, а не от стяжки',
      'Пробный полив не оставляет больших луж',
    ],
    commonMistakes: [
      {
        mistake: 'Не посчитать слои и оставить край воронки на два сантиметра выше ковра',
        consequence: 'После дождя вокруг неё останется лужа, даже если уклон везде правильный.',
      },
      {
        mistake: 'Сделать одну воронку без запасного пути',
        consequence: 'Один пакет или птичье гнездо превратит крышу в бассейн.',
      },
    ],
    operations: ['roof.falls'],
    view: {
      at: { operation: 'roof.falls' },
      layers: ['frame', 'slab', 'walls', 'roof'],
      highlight: ['roof.drains'],
      camera: { target: { x: 7.5, y: 3.3, z: 4.8 }, alpha: -1.4, beta: 0.72, radius: 21.5 },
      overlays: ['water-flow'],
    },
  },
  {
    id: 'falls-guides',
    title: 'Выставить уклон по маякам',
    purpose: 'Понять, как на ровной плите появляется наклон.',
    inputs: ['Схема уклонов', 'Отметки воронок', 'Ровная плита'],
    materials: ['cement-screed'],
    tools: ['laser-level', 'screeding-rule'],
    equipment: [],
    people: ['Бетонщики', 'Прораб'],
    visualChange:
      'Кусок крыши отдельно от дома. Показаны два соседних маяка: они поднимаются от воронки, правило лежит на них и срезает раствор. Высота увеличена в пять раз.',
    doneWhen: [
      'Отметки каждого маяка сверены с лазером',
      'Самое тонкое место не тоньше, чем разрешает проект',
    ],
    commonMistakes: [
      {
        mistake: 'Отмерять толщину стяжки от плиты, а не от лазерной горизонтали',
        consequence: 'Стяжка повторит все ямы плиты, и в них останется вода.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: [],
      camera: { target: { x: 6.6, y: 0.4, z: -5.3 }, alpha: -1.35, beta: 1.15, radius: 13 },
      overlays: ['falls-guides'],
    },
  },
  {
    id: 'falls-load',
    title: 'Увидеть, куда давит уклон',
    purpose: 'Проверить, толкает ли скошенный слой балки вбок.',
    inputs: ['Толщина стяжки по схеме уклонов', 'Плотность стяжки'],
    materials: ['cement-screed'],
    tools: [],
    equipment: [],
    people: ['Инженер-конструктор'],
    visualChange:
      'Разрез крыши вдоль дома, высота стяжки увеличена в пять раз. Стрелки веса вертикальны: у воронок короткие, в середине длинные.',
    doneWhen: ['Вес стяжки передан конструктору', 'Понятно, почему средним балкам достаётся больше'],
    commonMistakes: [
      {
        mistake: 'Посчитать нагрузку по самой тонкой стяжке, у воронки',
        consequence:
          'В середине крыши слой в несколько раз тяжелее, и плита получит груз, которого нет в расчёте.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: [],
      camera: { target: { x: 7.5, y: 0.9, z: -5.4 }, alpha: -1.57, beta: 1.35, radius: 22.5 },
      overlays: ['falls-load'],
    },
  },
  {
    id: 'outlet',
    title: 'Собрать воронку в разрезе',
    purpose: 'Увидеть, почему край воронки важнее самой трубы.',
    inputs: ['Отметки уклонного слоя', 'Деталь воронки от производителя'],
    materials: ['roof-drain', 'bitumen-membrane'],
    tools: [],
    equipment: [],
    people: ['Кровельщик', 'Сантехник'],
    visualChange:
      'Два разреза рядом. Слева ковёр спускается в чашу, вода уходит. Справа край торчит, и вокруг стоит лужа.',
    doneWhen: ['Вода из ведра уходит вся, лужи вокруг нет', 'Ковёр прижат или приварен к чаше, а не замазан'],
    commonMistakes: [
      {
        mistake: 'Поставить воронку до уклонного слоя и не проверить отметку',
        consequence: 'Край окажется выше ковра. Лужа останется навсегда, прямо у самого сложного шва.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: [],
      camera: { target: { x: 5.5, y: 1.4, z: 0.5 }, alpha: -1.5, beta: 1.4, radius: 17 },
      overlays: ['outlet'],
    },
  },
  {
    id: 'overflow',
    title: 'Оставить воде запасной выход',
    purpose: 'Понять, сколько воды удержит парапет, если воронки забиты.',
    inputs: ['Расчёт дождевого стока', 'Нагрузка на плиту от конструктора'],
    materials: [],
    tools: [],
    equipment: [],
    people: ['Инженер', 'Кровельщик', 'Конструктор'],
    visualChange:
      'Обе воронки забиты. Слева вода дошла до верха парапета, справа её остановил запасной слив.',
    doneWhen: ['Высота слива записана в проекте', 'Струя видна с земли и не льётся на стену или соседа'],
    commonMistakes: [
      {
        mistake: 'Поднять аварийный слив почти до верха парапета',
        consequence: 'Он сработает, когда плита уже держит лишние тонны воды.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: [],
      camera: { target: { x: 7.2, y: 1.8, z: 0.5 }, alpha: -1.5, beta: 1.4, radius: 21 },
      overlays: ['overflow'],
    },
  },
  {
    id: 'vapour',
    title: 'Остановить влажный воздух',
    purpose: 'Не дать воде из комнат собраться под холодным ковром.',
    inputs: ['Сухая стяжка', 'Выбранная схема слоёв'],
    materials: ['vapour-barrier', 'sealing-tape'],
    tools: ['moisture-meter', 'hot-air-welder'],
    equipment: [],
    people: ['Кровельщики'],
    visualChange:
      'В разрезе синяя линия лежит под утеплителем. Там, где она порвана, под ковром появляются капли.',
    doneWhen: [
      'Полотна проклеены',
      'Плёнка поднята у парапета',
      'Проходки уплотнены',
      'Основание достаточно сухое',
    ],
    commonMistakes: [
      {
        mistake: 'Закрыть плёнкой мокрую стяжку',
        consequence: 'Вода окажется между двумя плотными слоями и будет выходить годами.',
      },
      {
        mistake: 'Положить плёнку над утеплителем',
        consequence: 'На холодной стороне она сама станет местом конденсата.',
      },
    ],
    operations: ['roof.vapour'],
    view: {
      at: { operation: 'roof.membrane' },
      layers: [...ROOF],
      section: CUT,
      camera: { target: { x: 9.3, y: 3.25, z: 2.35 }, alpha: -0.1, beta: 1.36, radius: 2.9 },
      overlays: ['vapour-stop'],
    },
  },
  {
    id: 'insulation',
    title: 'Уложить утеплитель',
    purpose: 'Держать плиту внутри тёплого контура и не пускать летний жар.',
    inputs: ['Целая пароизоляция', 'Сухая погода'],
    materials: ['xps', 'mineral-wool'],
    tools: ['tape-measure', 'circular-saw'],
    equipment: ['eq-crane'],
    people: ['Кровельщики'],
    visualChange:
      'Под жёлтыми плитами скрылась вся крыша. Стрелки сравнивают солнечный поток снаружи и остаток внутри.',
    doneWhen: ['Стыки плотные и смещены', 'Плиты сухие', 'К вечеру уложенное закрыто от дождя'],
    commonMistakes: [
      {
        mistake: 'Разложить утеплитель на всю крышу, а ковёр отложить на неделю',
        consequence: 'Первый дождь зальёт плиты, и вода останется внутри.',
      },
    ],
    operations: ['roof.insulation'],
    view: {
      at: { operation: 'roof.insulation' },
      layers: [...ROOF],
      highlight: ['roof.insulation'],
      section: { axis: 'z', position: 6.4 },
      camera: { target: { x: 6.2, y: 3.7, z: 5 }, alpha: 1.25, beta: 1.12, radius: 15 },
      overlays: ['roof-heat'],
    },
  },
  {
    id: 'membrane',
    title: 'Сварить ковёр и поднять края',
    purpose: 'Получить сплошную водонепроницаемую ванну.',
    inputs: [
      'Сухой утеплитель',
      'Схема производителя: чем защищён утеплитель или как уложить ковёр без огня',
      'Готовый парапет и воронки',
    ],
    materials: ['bitumen-membrane', 'bitumen-primer', 'pvc-membrane'],
    tools: ['torch', 'hot-air-welder', 'harness'],
    equipment: [],
    people: ['Кровельщики с допуском к огневым работам', 'Технадзор'],
    visualChange: 'Крупный разрез у парапета. Чёрный слой идёт по утеплителю и поднимается на стенку.',
    doneWhen: [
      'Швы проверены по всей длине',
      'Края подняты и закреплены',
      'Воронки и трубы обработаны готовыми деталями',
      'Результат испытания записан',
    ],
    commonMistakes: [
      {
        mistake: 'Загнуть ковёр под прямым углом и не закрепить верх',
        consequence: 'Материал рвётся на изгибе, а вода затекает за край.',
      },
      {
        mistake: 'Наплавлять ковёр горелкой прямо на XPS',
        consequence:
          'Утеплитель плавится и может загореться. Огонь по нему допустим, только если эта система испытана для наплавления.',
      },
      {
        mistake: 'Оставить горелку без присмотра',
        consequence: 'Утеплитель и плёнка загораются, пожар может начаться уже после ухода бригады.',
      },
    ],
    operations: ['roof.membrane'],
    view: {
      at: { operation: 'roof.membrane' },
      layers: [...ROOF],
      section: CUT,
      camera: { target: { x: 9.3, y: 3.62, z: 0.55 }, alpha: -0.2, beta: 1.3, radius: 2.1 },
      overlays: ['upstand'],
    },
  },
  {
    id: 'penetrations',
    title: 'Провести трубы и поставить бак',
    purpose: 'Собрать все дыры в крыше заранее и обойтись без новых.',
    inputs: ['Схема труб, кабелей и солнечных панелей', 'Детали производителя кровли'],
    materials: ['bitumen-membrane'],
    tools: [],
    equipment: [],
    people: ['Кровельщик', 'Сантехник', 'Электрик'],
    visualChange:
      'Ковёр открыт, без гравия. Слева труба в манжете высотой 150 мм и рама на подкладках. Справа болт прошил ковёр, а три трубы стоят вплотную.',
    doneWhen: [
      'У каждой трубы есть место для манжеты со всех сторон',
      'Рамы стоят на своих опорах по проекту',
      'Никто не сверлит крышу после сдачи ковра',
    ],
    commonMistakes: [
      {
        mistake: 'Прикрутить раму бака прямо сквозь готовый ковёр',
        consequence: 'Каждый болт — новая дыра. Герметик на ней стареет раньше кровли.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: [],
      camera: { target: { x: 6.6, y: 1.4, z: 0.5 }, alpha: -1.5, beta: 1.4, radius: 19 },
      overlays: ['penetrations'],
    },
  },
  {
    id: 'leak',
    title: 'Проверить ковёр и найти течь',
    purpose: 'Понять, почему пятно на потолке редко показывает место дыры.',
    inputs: ['Фото слоёв', 'Протокол испытания'],
    materials: [],
    tools: [],
    equipment: [],
    people: ['Кровельщик', 'Независимый контролёр'],
    visualChange:
      'Разрез крыши. Вода вошла у парапета, прошла под утеплителем и капает в комнате далеко от дыры.',
    doneWhen: [
      'Способ проверки согласован с производителем и конструктором',
      'Швы, углы и трубы осмотрены до гравия',
      'Протокол и фото хранятся у владельца',
    ],
    commonMistakes: [
      {
        mistake: 'Замазать ковёр прямо над пятном',
        consequence: 'Дыра в другом месте. Течь продолжится, а утеплитель будет мокнуть дальше.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: [],
      camera: { target: { x: 5.6, y: 1.6, z: 0.5 }, alpha: -1.5, beta: 1.4, radius: 17 },
      overlays: ['leak'],
    },
  },
  {
    id: 'protection',
    title: 'Прижать и защитить',
    purpose: 'Спрятать ковёр от солнца, ветра и шагов.',
    inputs: ['Испытанный ковёр', 'Проверенная нагрузка на плиту'],
    materials: ['geotextile', 'roof-gravel', 'parapet-coping'],
    tools: ['mobile-crane'],
    equipment: ['eq-crane'],
    people: ['Кровельщики', 'Инженер-конструктор'],
    visualChange:
      'Крышу закрыл гравий, парапет получил крышку. Высота стрелок показывает, где ветер тянет сильнее.',
    doneWhen: [
      'Воронки видны и доступны',
      'Крышка имеет уклон внутрь и капельник',
      'Гравий распределён ровно',
    ],
    commonMistakes: [
      {
        mistake: 'Высыпать весь гравий одной кучей',
        consequence: 'Плита рассчитана на тонкий слой по всей площади, а не на гору в середине.',
      },
    ],
    operations: ['roof.protection'],
    view: {
      at: { operation: 'roof.protection' },
      layers: [...ROOF],
      camera: { target: { x: 7.5, y: 3.5, z: 4.6 }, alpha: -1.15, beta: 0.95, radius: 24 },
      overlays: ['wind-uplift'],
    },
  },
]
