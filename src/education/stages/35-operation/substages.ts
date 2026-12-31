import type { Substage } from '@/domain/education'

export const substages: Substage[] = [
  {
    id: 'calendar',
    title: 'Календарь дома',
    purpose: 'Превратить уход из героических ремонтов в короткие привычные проверки.',
    inputs: ['Папка дома с инструкциями', 'Телефон с напоминаниями', 'Полчаса в месяц'],
    materials: ['smoke-detector', 'sealant', 'roof-drain'],
    tools: ['moisture-meter'],
    equipment: ['Фонарь', 'Фотоаппарат или телефон'],
    people: ['Владелец', 'Мастер по кондиционерам', 'Электрик для периодической проверки'],
    visualChange:
      'На доме цветные метки: зелёные — раз в месяц, оранжевые — весной и осенью, синие — раз в год.',
    doneWhen: ['Даты стоят в календаре', 'У каждой проверки есть фото или запись', 'Записан телефон мастера'],
    commonMistakes: [
      {
        mistake: 'Осматривать дом, только когда что-то случилось',
        consequence: 'Протечка успевает намочить утеплитель, и вместо герметика покупают ремонт.',
      },
    ],
    view: {
      at: 'complete',
      camera: { target: { x: 7.8, y: 1.6, z: 3.5 }, alpha: -1.05, beta: 1.1, radius: 26 },
      overlays: ['calendar'],
    },
  },
  {
    id: 'before-rain',
    title: 'Осень: подготовка к дождям',
    purpose: 'Освободить воде весь путь от крыши до земли, прежде чем придёт первый ливень.',
    inputs: ['Безопасный выход на крышу', 'Сухая погода без ветра'],
    materials: ['roof-drain', 'roof-gravel', 'parapet-coping'],
    tools: ['harness'],
    equipment: ['Ведро и перчатки', 'Садовый шланг для пробы'],
    people: ['Владелец с земли', 'Кровельщик или обученный работник на крыше'],
    visualChange:
      'Синие стрелки показывают путь дождя: по уклону к воронке, вниз по трубе и дальше от стены.',
    doneWhen: [
      'Воронки и трубы чистые, вода из шланга уходит сразу',
      'Нет вздутий, проколов и отставших краёв ковра',
      'Земля и плитка у стены наклонены от дома',
    ],
    commonMistakes: [
      {
        mistake: 'Оставить воронку «ещё на недельку»',
        consequence: 'Вода копится между парапетами и давит на каждую мелкую щель ковра.',
      },
      {
        mistake: 'Подняться на крышу одному и в ветер',
        consequence: 'Уборка листьев не стоит падения. Осмотр с земли и с дрона тоже осмотр.',
      },
    ],
    view: {
      at: 'complete',
      layers: [
        'roof',
        'waterproofing',
        'facade',
        'insulation',
        'walls',
        'openings',
        'sewer',
        'terrain',
        'landscape',
      ],
      camera: { target: { x: 10.5, y: 2.2, z: 4.4 }, alpha: -0.6, beta: 0.82, radius: 21 },
      overlays: ['rain-path'],
    },
  },
  {
    id: 'systems-care',
    title: 'Уход за системами',
    purpose: 'Сохранить чистыми воду и воздух, а оборудованию продлить жизнь.',
    inputs: ['Инструкции производителей', 'Журнал обслуживания'],
    materials: ['split-ac', 'hot-water-tank', 'ventilation-fan', 'pv-module'],
    tools: ['multimeter', 'anemometer'],
    equipment: ['Мягкая щётка и пылесос'],
    people: ['Владелец', 'Мастер по холодильному оборудованию', 'Сантехник', 'Электрик'],
    visualChange: 'Стены прозрачны. Метки стоят у бака, наружных блоков, главного крана, вытяжки и колодца.',
    doneWhen: [
      'Главный кран закрывается полностью',
      'Из трубки кондиционера капает снаружи, а не в стене',
      'Вытяжка тянет, решётка чистая',
      'Кнопка «Тест» отключает УЗО',
    ],
    commonMistakes: [
      {
        mistake: 'Чистить фильтр или решётку при включённом питании',
        consequence: 'Вентилятор может запуститься под рукой, а влажная тряпка окажется рядом с проводами.',
      },
      {
        mistake: 'Опустить бак до 45 °C ради экономии',
        consequence: 'Тёплая стоячая вода удобна для легионелл. Экономят утеплением бака и смесителем.',
      },
      {
        mistake: 'Не трогать главный кран годами',
        consequence: 'В день аварии он не повернётся.',
      },
    ],
    view: {
      at: 'complete',
      layers: [
        'plumbing',
        'sewer',
        'hvac',
        'ventilation',
        'solar',
        'walls',
        'partitions',
        'roof',
        'foundation',
      ],
      ghost: ['walls', 'partitions', 'roof', 'foundation'],
      camera: { target: { x: 6.2, y: 1.8, z: 7.6 }, alpha: 1.95, beta: 1.08, radius: 21 },
      overlays: ['systems-care'],
    },
  },
  {
    id: 'read-cracks',
    title: 'Читаем трещины',
    purpose: 'По рисунку и росту трещины понять, это отделка или движение дома.',
    inputs: ['Линейка или карта толщины трещин', 'Карандаш', 'Дата'],
    materials: ['cement-plaster', 'fibreglass-mesh'],
    tools: ['tape-measure', 'optical-level'],
    equipment: ['Маяки на трещину (crack gauges)'],
    people: ['Владелец ведёт запись', 'Инженер-конструктор делает вывод'],
    visualChange: 'Перед домом четыре образца стен: сетка, трещина от окна, лесенка и крест.',
    doneWhen: [
      'Концы трещины отмечены карандашом с датой',
      'Ширина записана в самом широком месте',
      'Через несколько месяцев измерение повторили',
    ],
    commonMistakes: [
      {
        mistake: 'Остаться в доме с треснувшей колонной после землетрясения',
        consequence: 'Повторный толчок может добить её. Выходят сразу и ждут осмотра инженера.',
      },
      {
        mistake: 'Заделать трещину в день, когда её заметили',
        consequence: 'Исчезает единственный бесплатный измерительный прибор, а причина остаётся.',
      },
    ],
    view: {
      at: 'complete',
      layers: ['walls', 'openings', 'facade', 'roof', 'insulation', 'terrain'],
      ghost: ['walls', 'openings', 'facade', 'roof', 'insulation'],
      camera: { target: { x: 7.5, y: 1, z: -8 }, alpha: -1.5708, beta: 1.2, radius: 21 },
      overlays: ['crack-samples'],
    },
  },
  {
    id: 'year-1',
    title: 'Через 1 год: дом сохнет',
    purpose: 'Отличить нормальную притирку нового дома от дефекта, пока действует гарантия.',
    inputs: ['Ведомость дефектов с приёмки', 'Условия гарантии'],
    materials: ['gypsum-plaster', 'wall-putty', 'interior-paint'],
    tools: ['moisture-meter', 'putty-knife'],
    equipment: [],
    people: ['Владелец', 'Подрядчик по гарантии'],
    visualChange:
      'Гостиная в разрезе, вид изнутри. Вода выходит из стяжки и стен, у окна и потолка видны тонкие трещины.',
    doneWhen: [
      'Пройден полный сезон: лето и дожди',
      'Замечания отправлены подрядчику письменно до конца гарантии',
      'Косметику делают после высыхания',
    ],
    commonMistakes: [
      {
        mistake: 'Не проветривать новый дом, «чтобы не выпускать прохладу»',
        consequence: 'Строительная влага остаётся внутри и оседает в холодных углах.',
      },
    ],
    view: {
      at: 'complete',
      layers: ['walls', 'frame', 'slab', 'openings', 'finishes', 'foundation', 'partitions', 'furniture'],
      section: { axis: 'z', position: 3.2 },
      camera: { target: { x: 7.7, y: 1.45, z: 0.6 }, alpha: 1.45, beta: 1.36, radius: 9.5 },
      overlays: ['age-1'],
    },
  },
  {
    id: 'year-5',
    title: 'Через 5 лет: солнце и вода',
    purpose: 'Обновить мягкие и тонкие материалы раньше, чем за них зайдёт вода.',
    inputs: ['Фотографии первого года для сравнения'],
    materials: ['sealant', 'facade-render', 'tile-grout', 'interior-paint'],
    tools: ['moisture-meter', 'putty-knife'],
    equipment: ['Вышка-тура для фасада'],
    people: ['Фасадчик', 'Мастер по окнам', 'Владелец'],
    visualChange: 'Крупно южная стена: отставший герметик, выцветшая полоса, водоросли внизу и шов террасы.',
    doneWhen: [
      'Старый герметик вырезан, а не закрыт сверху новым',
      'Причина мокрого низа стены устранена',
      'Затирка в душе целая',
    ],
    commonMistakes: [
      {
        mistake: 'Закрасить тёмный низ стены',
        consequence: 'Брызги продолжают мочить стену, и пятно вернётся вместе с отслоившейся краской.',
      },
    ],
    view: {
      at: 'complete',
      layers: ['walls', 'openings', 'facade', 'insulation', 'roof', 'terrain', 'landscape', 'frame'],
      camera: { target: { x: 11.8, y: 1.2, z: -0.4 }, alpha: -1.3, beta: 1.22, radius: 10 },
      overlays: ['age-5'],
    },
  },
  {
    id: 'year-10',
    title: 'Через 10 лет: крыша и оборудование',
    purpose: 'Запланировать замену техники и ремонт ковра, не дожидаясь аварии в августе.',
    inputs: ['Фонд ремонта', 'Журнал обслуживания', 'Отчёт кровельщика'],
    materials: ['bitumen-membrane', 'split-ac', 'hot-water-tank', 'smoke-detector'],
    tools: ['thermal-camera', 'torch', 'hot-air-welder'],
    equipment: ['Подъёмник для материалов'],
    people: ['Кровельщик', 'Мастер по кондиционерам', 'Электрик', 'Сантехник'],
    visualChange:
      'Гравий убран. На ковре видны вздутие, лужа и заплата, отмечены старые наружные блоки и бак.',
    doneWhen: [
      'Кровлю осмотрел специалист и дал письменный прогноз',
      'Датчики дыма заменены',
      'Электроустановку проверил электрик',
    ],
    commonMistakes: [
      {
        mistake: 'Наклеить третий слой поверх мокрого утеплителя',
        consequence: 'Вода заперта между слоями, а новый ковёр вздуется в первую же жару.',
      },
    ],
    view: {
      at: 'complete',
      layers: [
        'waterproofing',
        'solar',
        'hvac',
        'facade',
        'insulation',
        'walls',
        'openings',
        'frame',
        'slab',
      ],
      camera: { target: { x: 8.6, y: 3.4, z: 5.2 }, alpha: -0.95, beta: 0.72, radius: 20 },
      overlays: ['age-10'],
    },
  },
  {
    id: 'year-25',
    title: 'Через 25 лет: что внутри бетона',
    purpose: 'Заметить коррозию арматуры по поверхности, пока её лечат, а не усиливают каркас.',
    inputs: ['Исполнительные чертежи каркаса', 'История протечек'],
    materials: ['rebar-b500', 'ready-mix-concrete', 'aluminium-window'],
    tools: ['cover-meter', 'rebound-hammer'],
    equipment: ['Набор для пробы на карбонизацию у лаборатории'],
    people: ['Инженер-конструктор', 'Лаборатория', 'Ремонтная бригада по бетону'],
    visualChange:
      'Угловая колонна крупно, бетон прозрачен: ржавый стержень распирает и раскалывает защитный слой.',
    doneWhen: [
      'Инженер определил глубину и причину повреждения',
      'Источник воды устранён до ремонта бетона',
      'Составлен план на окна, трубы и кровлю',
    ],
    commonMistakes: [
      {
        mistake: 'Замазать ржавое пятно цементом',
        consequence: 'Сталь продолжает ржаветь и через пару зим сбросит заплату вместе со старым бетоном.',
      },
    ],
    view: {
      at: 'complete',
      layers: ['frame', 'rebar', 'foundation'],
      ghost: ['frame'],
      camera: { target: { x: 14.95, y: 1.1, z: 0.15 }, alpha: -0.5, beta: 1.35, radius: 2.9 },
      overlays: ['age-25'],
    },
  },
]
