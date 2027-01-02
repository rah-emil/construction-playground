import type { StageView, Substage } from '@/domain/education'

/** Free-standing schemes: no house layers, the camera looks from the south. */
const SCHEME_CAMERA = { target: { x: 7.5, y: 1.2, z: -4 }, alpha: -1.57, beta: 1.45, radius: 8 }
const scheme = (overlay: string): StageView => ({
  at: { operation: 'mep.cables' },
  layers: [],
  camera: SCHEME_CAMERA,
  overlays: [overlay],
})

const wide = (overlay: string): StageView => ({
  ...scheme(overlay),
  camera: { ...SCHEME_CAMERA, target: { x: 7.5, y: 1.4, z: -4 }, radius: 11 },
})

export const substages: Substage[] = [
  {
    id: 'earthing',
    title: 'Заземлитель до бетона',
    purpose: 'Дать току аварии надёжный путь в грунт и связать с ним арматуру дома.',
    inputs: ['Открытая выемка', 'Решение проектировщика о типе заземлителя'],
    materials: ['earthing-conductor'],
    tools: ['multimeter', 'tape-measure'],
    equipment: ['Прибор для измерения сопротивления заземления'],
    people: ['Электрик с лицензией', 'Прораб'],
    visualChange: 'Вокруг плиты лежит кольцо заземлителя, внутри плиты к нему подключена арматура.',
    doneWhen: [
      'Кольцо замкнуто, соединения сфотографированы',
      'Вывод к щиту подписан',
      'Сопротивление измерено и записано',
    ],
    commonMistakes: [
      {
        mistake: 'Вспомнить о заземлителе после бетонирования',
        consequence: 'Вокруг готового дома приходится копать заново.',
      },
      {
        mistake: 'Считать, что арматура на мембране сама касается земли',
        consequence: 'Плёнка отделяет бетон от грунта, и ожидаемого контакта нет.',
      },
    ],
    operations: ['earth.ring-electrode', 'fnd.earthing'],
    view: {
      at: { operation: 'fnd.earthing' },
      layers: ['electrical', 'foundation', 'waterproofing', 'rebar'],
      ghost: ['foundation', 'waterproofing', 'rebar'],
      highlight: ['earthing.ring', 'earthing.bonding'],
      camera: { target: { x: 7.5, y: -0.6, z: 3.8 }, alpha: -1.15, beta: 1, radius: 26 },
      overlays: ['earthing'],
    },
  },
  {
    id: 'power',
    title: 'Посчитать весь дом',
    purpose: 'Понять, хватит ли ввода на вечер, когда включено всё.',
    inputs: ['Список приборов и их мощность', 'Условия подключения от сети'],
    materials: [],
    tools: [],
    equipment: [],
    people: ['Проектировщик', 'Электрик с лицензией'],
    visualChange:
      'Слева все приборы на одной фазе: высокий столбик. Справа те же приборы поделены на три фазы.',
    doneWhen: [
      'Записано, что может работать одновременно',
      'В заявке в сеть указаны фазы и мощность',
      'Заложен запас под машину и панели',
    ],
    commonMistakes: [
      {
        mistake: 'Выбрать ввод до списка приборов',
        consequence: 'Главный автомат отключает дом, когда готовят ужин и заряжают машину.',
      },
    ],
    view: wide('house-power'),
  },
  {
    id: 'panel',
    title: 'Что стоит в щите',
    purpose: 'Понять роль каждого аппарата, не открывая щит.',
    inputs: ['Список приборов и их мощность'],
    materials: ['distribution-board'],
    tools: ['multimeter', 'insulation-tester'],
    equipment: [],
    people: ['Электрик с лицензией'],
    visualChange: 'Схема, а не вид нашего щита: главный выключатель, УЗО, ряд автоматов и линии к группам.',
    doneWhen: ['Каждый аппарат подписан', 'Схема лежит в щите', 'Есть место для новых линий'],
    commonMistakes: [
      {
        mistake: 'Спрятать щит в шкаф с бытовой химией или над стиральной машиной',
        consequence: 'В аварии до выключателя не добраться, а влага портит контакты.',
      },
      {
        mistake: 'Заменить автомат на более мощный, чтобы не отключался',
        consequence: 'Теперь кабель перегреется раньше, чем сработает защита. Так начинаются пожары.',
      },
    ],
    view: scheme('panel-scheme'),
  },
  {
    id: 'rcd',
    title: 'Как УЗО замечает утечку',
    purpose: 'Увидеть разницу между защитой кабеля и защитой человека.',
    inputs: ['Линия с прибором'],
    materials: ['distribution-board'],
    tools: ['multimeter'],
    equipment: ['Прибор для проверки УЗО'],
    people: ['Электрик с лицензией'],
    visualChange: 'Ток идёт к прибору и обратно. Часть уходит в сторону, и числа перестают совпадать.',
    doneWhen: ['УЗО проверено прибором', 'Жильцы знают, где кнопка «Тест»'],
    commonMistakes: [
      {
        mistake: 'Поставить всё в доме на одно УЗО',
        consequence: 'Утечка в одном приборе выключает сразу весь дом, и искать её приходится в темноте.',
      },
    ],
    view: scheme('rcd-balance'),
  },
  {
    id: 'split',
    title: 'Разделить защиту',
    purpose: 'Сделать так, чтобы утечка во дворе не разморозила холодильник.',
    inputs: ['Список групп', 'Схема щита'],
    materials: ['distribution-board'],
    tools: [],
    equipment: [],
    people: ['Проектировщик', 'Электрик с лицензией'],
    visualChange:
      'Слева одно УЗО на весь дом: от одной утечки погасли все комнаты. Справа погас только двор.',
    doneWhen: ['Видно, какие группы отключит каждое УЗО', 'Холодильник и свет не зависят от уличных розеток'],
    commonMistakes: [
      {
        mistake: 'Поставить одно УЗО на весь дом ради экономии',
        consequence: 'Мокрая уличная розетка оставит дом без света и холодильника.',
      },
    ],
    view: wide('rcd-split'),
  },
  {
    id: 'bonding',
    title: 'Авария на корпусе',
    purpose: 'Понять, зачем нужен третий провод, по которому обычно ничего не течёт.',
    inputs: ['Заземлитель', 'Шина в щите'],
    materials: ['earthing-conductor', 'copper-cable'],
    tools: ['multimeter'],
    equipment: [],
    people: ['Электрик с лицензией'],
    visualChange:
      'Фаза коснулась корпуса машины. Красный ток уходит по защитному проводу мимо человека, и УЗО отключает линию.',
    doneWhen: [
      'Непрерывность защитного провода измерена у каждой розетки',
      'Трубы, арматура и другие металлические части из проекта соединены с шиной',
    ],
    commonMistakes: [
      {
        mistake: 'Подключить прибор через переходник без заземления',
        consequence: 'Защитный провод обрывается, и корпус снова ждёт руки.',
      },
    ],
    view: { ...scheme('fault-earthed'), camera: { ...SCHEME_CAMERA, target: { x: 7.4, y: 0.95, z: -4 } } },
  },
  {
    id: 'bathroom',
    title: 'Отодвинуть розетку от воды',
    purpose: 'Назвать место фена и зеркала до штукатурки.',
    inputs: ['План ванной с размерами', 'Место ванны и душа'],
    materials: ['socket-switch'],
    tools: [],
    equipment: [],
    people: ['Электрик с лицензией', 'Архитектор'],
    visualChange:
      'Красный объём вокруг ванны — особое место. Зелёная розетка отодвинута от края ванны на 2,5 метра и больше: это британский пример.',
    doneWhen: [
      'Расстояния проставлены на плане',
      'Цепи ванной защищены УЗО',
      'Светильник и вентилятор подходят для своего места',
    ],
    commonMistakes: [
      {
        mistake: 'Поставить розетку у раковины по привычке',
        consequence: 'Фен окажется в руке у человека, который стоит в воде.',
      },
    ],
    view: wide('bath-space'),
  },
  {
    id: 'circuits',
    title: 'Кабельные трассы',
    purpose: 'Привести отдельные линии в каждую комнату по путям, которые легко предсказать.',
    inputs: ['План мебели, розеток и света', 'Готовые перегородки'],
    materials: ['copper-cable', 'conduit'],
    tools: ['laser-level', 'rotary-hammer', 'insulation-tester'],
    equipment: ['Штроборез с промышленным пылесосом', 'Респиратор'],
    people: ['Электрик'],
    visualChange: 'Над коридором лежит общая трасса, от неё линии расходятся и спускаются по стенам.',
    doneWhen: [
      'Опуски вертикальны, повороты прямые',
      'Изоляция измерена до штукатурки',
      'Стены сфотографированы с рулеткой',
    ],
    commonMistakes: [
      {
        mistake: 'Вести кабель по стене наискосок, чтобы сэкономить метр',
        consequence: 'Через год его найдёт сверло: угадать такую трассу невозможно.',
      },
      {
        mistake: 'Прорезать глубокую штробу в тонкой перегородке или в колонне',
        consequence: 'Перегородка ослабнет, а в колонне можно задеть арматуру.',
      },
    ],
    operations: ['mep.cables'],
    view: {
      at: { operation: 'mep.cables' },
      layers: ['electrical', 'partitions', 'walls'],
      ghost: ['partitions', 'walls'],
      highlight: ['cable.trunk'],
      camera: { target: { x: 6.8, y: 1.2, z: 5 }, alpha: -2.05, beta: 0.85, radius: 20 },
      overlays: ['circuits'],
    },
  },
  {
    id: 'cable',
    title: 'Не растерять вольты по дороге',
    purpose: 'Увидеть, почему длинной линии нужен кабель толще.',
    inputs: ['Длина трассы, а не расстояние по прямой', 'Ток прибора'],
    materials: ['copper-cable'],
    tools: [],
    equipment: [],
    people: ['Проектировщик', 'Электрик с лицензией'],
    visualChange:
      'Четыре кабеля одной длины. Чем толще жила, тем ниже столбик потерь. Жёлтая линия — предел.',
    doneWhen: ['Посчитаны и нагрев, и потери напряжения', 'Сечение записано у каждой линии'],
    commonMistakes: [
      {
        mistake: 'Взять для навеса такой же кабель, как для розеток в комнате',
        consequence: 'Напряжение просядет, а часть оплаченной энергии уйдёт на нагрев кабеля.',
      },
    ],
    view: wide('voltage-loss'),
  },
  {
    id: 'lighting',
    title: 'Слои света',
    purpose: 'Дать каждому занятию свой свет, а не одну лампу на всё.',
    inputs: ['Расстановка мебели', 'Выводы кабеля'],
    materials: ['luminaire', 'socket-switch'],
    tools: ['cordless-drill', 'multimeter'],
    equipment: ['Стремянка'],
    people: ['Электрик', 'Дизайнер или хозяин'],
    visualChange: 'Жёлтые конусы — общий свет, оранжевая зона — столешница, розовая — акцент на стене.',
    doneWhen: [
      'Над каждой рабочей поверхностью свет падает спереди или сбоку',
      'Выключатель у входа находится рукой',
      'Лампы можно заменить с обычной стремянки',
    ],
    commonMistakes: [
      {
        mistake: 'Поставить двадцать точек сеткой по потолку',
        consequence: 'Комната яркая и плоская, глаза слепит, а на столешнице всё равно тень.',
      },
    ],
    operations: ['fit.electrical'],
    view: {
      at: { operation: 'fit.electrical' },
      layers: ['partitions', 'furniture', 'finishes', 'foundation', 'walls', 'frame'],
      ghost: ['walls', 'frame'],
      section: { axis: 'y', position: 2.55 },
      camera: { target: { x: 4.6, y: 0.8, z: 2.9 }, alpha: -1.45, beta: 0.72, radius: 15 },
      overlays: ['light'],
    },
  },
  {
    id: 'data',
    title: 'Интернет и точки доступа',
    purpose: 'Довести устойчивый сигнал до каждой комнаты железобетонного дома.',
    inputs: ['Место для слаботочного шкафа', 'Ввод оператора'],
    materials: ['data-cable', 'conduit'],
    tools: ['multimeter'],
    equipment: ['Тестер витой пары'],
    people: ['Монтажник слаботочных сетей'],
    visualChange: 'Фиолетовые кабели расходятся звездой, круги показывают примерную зону двух точек.',
    doneWhen: ['Каждый кабель подписан с двух сторон', 'Линии проверены тестером', 'В шкафу есть розетка'],
    commonMistakes: [
      {
        mistake: 'Положить кабель данных в одну трубу с силовым',
        consequence:
          'В сигнале появляются помехи, а повреждение одного кабеля становится опасным для другого.',
      },
    ],
    operations: ['mep.low-current'],
    view: {
      at: { operation: 'mep.low-current' },
      layers: ['low-current', 'partitions', 'walls', 'foundation'],
      ghost: ['partitions', 'walls'],
      camera: { target: { x: 7.3, y: 0.5, z: 4.6 }, alpha: -1.57, beta: 0.5, radius: 20 },
      overlays: ['data-star'],
    },
  },
  {
    id: 'smart',
    title: 'Правило умного дома',
    purpose: 'Увидеть, что автоматизация — это датчик, правило и устройство.',
    inputs: ['Слаботочный шкаф', 'Кабели к шторам и датчикам'],
    materials: ['data-cable', 'socket-switch'],
    tools: [],
    equipment: ['Контроллер, датчики, приводы'],
    people: ['Электрик', 'Настройщик автоматики'],
    visualChange: 'Стрелки идут от датчика в гостиной к шкафу и обратно к шторе на западном окне.',
    doneWhen: ['Всё важное работает и обычной кнопкой', 'Пароли и схема переданы хозяину'],
    commonMistakes: [
      {
        mistake: 'Сделать свет зависимым от сервера в интернете',
        consequence: 'Пропала связь — и лампа в коридоре не включается.',
      },
    ],
    view: {
      at: { operation: 'fit.electrical' },
      layers: ['partitions', 'low-current', 'openings', 'walls', 'foundation'],
      ghost: ['partitions', 'walls'],
      highlight: ['data.router'],
      camera: { target: { x: 3, y: 1.2, z: 4.8 }, alpha: -2.35, beta: 0.9, radius: 14 },
      overlays: ['smart'],
    },
  },
  {
    id: 'tests',
    title: 'Прочитать лист измерений',
    purpose: 'Понять, какие цифры должен показать электрик и что делать с плохой.',
    inputs: ['Законченные линии', 'Лист с измеренными значениями'],
    materials: ['copper-cable'],
    tools: [],
    equipment: [],
    people: ['Электрик с лицензией', 'Инспектор EAC'],
    visualChange:
      'Щит отключён. У каждой линии своё число изоляции. Красная линия во двор провалила проверку.',
    doneWhen: [
      'У каждой линии есть своё измеренное число, а не галочка',
      'УЗО проверено прибором',
      'Бумаги и схема щита у хозяина',
    ],
    commonMistakes: [
      {
        mistake: 'Принять слово «проверено» без цифр',
        consequence: 'Повреждение останется в стене до первой сырой зимы.',
      },
    ],
    view: wide('test-sheet'),
  },
]
