import type { Substage } from '@/domain/education'

export const substages: Substage[] = [
  {
    id: 'column-cage',
    title: 'Каркас колонны',
    purpose: 'Продолжить сталь фундамента вверх, до крыши.',
    inputs: ['Выпуски из плиты', 'Чертёж армирования колонн'],
    materials: ['rebar-b500', 'tie-wire', 'rebar-spacer'],
    tools: ['rebar-cutter', 'rebar-bender', 'tying-tool', 'plumb-line'],
    equipment: ['Подмости с ограждением'],
    people: ['Арматурщики', 'Инженер-конструктор'],
    visualChange: 'Над осями выросли двенадцать стальных каркасов.',
    doneWhen: [
      'Диаметры, число стержней и шаг хомутов совпали с чертежом',
      'Длина и место нахлёстов совпали с чертежом',
      'Каркасы раскреплены и не качаются',
    ],
    commonMistakes: [
      {
        mistake: 'Подогнуть выпуски, если колонна не попала в ось',
        consequence: 'Сталь идёт с изломом и работает не так, как в расчёте. Смещение решает конструктор.',
      },
    ],
    view: {
      at: { operation: 'frame.column-rebar' },
      layers: ['foundation', 'rebar'],
      highlight: ['rebar.column.B1'],
      camera: { target: { x: 5.05, y: 1.45, z: 0.15 }, alpha: -1.2, beta: 1.32, radius: 6.3 },
      overlays: ['cage-parts'],
    },
  },
  {
    id: 'hoops',
    title: 'Зачем хомуты стоят часто',
    purpose: 'Увидеть, как хомуты спасают сжатые стержни.',
    inputs: ['Шаг хомутов из проекта, отдельно для концов колонны'],
    materials: ['rebar-b500', 'tie-wire'],
    tools: ['rebar-bender', 'tape-measure'],
    equipment: [],
    people: ['Арматурщики', 'Инженер-конструктор'],
    visualChange: 'Дом скрыт. Слева стержни между редкими хомутами выгнулись, справа остались прямыми.',
    doneWhen: ['Шаг измерен у концов и в середине', 'Концы хомутов загнуты внутрь на 135°'],
    commonMistakes: [
      {
        mistake: 'Сдвинуть хомуты наверх, чтобы было удобно ставить опалубку, и забыть вернуть',
        consequence: 'У основания, где изгиб наибольший, стержни остаются без поддержки.',
      },
    ],
    view: {
      at: { operation: 'frame.column-rebar' },
      layers: [],
      camera: { target: { x: 7.5, y: 1.25, z: 0 }, alpha: -Math.PI / 2 + 0.2, beta: 1.36, radius: 7 },
      overlays: ['hoop-compare'],
    },
  },
  {
    id: 'column-forms',
    title: 'Опалубка колонны',
    purpose: 'Удержать столб жидкого бетона прямым.',
    inputs: ['Принятая арматура', 'Чистое основание'],
    materials: ['formwork-plywood', 'formwork-timber'],
    tools: ['plumb-line', 'spirit-level', 'circular-saw'],
    equipment: ['Подкосы, стяжки, хомуты опалубки'],
    people: ['Опалубщики', 'Прораб'],
    visualChange: 'Каркасы закрыты щитами. Стрелки показывают давление бетона: внизу они длиннее.',
    doneWhen: ['Щиты вертикальны в двух направлениях', 'Стяжки поставлены по схеме', 'Внутри чисто'],
    commonMistakes: [
      {
        mistake: 'Лить быстрее, чем допускает проект опалубки',
        consequence:
          'Давление внизу может превысить прочность щитов и стяжек. Форма выгнется или раскроется, бетон вытечет на плиту.',
      },
    ],
    view: {
      at: { operation: 'frame.column-formwork' },
      layers: ['foundation', 'formwork'],
      camera: { target: { x: 5.6, y: 1.4, z: 0.15 }, alpha: -1.45, beta: 1.38, radius: 6.6 },
      overlays: ['form-pressure'],
    },
  },
  {
    id: 'column-pour',
    title: 'Бетон слоями',
    purpose: 'Заполнить узкую форму без пустот.',
    inputs: ['Смесь нужной подвижности', 'Доступ для шланга и вибратора'],
    materials: ['ready-mix-concrete'],
    tools: ['concrete-pump', 'poker-vibrator', 'slump-cone'],
    equipment: ['eq-concrete-pump', 'Подмости'],
    people: ['Бетонщики', 'Прораб'],
    visualChange: 'Колонна разрезана: видны бетон, сталь и вибратор, который входит в предыдущий слой.',
    doneWhen: [
      'Бетон подан без падения с большой высоты',
      'Каждый слой провибрирован',
      'Верх остановлен на отметке низа балки',
    ],
    commonMistakes: [
      {
        mistake: 'Опустить вибратор один раз, когда форма уже полна',
        consequence: 'Воздух снизу не выходит, у основания остаются раковины.',
      },
    ],
    view: {
      at: { operation: 'frame.column-pour' },
      layers: ['foundation', 'frame', 'formwork', 'rebar'],
      section: { axis: 'x', position: 5.05 },
      camera: { target: { x: 5.05, y: 1.65, z: 0.3 }, alpha: -0.2, beta: 1.34, radius: 6 },
      overlays: ['pour-column'],
    },
  },
  {
    id: 'beam-forms',
    title: 'Короб балки и стойки',
    purpose: 'Дать опору жидкому бетону над пустотой.',
    inputs: ['Колонны с распалубленными гранями', 'Схема стоек'],
    materials: ['formwork-plywood', 'formwork-timber'],
    tools: ['laser-level', 'circular-saw'],
    equipment: ['eq-props', 'eq-scaffold'],
    people: ['Опалубщики', 'Проектировщик временных конструкций'],
    visualChange: 'Между колоннами появились короба на рядах стоек.',
    doneWhen: [
      'Стойки вертикальны и стоят на твёрдом основании',
      'Дно короба на отметке с учётом подъёма',
      'Рёбра жёсткости и связи поставлены',
    ],
    commonMistakes: [
      {
        mistake: 'Подложить под стойку кирпич или обрезок доски',
        consequence: 'Опора смещается под весом бетона, и соседние стойки получают лишнюю нагрузку.',
      },
    ],
    view: {
      at: { operation: 'frame.beam-formwork' },
      layers: ['foundation', 'frame', 'formwork'],
      highlight: ['props.beams'],
      camera: { target: { x: 7.5, y: 1.5, z: 3 }, alpha: -1.1, beta: 1.24, radius: 20 },
      overlays: ['beam-form-parts'],
    },
  },
  {
    id: 'beam-cage',
    title: 'Арматура балки',
    purpose: 'Поставить сталь туда, где балку растягивает.',
    inputs: ['Чертёж армирования', 'Готовый короб'],
    materials: ['rebar-b500', 'tie-wire', 'rebar-spacer'],
    tools: ['tying-tool', 'tape-measure'],
    equipment: ['eq-crane', 'Подмости'],
    people: ['Арматурщики', 'Инженер-конструктор'],
    visualChange:
      'Каркасы лежат над колоннами. Оранжевым отмечены растянутые зоны: низ пролёта и верх над опорой.',
    doneWhen: [
      'Верхние стержни проходят над колоннами',
      'Нижний защитный слой держат фиксаторы',
      'Нахлёсты стоят там, где указано',
    ],
    commonMistakes: [
      {
        mistake: 'Наступить на верхние стержни и продавить их вниз',
        consequence: 'Над колонной сталь оказывается в сжатой зоне, а верх балки трескается.',
      },
    ],
    view: {
      at: { operation: 'frame.beam-rebar' },
      layers: ['frame', 'rebar'],
      camera: { target: { x: 7.5, y: 2.45, z: 0 }, alpha: -Math.PI / 2 + 0.12, beta: 1.38, radius: 19 },
      overlays: ['tension-zones'],
    },
  },
  {
    id: 'joint',
    title: 'Узел балок и колонны',
    purpose: 'Связать направления каркаса и оставить место бетону.',
    inputs: ['Чертёж узла с порядком рядов'],
    materials: ['rebar-b500', 'tie-wire'],
    tools: ['tying-tool', 'tape-measure'],
    equipment: ['Подмости'],
    people: ['Арматурщики', 'Инженер-конструктор'],
    visualChange:
      'Крупно: сталь двух балок проходит через каркас колонны. Красным отмечены хомуты самого узла.',
    doneWhen: [
      'Хомуты внутри узла на месте',
      'Между стержнями проходят щебень и вибратор',
      'Узел сфотографирован',
    ],
    commonMistakes: [
      {
        mistake: 'Не ставить хомуты в узле, потому что «там и так много железа»',
        consequence: 'При толчке узел разрушается срезом, и балка теряет опору.',
      },
    ],
    view: {
      at: { operation: 'frame.beam-rebar' },
      layers: ['frame', 'rebar'],
      camera: { target: { x: 5.05, y: 3, z: 0.15 }, alpha: -1.15, beta: 1.08, radius: 3.4 },
      overlays: ['joint-hoops'],
    },
  },
  {
    id: 'strong-column',
    title: 'Где дом должен повредиться',
    purpose: 'Понять, почему колонны делают сильнее балок.',
    inputs: ['Сейсмическая зона', 'Расчёт каркаса'],
    materials: [],
    tools: [],
    equipment: ['Расчётная модель'],
    people: ['Инженер-конструктор'],
    visualChange: 'Дом скрыт. Две рамы после толчка: слева сломались колонны, справа концы балок.',
    doneWhen: [
      'В расчёте проверено соотношение прочности колонн и балок',
      'Нет этажа с внезапно слабыми колоннами',
    ],
    commonMistakes: [
      {
        mistake: 'Усилить балку «для надёжности», не пересчитав колонны',
        consequence: 'Слабым местом становится колонна, и повреждение уходит туда, где оно опаснее.',
      },
    ],
    view: {
      at: { operation: 'frame.beam-rebar' },
      layers: [],
      camera: { target: { x: 7.5, y: 2.9, z: 0 }, alpha: -Math.PI / 2 + 0.12, beta: 1.42, radius: 22 },
      overlays: ['sway-compare'],
    },
  },
]
