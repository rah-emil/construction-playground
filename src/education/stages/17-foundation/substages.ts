import type { Substage } from '@/domain/education'

/** Looks at the cut from the south-east: everything east of the plane is removed. */
const CUT = { axis: 'x', position: 7.4 } as const
const CUT_CAMERA = { target: { x: 7.4, y: -0.6, z: 3 }, alpha: -0.35, beta: 1.25, radius: 13 }
const DETAIL_CAMERA = { target: { x: 7.4, y: -0.3, z: 0.6 }, alpha: -0.3, beta: 1.3, radius: 4.2 }
const FIELD_CAMERA = { target: { x: 7.5, y: -0.4, z: 4.8 }, alpha: -1.1, beta: 0.85, radius: 21 }

export const substages: Substage[] = [
  {
    id: 'read-ground',
    title: 'Прочитать основание',
    purpose: 'Убедиться, что на дне выемки тот грунт, на который рассчитан проект.',
    inputs: ['Отчёт о грунте', 'Выемка до проектной отметки', 'Отвод воды'],
    materials: [],
    tools: ['laser-level', 'penetrometer'],
    equipment: [],
    people: ['Инженер-геотехник', 'Инженер-конструктор', 'Прораб'],
    visualChange: 'Разрез показывает слои грунта, их границы и уровень воды под будущим домом.',
    doneWhen: [
      'Специалист осмотрел дно и записал результат',
      'Рыхлый и размокший грунт убран',
      'Отметки дна совпадают с проектом',
    ],
    commonMistakes: [
      {
        mistake: 'Засыпать перекоп той же землёй и притоптать',
        consequence: 'Рыхлое место сожмётся сильнее соседних: появится неравномерная осадка и трещины.',
      },
      {
        mistake: 'Оставить открытое дно под дождём',
        consequence: 'Верх глинистого слоя размокает и теряет прочность, его приходится снимать заново.',
      },
    ],
    view: {
      at: { operation: 'earth.drainage' },
      layers: ['terrain', 'soil', 'water', 'earthworks'],
      section: { axis: 'x', position: 7.4 },
      camera: { target: { x: 7.4, y: -2, z: 4.8 }, alpha: -0.15, beta: 1.3, radius: 22 },
      overlays: ['soil-section'],
    },
  },
  {
    id: 'gravel',
    title: 'Щебёночная подушка',
    purpose: 'Выровнять дно, распределить давление и остановить капиллярный подъём воды.',
    inputs: ['Принятое основание'],
    materials: ['crushed-stone', 'geotextile'],
    tools: ['plate-compactor', 'laser-level', 'dump-truck'],
    equipment: ['eq-plate-compactor', 'eq-truck'],
    people: ['Бригада земляных работ', 'Прораб'],
    visualChange: 'На дне выемки появляется серый слой щебня, повторяющий форму рёбер.',
    doneWhen: [
      'Щебень уплотнён слоями',
      'Поверхность ровная по нивелиру',
      'Толщина проверена в нескольких точках',
    ],
    commonMistakes: [
      {
        mistake: 'Высыпать всю толщину сразу и пройти виброплитой один раз',
        consequence: 'Уплотнится только верх, низ осядет уже под домом.',
      },
    ],
    view: {
      at: { operation: 'fnd.gravel' },
      layers: ['terrain', 'soil', 'earthworks', 'foundation'],
      highlight: ['foundation.gravel'],
      camera: FIELD_CAMERA,
      overlays: ['capillary'],
    },
  },
  {
    id: 'blinding',
    title: 'Бетонная подготовка',
    purpose: 'Получить чистое твёрдое дно, на котором можно точно разметить и установить арматуру.',
    inputs: ['Уплотнённый щебень', 'Проложенные под плитой трубы и заземлитель'],
    materials: ['lean-concrete'],
    tools: ['screeding-rule', 'laser-level'],
    equipment: ['Автобетоносмеситель'],
    people: ['Бетонщики', 'Сантехник (трубы до бетона)', 'Электрик (заземлитель до бетона)'],
    visualChange: 'Щебень закрывает тонкий светлый слой бедного бетона, из него торчат концы труб.',
    doneWhen: ['Поверхность ровная', 'Положение труб сверено с планом', 'Концы труб закрыты заглушками'],
    commonMistakes: [
      {
        mistake: 'Залить подготовку до проверки труб',
        consequence: 'Ошибку в положении унитаза исправляют перфоратором, а не лопатой.',
      },
    ],
    view: {
      at: { operation: 'fnd.blinding' },
      layers: ['terrain', 'soil', 'earthworks', 'foundation', 'sewer', 'plumbing'],
      highlight: ['foundation.blinding'],
      camera: { target: { x: 6, y: -0.4, z: 6 }, alpha: -0.9, beta: 0.8, radius: 14 },
    },
  },
  {
    id: 'membrane',
    title: 'Мембрана под плитой',
    purpose: 'Не пустить влагу из грунта в плиту и в пол.',
    inputs: ['Ровная подготовка без острых выступов'],
    materials: ['pe-membrane', 'sealing-tape'],
    tools: ['tape-measure'],
    equipment: [],
    people: ['Изолировщики'],
    visualChange: 'Подготовку закрывает сплошная плёнка с заходом на рёбра.',
    doneWhen: [
      'Полотна перекрывают друг друга и проклеены',
      'Места прохода труб заделаны',
      'Проколы заклеены',
    ],
    commonMistakes: [
      {
        mistake: 'Проткнуть плёнку арматурой и не заметить',
        consequence: 'Влага идёт через прокол, и паркет над ним вздувается спустя месяцы.',
      },
    ],
    view: {
      at: { operation: 'fnd.membrane' },
      layers: ['soil', 'earthworks', 'foundation', 'sewer', 'waterproofing'],
      highlight: ['foundation.membrane'],
      section: CUT,
      camera: DETAIL_CAMERA,
      overlays: ['layer-names'],
    },
  },
  {
    id: 'formwork',
    title: 'Опалубка',
    purpose: 'Удержать жидкий бетон в нужной форме, пока он не затвердеет.',
    inputs: ['Оси здания', 'Готовая мембрана'],
    materials: ['formwork-plywood', 'formwork-timber'],
    tools: ['laser-level', 'spirit-level', 'circular-saw', 'string-line'],
    equipment: [],
    people: ['Плотники-опалубщики', 'Геодезист'],
    visualChange: 'По контуру плиты встают щиты с подкосами.',
    doneWhen: [
      'Размеры и диагонали проверены',
      'Подкосы закреплены',
      'Щели закрыты',
      'Верх щита выставлен по уровню',
    ],
    commonMistakes: [
      {
        mistake: 'Поставить подкосы редко или на рыхлую землю',
        consequence: 'Щит выдавит во время заливки. Остановить бетон и исправить форму уже почти нельзя.',
      },
    ],
    view: {
      at: { operation: 'fnd.formwork' },
      layers: ['terrain', 'soil', 'earthworks', 'foundation', 'formwork'],
      highlight: ['formwork.foundation'],
      camera: { target: { x: 2.4, y: -0.3, z: 0.3 }, alpha: 1.25, beta: 0.95, radius: 5.5 },
      overlays: ['concrete-pressure'],
    },
  },
  {
    id: 'rebar',
    title: 'Арматура и выпуски',
    purpose: 'Дать плите способность работать на растяжение и связать её с будущими колоннами.',
    inputs: ['Чертежи армирования', 'Готовая опалубка'],
    materials: ['rebar-b500', 'tie-wire', 'rebar-spacer'],
    tools: ['rebar-cutter', 'rebar-bender', 'tying-tool', 'tape-measure'],
    equipment: ['Кран или манипулятор для разгрузки'],
    people: ['Арматурщики', 'Инженер-конструктор (приёмка)'],
    visualChange: 'Видны две сетки, каркасы рёбер с хомутами и двенадцать групп выпусков под колонны.',
    doneWhen: [
      'Диаметр, шаг и нахлёсты совпадают с чертежом',
      'Фиксаторы держат защитный слой снизу, сбоку и сверху',
      'Положение каждого выпуска измерено',
      'Акт и фотографии сделаны до бетона',
    ],
    commonMistakes: [
      {
        mistake: 'Положить нижнюю сетку на плёнку: «поднимем при заливке»',
        consequence: 'Сталь остаётся у самого низа без защитного слоя и ржавеет.',
      },
      {
        mistake: 'Ходить по верхней сетке без настила',
        consequence: 'Сетка опускается к середине плиты, где почти не помогает при изгибе.',
      },
    ],
    view: {
      at: { operation: 'fnd.rebar' },
      layers: ['rebar', 'foundation', 'soil'],
      ghost: ['foundation', 'soil'],
      highlight: ['rebar.starters'],
      camera: { target: { x: 3, y: 0, z: 2.5 }, alpha: -2, beta: 1, radius: 10 },
      overlays: ['starter-labels'],
    },
  },
  {
    id: 'cover',
    title: 'Защитный слой крупно',
    purpose: 'Увидеть, что сталь со всех сторон окружена бетоном.',
    inputs: ['Каркас на фиксаторах'],
    materials: ['rebar-spacer', 'ready-mix-concrete'],
    tools: ['tape-measure', 'cover-meter'],
    equipment: [],
    people: ['Инженер технадзора'],
    visualChange: 'Разрез ребра: стержни внутри бетона, размер защитного слоя подписан.',
    doneWhen: ['Слой измерен в нескольких местах и не меньше проектного'],
    commonMistakes: [
      {
        mistake: 'Использовать обломки кирпича вместо фиксаторов',
        consequence: 'Кирпич впитывает воду и становится мостиком для коррозии.',
      },
    ],
    view: {
      at: { operation: 'fnd.pour' },
      layers: ['rebar', 'foundation'],
      ghost: ['foundation'],
      section: CUT,
      camera: { target: { x: 7.4, y: -0.28, z: 0.4 }, alpha: -0.12, beta: 1.42, radius: 2.4 },
      overlays: ['cover'],
    },
  },
  {
    id: 'pour',
    title: 'Бетонирование и уплотнение',
    purpose: 'Заполнить форму однородным плотным бетоном без пустот.',
    inputs: ['Подписанная приёмка арматуры', 'Прогноз погоды', 'Подъезд для миксеров и насоса'],
    materials: ['ready-mix-concrete'],
    tools: ['mixer-truck', 'concrete-pump', 'poker-vibrator', 'slump-cone', 'screeding-rule'],
    equipment: ['eq-concrete-pump'],
    people: ['Бетонщики', 'Оператор насоса', 'Прораб', 'Лаборант'],
    visualChange: 'Форма заполняется бетоном, над плитой остаются только выпуски.',
    doneWhen: [
      'Накладные каждого миксера сохранены',
      'Бетон уплотнён по всей площади',
      'Верх плиты в проектной отметке',
      'Выпуски не сместились',
    ],
    commonMistakes: [
      {
        mistake: 'Добавить воду в миксер, чтобы «лучше текло»',
        consequence: 'Больше пор, ниже прочность, больше трещин, быстрее коррозия арматуры.',
      },
      {
        mistake: 'Перерыв между миксерами в жару',
        consequence: 'Слои не срастаются, появляется холодный шов — слабое и водопроницаемое место.',
      },
    ],
    view: {
      at: { operation: 'fnd.pour' },
      layers: ['terrain', 'soil', 'earthworks', 'foundation', 'formwork', 'rebar'],
      highlight: ['foundation.slab'],
      camera: FIELD_CAMERA,
      overlays: ['vibration'],
    },
  },
  {
    id: 'cure',
    title: 'Уход за бетоном',
    purpose: 'Сохранить воду внутри бетона, чтобы реакция твердения продолжалась.',
    inputs: ['Только что законченная поверхность'],
    materials: ['geotextile', 'pe-membrane'],
    tools: ['moisture-meter'],
    equipment: ['Шланг и вода'],
    people: ['Ответственный за уход (назначен по имени)'],
    visualChange:
      'Плиту закрывает влажное покрытие. Стрелки показывают воду, которую забирают солнце и ветер.',
    doneWhen: ['Поверхность оставалась влажной весь назначенный срок', 'Даты и температура записаны'],
    commonMistakes: [
      {
        mistake: 'Полить один раз вечером',
        consequence: 'Чередование «мокро — сухо» само вызывает трещины и не заменяет постоянной влажности.',
      },
    ],
    view: {
      at: { operation: 'fnd.cure' },
      layers: ['terrain', 'soil', 'earthworks', 'foundation', 'formwork', 'rebar'],
      highlight: ['foundation.curing'],
      camera: { target: { x: 7.5, y: 0, z: 4.8 }, alpha: -0.7, beta: 1.05, radius: 20 },
      overlays: ['evaporation'],
    },
  },
  {
    id: 'finished',
    title: 'Распалубка и осмотр',
    purpose: 'Снять форму, осмотреть бетон и передать основание под каркас.',
    inputs: ['Прочность подтверждена или выполнены условия проекта'],
    materials: [],
    tools: ['rebound-hammer', 'laser-level', 'tape-measure'],
    equipment: [],
    people: ['Инженер-конструктор', 'Прораб', 'Геодезист'],
    visualChange: 'Щиты убраны. Разрез показывает готовую плиту с рёбрами, слоями под ней и путь нагрузки.',
    doneWhen: [
      'Раковины и трещины осмотрены и записаны',
      'Положение выпусков сверено с осями колонн',
      'Инженер разрешил следующий этап',
    ],
    commonMistakes: [
      {
        mistake: 'Замазать раковину раствором до осмотра',
        consequence: 'Дефект скрыт, а арматура под ним может быть без защиты.',
      },
    ],
    view: {
      at: { operation: 'fnd.strip' },
      layers: ['soil', 'water', 'earthworks', 'foundation', 'rebar'],
      section: CUT,
      camera: CUT_CAMERA,
      overlays: ['load-path'],
    },
  },
]
