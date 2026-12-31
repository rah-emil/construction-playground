import type { StageView, Substage } from '@/domain/education'

/** Free-standing schemes: no house layers, the camera looks from the south. */
const SCHEME_CAMERA = { target: { x: 7.5, y: 1.2, z: -4 }, alpha: -1.57, beta: 1.45, radius: 8 }
const scheme = (overlay: string): StageView => ({
  at: { operation: 'mep.cables' },
  layers: [],
  camera: SCHEME_CAMERA,
  overlays: [overlay],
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
    id: 'panel',
    title: 'Что стоит в щите',
    purpose: 'Понять роль каждого аппарата, не открывая щит.',
    inputs: ['Список приборов и их мощность'],
    materials: ['distribution-board'],
    tools: ['multimeter', 'insulation-tester'],
    equipment: [],
    people: ['Электрик с лицензией'],
    visualChange: 'Увеличенный щит: главный выключатель, УЗО, ряд автоматов и линии к группам.',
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
]
