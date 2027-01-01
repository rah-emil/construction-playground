import type { Substage } from '@/domain/education'

export const substages: Substage[] = [
  {
    id: 'slab-work',
    title: 'Куда идёт вес плиты',
    purpose: 'Понять, почему плита опирается на балки со всех сторон.',
    inputs: ['Сетка колонн', 'Нагрузки от крыши и людей'],
    materials: [],
    tools: [],
    equipment: ['Расчётная модель'],
    people: ['Инженер-конструктор'],
    visualChange: 'На готовой плите стрелки расходятся от середины каждого поля к четырём балкам.',
    doneWhen: ['Известны толщина плиты и направление стержней', 'Отверстия отмечены на схеме нагрузок'],
    commonMistakes: [
      {
        mistake: 'Поставить тяжёлый бак на крышу «где свободно»',
        consequence:
          'Середина поля получает нагрузку, которой не было в расчёте. Плита прогибается и трескается.',
      },
    ],
    view: {
      at: { operation: 'slab.strip' },
      layers: ['frame', 'slab'],
      ghost: ['slab'],
      camera: { target: { x: 7.5, y: 2.6, z: 4.6 }, alpha: -1.15, beta: 0.78, radius: 24 },
      overlays: ['two-way'],
    },
  },
  {
    id: 'forms-props',
    title: 'Настил и лес стоек',
    purpose: 'Удержать жидкую плиту на нужной высоте.',
    inputs: ['Проект временной опалубки', 'Собранные короба балок'],
    materials: ['formwork-plywood', 'formwork-timber'],
    tools: ['laser-level', 'circular-saw', 'harness'],
    equipment: ['eq-props', 'eq-scaffold', 'Ограждение края'],
    people: ['Опалубщики', 'Проектировщик временных конструкций', 'Прораб'],
    visualChange: 'Взгляд под настил: здесь рядами стоят стойки, они держат балки и фанеру.',
    doneWhen: [
      'Стойки вертикальны, связи поставлены',
      'Отметка настила проверена в каждом поле',
      'Край ограждён',
    ],
    commonMistakes: [
      {
        mistake: 'Убрать пару стоек, чтобы было удобно ходить',
        consequence:
          'Их нагрузка уходит на соседние стойки и балки настила. Часть может не выдержать, и опалубка сложится во время заливки.',
      },
    ],
    operations: ['slab.formwork'],
    view: {
      at: { operation: 'slab.formwork' },
      layers: ['foundation', 'frame', 'formwork'],
      highlight: ['props.roof-slab'],
      camera: { target: { x: 7.5, y: 1.9, z: 3.5 }, alpha: -1.3, beta: 1.5, radius: 14 },
      overlays: ['prop-parts'],
    },
  },
  {
    id: 'slab-rebar',
    title: 'Сетки и проходы',
    purpose: 'Поставить сталь и оставить путь для труб до бетона.',
    inputs: ['Чертёж армирования', 'План отверстий от инженерных систем'],
    materials: ['rebar-b500', 'tie-wire', 'rebar-spacer', 'conduit'],
    tools: ['tying-tool', 'tape-measure'],
    equipment: ['Временные мостки'],
    people: ['Арматурщики', 'Электрик', 'Сантехник', 'Инженер-конструктор'],
    visualChange: 'Настил закрыт сетками. Синие короба показывают, где пройдут стояк, вентиляция и кабели.',
    doneWhen: [
      'Верхняя сетка стоит на подставках',
      'Каждое отверстие согласовано и усилено',
      'Сделаны фото с привязкой к осям',
    ],
    commonMistakes: [
      {
        mistake: 'Вспомнить о вентиляции после бетона',
        consequence:
          'До сверления конструктор проверяет готовую плиту, а арматуру ищут прибором. Место приходится менять или плиту усиливать.',
      },
    ],
    operations: ['slab.rebar'],
    view: {
      at: { operation: 'slab.rebar' },
      layers: ['frame', 'formwork', 'rebar'],
      camera: { target: { x: 6.8, y: 3.2, z: 6.6 }, alpha: -0.9, beta: 0.8, radius: 9.5 },
      overlays: ['penetrations'],
    },
  },
  {
    id: 'slab-pour',
    title: 'Один непрерывный бетон',
    purpose: 'Соединить балки и плиту без случайного шва.',
    inputs: ['Принятая арматура', 'Прогноз погоды', 'График миксеров'],
    materials: ['ready-mix-concrete'],
    tools: ['concrete-pump', 'poker-vibrator', 'screeding-rule', 'slump-cone'],
    equipment: ['eq-concrete-pump'],
    people: ['Бетонщики', 'Прораб', 'Наблюдающий за опалубкой', 'Лаборант'],
    visualChange: 'На срезе видно: балка и плита стали одним телом, стойки ещё держат их снизу.',
    doneWhen: [
      'Сначала заполнены балки, потом плита',
      'Отобраны образцы бетона',
      'Опалубка проверена во время и после заливки',
    ],
    commonMistakes: [
      {
        mistake: 'Выгрузить бетон кучей посередине пролёта',
        consequence: 'Несколько стоек перегружены, настил проседает, и потолок остаётся кривым.',
      },
    ],
    operations: ['slab.pour'],
    view: {
      at: { operation: 'slab.pour' },
      layers: ['foundation', 'frame', 'slab', 'formwork', 'rebar'],
      section: { axis: 'x', position: 7.5 },
      camera: { target: { x: 7.5, y: 2.75, z: 3.4 }, alpha: -0.35, beta: 1.2, radius: 7.5 },
      overlays: ['pour-order'],
    },
  },
  {
    id: 'slab-cure',
    title: 'Влага и время',
    purpose: 'Дать бетону набрать прочность под плёнкой.',
    inputs: ['Способ ухода на случай жары и ветра'],
    materials: ['pe-membrane'],
    tools: ['anemometer'],
    equipment: ['Шланг, мокрая ткань или плёнка'],
    people: ['Ответственный за уход'],
    visualChange: 'Плита укрыта. Над ней кривая роста прочности: круто вначале, полого потом.',
    doneWhen: ['Поверхность не высыхала между поливами', 'Записаны даты и температура'],
    commonMistakes: [
      {
        mistake: 'Полить утром, а днём оставить на солнце и ветру',
        consequence: 'Верх пересыхает и трескается, прочность не дорастает до расчётной.',
      },
    ],
    operations: ['slab.cure'],
    view: {
      at: { operation: 'slab.cure' },
      layers: ['frame', 'slab', 'formwork'],
      camera: { target: { x: 7.5, y: 3.7, z: 2 }, alpha: -Math.PI / 2 + 0.2, beta: 1.22, radius: 23 },
      overlays: ['strength-curve'],
    },
  },
  {
    id: 'strike',
    title: 'Плита несёт себя сама',
    purpose: 'Передать вес со стоек на колонны, когда бетон готов.',
    inputs: ['Подтверждённая прочность', 'Порядок снятия из проекта'],
    materials: [],
    tools: ['rebound-hammer', 'laser-level'],
    equipment: ['Молоток и ключ для ослабления винтов стоек'],
    people: ['Инженер-конструктор', 'Опалубщики', 'Прораб'],
    visualChange:
      'Стоек больше нет, ограждение края осталось. Стрелки ведут от плиты к колоннам, красная линия показывает прогиб.',
    doneWhen: ['Инженер разрешил распалубку', 'Прогиб измерен до и после', 'Нагрузка на плиту ограничена'],
    commonMistakes: [
      {
        mistake: 'Сразу поднять на плиту все поддоны с блоками',
        consequence: 'Молодой бетон получает больше, чем рассчитан нести готовый дом.',
      },
    ],
    operations: ['slab.strip'],
    view: {
      at: { operation: 'slab.strip' },
      layers: ['foundation', 'frame', 'slab', 'formwork'],
      camera: { target: { x: 7.5, y: 1.8, z: 2 }, alpha: -Math.PI / 2 + 0.3, beta: 1.36, radius: 23 },
      overlays: ['self-weight'],
    },
  },
  {
    id: 'stairs',
    title: 'Три лестницы рядом',
    purpose: 'Сравнить конструкции и увидеть размеры удобной ступени.',
    inputs: ['Высота от чистого пола до чистого пола', 'Место в плане', 'Проём в плите'],
    materials: ['ready-mix-concrete', 'rebar-b500'],
    tools: ['tape-measure', 'spirit-level', 'laser-level'],
    equipment: [],
    people: ['Архитектор', 'Инженер-конструктор', 'Изготовитель лестницы'],
    visualChange: 'Дом скрыт. Рядом монолитная, стальная и деревянная лестницы с одинаковой высотой.',
    doneWhen: [
      'Все подъёмы одинаковы с учётом отделки',
      'Просвет проверен по всей длине',
      'Перила закреплены',
    ],
    commonMistakes: [
      {
        mistake: 'Забыть толщину плитки на нижнем и верхнем полу',
        consequence: 'Первая и последняя ступени отличаются от остальных, на них спотыкаются.',
      },
    ],
    view: {
      at: { operation: 'slab.strip' },
      layers: [],
      camera: { target: { x: 7.6, y: 1.6, z: 2.4 }, alpha: -Math.PI / 2 - 0.5, beta: 1.08, radius: 14 },
      overlays: ['stairs'],
    },
  },
  {
    id: 'inspection',
    title: 'Осмотр готового каркаса',
    purpose: 'Проверить конструкцию, пока её не закрыли стены и штукатурка.',
    inputs: ['Протоколы образцов', 'Исполнительные чертежи', 'Фото арматуры'],
    materials: [],
    tools: ['rebound-hammer', 'cover-meter', 'laser-level', 'tape-measure'],
    equipment: ['Подмости'],
    people: ['Инженер-конструктор', 'Технадзор', 'Лаборатория'],
    visualChange: 'На каркасе отмечены места проверки: прочность, защитный слой, прогиб, трещина.',
    doneWhen: [
      'Замечания записаны с местом и фото',
      'Ремонт назначил инженер',
      'Есть разрешение начинать кладку',
    ],
    commonMistakes: [
      {
        mistake: 'Оценить бетон одним ударом молотка',
        consequence: 'Отскок зависит от влаги, поверхности и камня под бойком. Вывод будет случайным.',
      },
    ],
    view: {
      at: { operation: 'slab.strip' },
      layers: ['foundation', 'frame', 'slab'],
      camera: { target: { x: 4, y: 1.9, z: 0.5 }, alpha: -1.25, beta: 1.42, radius: 12 },
      overlays: ['check-points'],
    },
  },
]
