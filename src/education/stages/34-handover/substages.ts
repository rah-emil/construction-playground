import type { Substage } from '@/domain/education'

/** Seen from the north-west: technical room, bathrooms and the pipe to the street are in front. */
const NORTH = { alpha: 2.05, beta: 0.95 }

export const substages: Substage[] = [
  {
    id: 'test-water',
    title: 'Вода и стоки под нагрузкой',
    purpose: 'Убедиться, что чистая вода не теряется, а грязная уходит вся и без запаха.',
    inputs: [
      'Протокол испытания труб до закрытия стен',
      'Приборы подключены',
      'Наружная канализация присоединена',
    ],
    materials: ['pex-pipe', 'pvc-sewer-pipe', 'inspection-chamber'],
    tools: ['pressure-test-pump', 'moisture-meter'],
    equipment: ['Ёмкость с подкрашенной водой для проливки'],
    people: ['Сантехник', 'Инженер-механик', 'Владелец'],
    visualChange:
      'Стены прозрачны. Синие стрелки — вода от коллектора к приборам, коричневая — сток до смотрового колодца.',
    doneWhen: [
      'Давление стабильно при закрытых кранах, результат записан',
      'Все приборы включали одновременно, протечек нет',
      'В колодце вода прошла без задержки',
      'Система промыта, горячая вода приходит нужной температуры',
    ],
    commonMistakes: [
      {
        mistake: 'Открыть один кран и решить, что всё работает',
        consequence: 'Слабый слив и падение напора видны только при нескольких приборах сразу.',
      },
      {
        mistake: 'Пропустить промывку труб',
        consequence: 'Стружка и песок забивают картриджи смесителей, а грязь помогает бактериям.',
      },
    ],
    view: {
      at: { operation: 'handover.tests' },
      layers: ['plumbing', 'sewer', 'furniture', 'walls', 'partitions', 'foundation'],
      ghost: ['walls', 'partitions', 'foundation'],
      camera: { target: { x: 4.6, y: 0.5, z: 8 }, ...NORTH, radius: 16 },
      overlays: ['test-water'],
    },
  },
  {
    id: 'test-electrical',
    title: 'Электрика: осмотр и измерения',
    purpose:
      'Проверить приборами, что защита, заземление и проводка работают, как задумал проект. Это снижает риск удара током и пожара, но не убирает его совсем.',
    inputs: ['Схема щита', 'Все розетки и светильники установлены', 'Лицензированный электрик'],
    materials: ['distribution-board', 'earthing-conductor', 'socket-switch', 'copper-cable'],
    tools: ['multimeter', 'insulation-tester'],
    equipment: ['Прибор для проверки УЗО и заземления'],
    people: ['Электрик с лицензией', 'Инженер-электрик', 'Инспектор EAC'],
    visualChange:
      'Видны только щит, кабели, заземлитель и солнечные панели. Подписано, что проверяют в каждой точке.',
    doneWhen: [
      'Протокол измерений подписан',
      'УЗО проверено прибором',
      'Каждая линия в щите подписана по-человечески: «кухня, розетки»',
      'EAC приняла установку',
    ],
    commonMistakes: [
      {
        mistake: 'Нажать кнопку «Тест» и считать УЗО проверенным',
        consequence: 'Кнопка проверяет механизм. Время и ток срабатывания показывает только прибор.',
      },
      {
        mistake: 'Оставить автоматы без подписей',
        consequence: 'В аварии линию ищут перебором, теряя минуты.',
      },
    ],
    view: {
      at: { operation: 'handover.tests' },
      layers: ['electrical', 'solar', 'walls', 'partitions', 'foundation', 'roof'],
      ghost: ['walls', 'partitions', 'foundation', 'roof'],
      highlight: ['electrical.panel', 'earthing.ring'],
      camera: { target: { x: 7, y: 1, z: 5 }, alpha: -2.2, beta: 0.95, radius: 26 },
      overlays: ['test-electrical'],
    },
  },
  {
    id: 'test-air',
    title: 'Вентиляция и датчики дыма',
    purpose: 'Проверить, что воздух движется по всему пути, а тревогу слышно в каждой спальне.',
    inputs: ['Вентиляторы подключены', 'Двери навешены', 'Датчики установлены'],
    materials: ['ventilation-fan', 'ventilation-duct', 'smoke-detector', 'split-ac'],
    tools: ['anemometer'],
    equipment: [],
    people: ['Наладчик вентиляции', 'Владелец'],
    visualChange:
      'Крыша срезана. Стрелки идут из спален через коридор и щель под дверью к вентилятору санузла.',
    doneWhen: [
      'Расход измерен на решётке и сверен с проектом',
      'Измерение сделано при закрытых дверях',
      'Конденсат кондиционеров стекает наружу',
      'Все датчики дыма дали сигнал',
    ],
    commonMistakes: [
      {
        mistake: 'Приложить к решётке листок бумаги и на этом закончить',
        consequence: 'Листок держится и при слабом потоке. Тяга есть, а влага после душа остаётся.',
      },
    ],
    view: {
      at: { operation: 'handover.tests' },
      layers: ['walls', 'partitions', 'openings', 'frame', 'furniture', 'finishes', 'ventilation', 'slab'],
      section: { axis: 'y', position: 2.5 },
      camera: { target: { x: 9.6, y: 0.6, z: 5.8 }, alpha: -1.57, beta: 0.45, radius: 18 },
      overlays: ['test-air'],
    },
  },
  {
    id: 'defects-outside',
    title: 'Поиск дефектов снаружи',
    purpose: 'Найти места, через которые вода попадёт в дом, пока подрядчик ещё на площадке.',
    inputs: ['Леса сняты', 'Дневной боковой свет', 'Желательно сразу после дождя или поливки из шланга'],
    materials: ['sealant', 'facade-render', 'parapet-coping'],
    tools: ['spirit-level', 'thermal-camera', 'moisture-meter'],
    equipment: [],
    people: ['Независимый инспектор', 'Прораб', 'Владелец'],
    visualChange:
      'На фасаде и террасе отмечены пять учебных дефектов: трещина, потёки, лужа, шов и отслоение.',
    doneWhen: [
      'Обойдены четыре фасада и отмостка, крышу осмотрел специалист',
      'У каждого дефекта есть место, фото, размер и срок',
      'Причина названа, а не только закрашена',
    ],
    commonMistakes: [
      {
        mistake: 'Смотреть стену прямо в полдень',
        consequence:
          'Без косой тени не видно волн и отслоений. Утром и вечером та же стена рассказывает больше.',
      },
      {
        mistake: 'Записать «косяк у окна»',
        consequence: 'Через неделю никто не поймёт, где это и что исправлять.',
      },
    ],
    view: {
      at: { operation: 'handover.tests' },
      camera: { target: { x: 9, y: 1.5, z: 0.4 }, alpha: -1.2, beta: 1.24, radius: 16.5 },
      overlays: ['defects-outside'],
    },
  },
  {
    id: 'rooms',
    title: 'Приёмка по комнатам',
    purpose: 'Принять дом по частям и сразу видеть, где вопрос закрыт, а где нет.',
    inputs: ['План дома', 'Договор и проект', 'Ведомость дефектов'],
    materials: ['internal-door', 'porcelain-tile', 'interior-paint'],
    tools: ['spirit-level', 'tape-measure', 'laser-level'],
    equipment: [],
    people: ['Владелец', 'Прораб', 'Независимый инспектор'],
    visualChange: 'Пол комнат окрашен: зелёный — принято, жёлтый — есть замечание, красный — не принято.',
    doneWhen: [
      'В каждой комнате проверены пол, стены, потолок, окна, двери, розетки, вода',
      'Комнаты с красным статусом исправлены и осмотрены повторно',
      'Ведомость подписали обе стороны',
    ],
    commonMistakes: [
      {
        mistake: 'Подписать общий акт «претензий нет», а список обсудить устно',
        consequence: 'Подпись остаётся, обещание — нет.',
      },
    ],
    view: {
      at: { operation: 'handover.tests' },
      layers: [
        'walls',
        'partitions',
        'openings',
        'frame',
        'furniture',
        'finishes',
        'slab',
        'facade',
        'insulation',
      ],
      section: { axis: 'y', position: 1.9 },
      camera: { target: { x: 7.5, y: 0.3, z: 4.7 }, alpha: -1.5708, beta: 0.22, radius: 24 },
      overlays: ['room-status'],
    },
  },
  {
    id: 'as-built',
    title: 'Исполнительные чертежи',
    purpose: 'Сохранить карту того, что навсегда скрыли бетон, стяжка и плитка.',
    inputs: ['Проект с пометками монтажников', 'Фотографии до закрытия', 'Акты и протоколы всех этапов'],
    materials: ['pex-pipe', 'pvc-sewer-pipe', 'copper-cable', 'underfloor-pipe'],
    tools: ['tape-measure', 'laser-level', 'total-station'],
    equipment: [],
    people: ['Проектировщики', 'Подрядчик', 'Координатор безопасности'],
    visualChange: 'Отделка исчезла. Видны трубы и кабели, размеры до стен и зоны, где нельзя сверлить.',
    doneWhen: [
      'Изменения стройки перенесены на чертежи',
      'У каждой скрытой трассы есть размер от стены или угла',
      'Есть список оборудования с моделями и инструкциями',
      'Копия хранится вне дома',
    ],
    commonMistakes: [
      {
        mistake: 'Положить в папку исходный проект',
        consequence: 'Трубу на стройке сдвинули на 40 см, и саморез попадёт именно в неё.',
      },
    ],
    operations: ['handover.tests'],
    view: {
      at: { operation: 'handover.tests' },
      layers: ['plumbing', 'sewer', 'electrical', 'low-current', 'hvac', 'walls', 'foundation'],
      ghost: ['walls', 'foundation'],
      camera: { target: { x: 5, y: 0.2, z: 7 }, alpha: 1.75, beta: 0.72, radius: 19 },
      overlays: ['as-built'],
    },
  },
  {
    id: 'final-cost',
    title: 'Итоговая стоимость',
    purpose: 'Сверить, за что заплатили, с тем, что построено, и закрыть расчёты.',
    inputs: ['Договорная смета', 'Согласованные изменения', 'Счета и акты', 'Ведомость дефектов'],
    materials: [],
    tools: [],
    equipment: [],
    people: ['Сметчик (quantity surveyor)', 'Владелец', 'Подрядчик'],
    visualChange: 'Перед домом стоят столбцы: высота — доля каждой группы работ в смете текущей модели.',
    doneWhen: [
      'Каждое отличие от договора объяснено письменным изменением',
      'Объёмы сверены с исполнительными чертежами',
      'Последний платёж связан с закрытием ведомости дефектов',
    ],
    commonMistakes: [
      {
        mistake: 'Сравнивать только общую сумму',
        consequence: 'Экономия на утеплителе прячется за перерасходом на плитке: итог похож, дом другой.',
      },
    ],
    view: {
      at: { operation: 'handover.tests' },
      ghost: ['facade', 'walls', 'roof', 'openings', 'insulation', 'waterproofing', 'solar', 'slab', 'frame'],
      layers: [
        'facade',
        'walls',
        'roof',
        'openings',
        'insulation',
        'waterproofing',
        'solar',
        'slab',
        'frame',
        'terrain',
      ],
      camera: { target: { x: 7.5, y: 2.1, z: -4 }, alpha: -1.5708, beta: 1.3, radius: 22 },
      overlays: ['final-cost'],
    },
  },
  {
    id: 'commissioning',
    title: 'Ввод в эксплуатацию',
    purpose: 'Получить свидетельство, что дом построен по разрешению, и только потом передать его жильцам.',
    inputs: ['Протоколы испытаний', 'Исполнительные чертежи', 'Подтверждения инженеров'],
    materials: [],
    tools: [],
    equipment: [],
    people: ['Архитектор или инженер надзора', 'EOA Лимасола', 'EAC', 'Владелец'],
    visualChange: 'Перед готовым домом пять отметок показывают порядок: от испытаний до папки дома и ключей.',
    doneWhen: [
      'Заявление A9 подано не позже 21 дня после окончания работ',
      'Финальное свидетельство получено на дом или на ту часть, куда въезжают',
      'Электроустановка принята EAC',
      'Владелец получил досье безопасности, инструкции и ключи',
      'Жильцам показали, где перекрыть воду и отключить питание',
    ],
    commonMistakes: [
      {
        mistake: 'Подать заявление и сразу въехать',
        consequence:
          'Закон запрещает жить в доме, пока свидетельство не выдано. А незаявленные изменения всплывут при продаже дома или в банке, когда подрядчика уже не найти.',
      },
    ],
    view: {
      at: 'complete',
      camera: { target: { x: 7.5, y: 1.4, z: -2 }, alpha: -1.5, beta: 1.2, radius: 27 },
      overlays: ['milestones'],
    },
  },
]
