import type { EnvironmentRule } from '@/domain/environment'
import { atLeast } from '../levels'
import { highestGroundwater } from '../site'
import { isFrostSusceptible, mayContainLooseSand } from '../soils'

/** Soil, groundwater, frost in the ground, earthquakes. */
export const GROUND_RULES: EnvironmentRule[] = [
  {
    id: 'soil-needs-investigation',
    title: 'Грунт на картинке — ещё не грунт на участке',
    parameters: ['soil'],
    when: () => true,
    stageIds: [
      '04-land-selection',
      '06-geology-geotechnics',
      '08-site-suitability',
      '16-foundation-concepts',
    ],
    why:
      'Дом передаёт свой вес грунту, а слои меняются даже в пределах одного участка. Поэтому любой профиль здесь — только ' +
      'повод понять, что спросить у изыскателей.',
    reconsider: [
      'Сколько точек исследовать и до какой глубины',
      'Какие варианты основания вообще сравнивать',
    ],
    dataNeeded: [
      'Отчёт об изысканиях с разрезами',
      'Свойства каждого слоя по образцам',
      'Карты и отчёты геологической службы',
    ],
    specialists: ['Инженер-геолог', 'Геотехник'],
    severity: 'info',
  },
  {
    id: 'weak-soil-settlement',
    title: 'Слабый грунт: осадка важнее прочности',
    parameters: ['soil'],
    when: ({ soil }) => soil.bearing === 'none' || soil.bearing === 'low',
    stageIds: [
      '06-geology-geotechnics',
      '08-site-suitability',
      '13-permits-budget',
      '16-foundation-concepts',
      '17-foundation',
      '20-slabs-stairs-quality',
    ],
    why:
      'Мягкий, насыпной и органический грунт под весом дома сжимается сильно и долго. Если один угол садится больше ' +
      'другого, в стенах и плитах появляются трещины.',
    reconsider: [
      'Передать нагрузку на глубокий прочный слой или распределить её по площади',
      'Заменить слабый слой, если он тонкий',
      'Перенести дом в другую часть участка',
      'Резерв бюджета на основание',
    ],
    dataNeeded: [
      'Толщина слабого слоя в нескольких точках',
      'Сжимаемость грунта',
      'Прогноз общей и неравномерной осадки',
    ],
    specialists: ['Геотехник', 'Инженер-конструктор'],
    severity: 'critical',
  },
  {
    id: 'clay-slow-settlement',
    title: 'Глина оседает годами',
    parameters: ['soil'],
    when: ({ soil }) => ['clay', 'soft-saturated', 'expansive-clay'].includes(soil.id),
    stageIds: [
      '06-geology-geotechnics',
      '17-foundation',
      '22-openings-junctions',
      '34-handover',
      '35-operation',
    ],
    why:
      'Под нагрузкой вода медленно выжимается из пор глины, и грунт продолжает сжиматься уже после новоселья. Поэтому ' +
      'трещина может появиться не сразу.',
    reconsider: [
      'Гибкие вводы труб и деформационные швы',
      'Марки для наблюдения за осадкой',
      'Срок жёсткой отделки после возведения каркаса',
    ],
    dataNeeded: ['Испытание на консолидацию', 'Расчёт осадки во времени'],
    specialists: ['Геотехник', 'Инженер-конструктор', 'Геодезист'],
    severity: 'attention',
  },
  {
    id: 'expansive-clay-moisture',
    title: 'Набухающая глина движется вслед за влагой',
    parameters: ['soil'],
    when: ({ soil }) => soil.id === 'expansive-clay',
    stageIds: [
      '06-geology-geotechnics',
      '08-site-suitability',
      '16-foundation-concepts',
      '17-foundation',
      '18-underground-services',
      '25-water-drainage',
      '33-landscape',
      '35-operation',
    ],
    why:
      'Эта глина расширяется, когда намокает, и сжимается, когда сохнет. Опасна не сама вода, а перемена влажности: сезон ' +
      'дождей, полив, течь трубы, корни дерева.',
    reconsider: [
      'Глубину опирания относительно зоны сезонных изменений',
      'Жёсткость фундамента или зазор под ним',
      'Гибкие соединения труб и контроль утечек',
      'Полив, отмостку и посадку деревьев у стен',
    ],
    dataNeeded: [
      'Пластичность и давление набухания',
      'Глубина сезонного высыхания',
      'Состояние соседних домов',
      'Карта деревьев',
    ],
    specialists: ['Геотехник', 'Инженер-конструктор', 'Инженер по водоснабжению', 'Ландшафтный архитектор'],
    severity: 'critical',
  },
  {
    id: 'expansive-clay-season-contrast',
    title: 'Сухое лето и мокрая зима раскачивают глину',
    parameters: ['soil', 'precipitation'],
    when: ({ soil, climate }) => {
      const months = climate.monthlyPrecipitation
      return soil.id === 'expansive-clay' && Math.min(...months) < 15 && Math.max(...months) > 40
    },
    stageIds: [
      '07-water-climate-hazards',
      '16-foundation-concepts',
      '18-underground-services',
      '35-operation',
    ],
    why:
      'Летом почти нет дождей, и глина трескается, зимой ливни снова её насыщают. Чем больше разница между сезонами, тем ' +
      'больше ход грунта вверх и вниз.',
    reconsider: ['Сезон изысканий и начала работ', 'Как удержать влажность у стен постоянной круглый год'],
    dataNeeded: ['Замеры влажности грунта в разные сезоны', 'Помесячные осадки за много лет'],
    specialists: ['Геотехник', 'Инженер-геолог'],
    severity: 'attention',
  },
  {
    id: 'fill-history',
    title: 'Насыпь: кто, когда и чем засыпал?',
    parameters: ['soil'],
    when: ({ soil }) => soil.id === 'fill',
    stageIds: [
      '04-land-selection',
      '06-geology-geotechnics',
      '13-permits-budget',
      '15-setting-out-earthworks',
      '17-foundation',
    ],
    why:
      'Насыпь без контроля плотности оседает неравномерно и может скрывать мусор и пустоты. Насыпь, уложенная слоями с ' +
      'проверкой, ведёт себя иначе, но это нужно доказать документами.',
    reconsider: [
      'Глубину выемки до природного грунта',
      'Стоимость вывоза и замены',
      'Проверку уплотнения новой подсыпки',
    ],
    dataNeeded: ['История участка и старые снимки', 'Шурфы до природного грунта', 'Анализ на загрязнение'],
    specialists: ['Инженер-геолог', 'Геотехник', 'Эколог'],
    severity: 'critical',
  },
  {
    id: 'organic-decay',
    title: 'Торф и ил нельзя считать обычной опорой',
    parameters: ['soil'],
    when: ({ soil }) => soil.id === 'organic',
    stageIds: [
      '04-land-selection',
      '08-site-suitability',
      '16-foundation-concepts',
      '18-underground-services',
      '33-landscape',
      '35-operation',
    ],
    why:
      'Растительные остатки сильно сжимаются и постепенно разлагаются. Даже если дом стоит на сваях, вокруг оседают дорожки, ' +
      'трубы и терраса.',
    reconsider: [
      'Выемку слоя, опирание глубже или другой участок',
      'Вводы труб с запасом хода',
      'Конструкцию террасы и дорожек',
    ],
    dataNeeded: ['Толщина органики по всему участку', 'Содержание органики', 'Кислотность воды и грунта'],
    specialists: ['Геотехник', 'Инженер-конструктор', 'Инженер наружных сетей'],
    severity: 'critical',
  },
  {
    id: 'mixed-differential',
    title: 'Разный грунт под разными углами дома',
    parameters: ['soil'],
    when: ({ soil }) => soil.id === 'mixed',
    stageIds: [
      '06-geology-geotechnics',
      '09-architecture-layout',
      '10-structural-loads',
      '16-foundation-concepts',
      '17-foundation',
    ],
    why:
      'Если одна часть дома стоит на скале, а другая на мягком грунте, они осядут по-разному. Такая разница опаснее, чем ' +
      'равномерная осадка всего дома.',
    reconsider: [
      'Положение дома на участке',
      'Жёсткость основания',
      'Осадочные швы',
      'Опирание всех частей на один слой',
    ],
    dataNeeded: [
      'Разрезы под всем пятном дома',
      'Дополнительные скважины между точками',
      'Осмотр открытого котлована',
    ],
    specialists: ['Геотехник', 'Инженер-конструктор', 'Архитектор'],
    severity: 'critical',
  },
  {
    id: 'rock-excavation',
    title: 'Скала: копать трудно, опираться удобно',
    parameters: ['soil'],
    when: ({ soil }) => soil.id === 'rock',
    stageIds: [
      '13-permits-budget',
      '14-site-setup',
      '15-setting-out-earthworks',
      '18-underground-services',
      '26-electrical',
    ],
    why:
      'Скала почти не сжимается, но траншеи под трубы и кабели приходится долбить. Это меняет технику, срок и цену. ' +
      'Заземлению в сухой скале тоже труднее отдавать ток.',
    reconsider: [
      'Глубину и трассы подземных труб',
      'Способ разработки, шум и вибрацию',
      'Устройство заземления',
    ],
    dataNeeded: ['Глубина кровли скалы', 'Трещины и пустоты', 'Удельное сопротивление грунта'],
    specialists: ['Инженер-геолог', 'Подрядчик земляных работ', 'Инженер-электрик'],
    severity: 'attention',
  },
  {
    id: 'loose-pit-walls',
    title: 'Сыпучий грунт не держит стенку',
    parameters: ['soil'],
    when: ({ soil }) => ['sand', 'gravel', 'fill'].includes(soil.id),
    stageIds: ['14-site-setup', '15-setting-out-earthworks', '18-underground-services'],
    why:
      'Между зёрнами песка и гравия почти нет сцепления, поэтому вертикальная стенка может осыпаться без предупреждения. ' +
      'Кубометр грунта весит больше тонны и способен придавить человека.',
    reconsider: ['Откосы или крепление стенок', 'Место для отвала и проезда техники подальше от края'],
    dataNeeded: ['Тип грунта и вода на глубине копания', 'Нагрузки у бровки котлована'],
    specialists: ['Инженер по охране труда', 'Производитель работ', 'Геотехник'],
    severity: 'attention',
  },
  {
    id: 'permeable-soil-water',
    title: 'Проницаемый грунт быстро отдаёт и быстро приносит воду',
    parameters: ['soil', 'groundwaterDepth', 'groundwaterRise'],
    when: ({ soil, site }) => soil.permeability === 'high' && highestGroundwater(site) < 3,
    stageIds: ['07-water-climate-hazards', '15-setting-out-earthworks', '17-foundation', '33-landscape'],
    why:
      'Дождь через песок и гравий уходит быстро. Но ниже уровня грунтовых вод через те же поры в котлован идёт сильный ' +
      'приток, и насос может вынести частицы грунта.',
    reconsider: [
      'Глубину котлована относительно воды',
      'Способ водопонижения',
      'Можно ли впитывать дождь на участке',
    ],
    dataNeeded: ['Коэффициент фильтрации', 'Уровень воды в мокрый сезон'],
    specialists: ['Гидрогеолог', 'Геотехник'],
    severity: 'attention',
  },
  {
    id: 'impermeable-soil-rain',
    title: 'Плотный грунт не успевает впитать дождь',
    parameters: ['soil', 'precipitation'],
    when: ({ soil, climate }) =>
      soil.permeability === 'low' && Math.max(...climate.monthlyPrecipitation) >= 60,
    stageIds: [
      '07-water-climate-hazards',
      '12-systems-energy-design',
      '15-setting-out-earthworks',
      '25-water-drainage',
      '33-landscape',
    ],
    why:
      'Глина, суглинок и нетрещиноватая скала пропускают воду медленно. После ливня она остаётся на поверхности, стоит в ' +
      'котловане и течёт к дому.',
    reconsider: [
      'Уклоны поверхности от стен',
      'Куда отвести дождевую воду, если впитать её нельзя',
      'Защиту дна котлована от размокания',
    ],
    dataNeeded: ['Испытание на впитывание', 'Расчётная сила ливня', 'Точка разрешённого сброса воды'],
    specialists: ['Инженер по водоотведению', 'Гидрогеолог'],
    severity: 'attention',
  },
  {
    id: 'shallow-groundwater',
    title: 'Вода близко к фундаменту',
    parameters: ['groundwaterDepth', 'groundwaterRise'],
    when: ({ site }) => highestGroundwater(site) < 2,
    stageIds: [
      '07-water-climate-hazards',
      '08-site-suitability',
      '15-setting-out-earthworks',
      '16-foundation-concepts',
      '17-foundation',
      '18-underground-services',
    ],
    why:
      'Вода мешает копать, давит снизу и сбоку, поднимается по порам бетона и блоков. Ещё она уменьшает силу, с которой ' +
      'зёрна грунта прижаты друг к другу, то есть его прочность.',
    reconsider: [
      'Глубину основания и отказ от подвала',
      'Непрерывную гидроизоляцию',
      'Водопонижение и куда сбрасывать воду',
      'Всплытие пустых резервуаров',
    ],
    dataNeeded: ['Максимальный уровень за год', 'Химический состав воды', 'Влияние откачки на соседей'],
    specialists: ['Гидрогеолог', 'Геотехник', 'Инженер-конструктор'],
    severity: 'critical',
  },
  {
    id: 'groundwater-season',
    title: 'Сухая скважина летом ничего не гарантирует',
    parameters: ['groundwaterRise'],
    when: ({ site }) => site.groundwaterRise >= 1,
    stageIds: ['04-land-selection', '06-geology-geotechnics', '07-water-climate-hazards', '14-site-setup'],
    why:
      'После дождей или таяния снега вода поднимается. Если измерить её один раз в сухой месяц, проект будет рассчитан не на ' +
      'тот уровень.',
    reconsider: ['Месяц начала земляных работ', 'Какой уровень брать для проекта'],
    dataNeeded: ['Наблюдательная скважина хотя бы через один мокрый сезон', 'Данные ближайших скважин'],
    specialists: ['Гидрогеолог', 'Инженер-геолог'],
    severity: 'attention',
  },
  {
    id: 'saline-groundwater',
    title: 'Солёная вода у фундамента',
    parameters: ['groundwaterDepth', 'groundwaterRise', 'seaProximity'],
    when: ({ site, climate }) => atLeast(climate.seaProximity, 'high') && highestGroundwater(site) < 3,
    stageIds: [
      '07-water-climate-hazards',
      '16-foundation-concepts',
      '17-foundation',
      '18-underground-services',
    ],
    why:
      'У берега грунтовая вода может быть смешана с морской. Хлориды проходят через поры и трещины бетона к арматуре и ' +
      'запускают ржавчину, а сульфаты повреждают сам бетон.',
    reconsider: ['Состав и плотность бетона', 'Толщину защитного слоя', 'Гидроизоляцию подземной части'],
    dataNeeded: ['Хлориды и сульфаты в воде и грунте', 'Класс воздействия среды по проекту'],
    specialists: ['Инженер-конструктор', 'Технолог бетона', 'Гидрогеолог'],
    severity: 'attention',
  },
  {
    id: 'frost-heave',
    title: 'Морозное пучение: мороз, вода и подходящий грунт вместе',
    parameters: ['frostDepth', 'soil', 'groundwaterDepth', 'groundwaterRise', 'precipitation'],
    when: ({ climate, soil, site }) =>
      climate.frostDepth >= 0.2 &&
      isFrostSusceptible(soil) &&
      (highestGroundwater(site) < climate.frostDepth + 2 ||
        climate.monthlyPrecipitation.reduce((sum, value) => sum + value, 0) >= 600),
    stageIds: [
      '06-geology-geotechnics',
      '07-water-climate-hazards',
      '16-foundation-concepts',
      '17-foundation',
      '18-underground-services',
      '33-landscape',
    ],
    why:
      'Мелкий грунт при замерзании подтягивает воду снизу, и в нём растут линзы льда. Они поднимают фундамент, а весной он ' +
      'неравномерно опускается. Убери любое из трёх условий — и пучения почти не будет.',
    reconsider: [
      'Глубину подошвы относительно промерзания',
      'Замену пучинистого грунта чистым щебнем',
      'Дренаж и утепление грунта у фундамента',
      'Крыльцо, террасу и забор: они лёгкие и поднимаются первыми',
    ],
    dataNeeded: [
      'Расчётная глубина промерзания для района',
      'Доля пылеватых и глинистых частиц',
      'Уровень воды перед зимой',
    ],
    specialists: ['Геотехник', 'Инженер-конструктор'],
    severity: 'critical',
  },
  {
    id: 'frost-depth-pipes',
    title: 'Трубы и подошва в зоне промерзания',
    parameters: ['frostDepth'],
    when: ({ climate }) => climate.frostDepth > 0,
    stageIds: [
      '12-systems-energy-design',
      '15-setting-out-earthworks',
      '17-foundation',
      '18-underground-services',
      '25-water-drainage',
    ],
    why:
      'Вода в трубе при замерзании расширяется и рвёт её. Даже на непучинистом грунте глубина мороза влияет на траншеи, вводы ' +
      'и объём земляных работ.',
    reconsider: [
      'Глубину и утепление водопровода',
      'Место ввода труб в дом',
      'Объём выемки и обратной засыпки',
    ],
    dataNeeded: ['Местная глубина промерзания', 'Требования водоканала к вводу'],
    specialists: ['Инженер по водоснабжению', 'Геотехник'],
    severity: 'attention',
  },
  {
    id: 'seismic-design',
    title: 'Землетрясение толкает дом вбок',
    parameters: ['seismicity'],
    when: ({ site }) => atLeast(site.seismicity, 'medium'),
    stageIds: [
      '09-architecture-layout',
      '10-structural-loads',
      '11-seismic-design',
      '16-foundation-concepts',
      '19-concrete-frame',
      '20-slabs-stairs-quality',
      '21-masonry-walls',
      '22-openings-junctions',
    ],
    why:
      'Грунт резко движется, а масса дома по инерции отстаёт. Возникает горизонтальная сила, поэтому важны простая форма, ' +
      'ровное расположение жёстких элементов и надёжные узлы каркаса.',
    reconsider: [
      'Симметрию плана и расположение колонн',
      'Армирование узлов по проекту',
      'Связь перегородок и парапетов с каркасом',
      'Качество бетона и арматурных работ',
    ],
    dataNeeded: [
      'Сейсмическая зона по национальному приложению',
      'Тип грунта для сейсмического расчёта',
      'Класс важности здания',
    ],
    specialists: ['Инженер-конструктор', 'Геотехник', 'Архитектор'],
    severity: 'critical',
  },
  {
    id: 'seismic-soft-soil',
    title: 'Мягкий грунт меняет толчки',
    parameters: ['seismicity', 'soil'],
    when: ({ site, soil }) => atLeast(site.seismicity, 'medium') && ['none', 'low'].includes(soil.bearing),
    stageIds: [
      '06-geology-geotechnics',
      '08-site-suitability',
      '11-seismic-design',
      '16-foundation-concepts',
    ],
    why:
      'Сейсмические волны в мягких слоях часто усиливаются и длятся дольше, чем на скале. Два одинаковых дома в одном районе ' +
      'могут получить разную нагрузку.',
    reconsider: ['Место дома на участке', 'Исходные данные сейсмического расчёта'],
    dataNeeded: [
      'Скорость поперечных волн в верхних слоях',
      'Карты сейсмического микрорайонирования, если они есть',
    ],
    specialists: ['Геотехник', 'Сейсмолог', 'Инженер-конструктор'],
    severity: 'critical',
  },
  {
    id: 'seismic-services',
    title: 'Оборудование тоже нужно закрепить',
    parameters: ['seismicity'],
    when: ({ site }) => atLeast(site.seismicity, 'high'),
    stageIds: [
      '23-flat-roof',
      '27-hvac-fire',
      '28-hot-water-solar',
      '31-doors-sanitary-kitchen',
      '35-operation',
    ],
    why:
      'Каркас может выдержать толчок, а бак на крыше, шкаф или кондиционер — упасть. Повреждённые трубы и кабели вызывают ' +
      'потоп и пожар.',
    reconsider: [
      'Крепление бака и солнечных панелей',
      'Крепление высокой мебели',
      'Гибкие подводки и доступные отключающие краны',
    ],
    dataNeeded: ['Масса оборудования', 'Несущая способность мест крепления', 'Инструкции производителей'],
    specialists: ['Инженер-конструктор', 'Инженер систем ОВК', 'Монтажник солнечных систем'],
    severity: 'attention',
  },
  {
    id: 'liquefaction-assessed',
    title: 'По данным участка возможно разжижение',
    parameters: ['liquefaction'],
    when: ({ site }) => atLeast(site.liquefaction, 'medium'),
    stageIds: [
      '06-geology-geotechnics',
      '08-site-suitability',
      '11-seismic-design',
      '16-foundation-concepts',
    ],
    why:
      'При сильной тряске вода в рыхлом песке не успевает уйти и начинает держать зёрна на весу. На короткое время грунт теряет ' +
      'опору, дом может наклониться, а пустые резервуары — всплыть.',
    reconsider: [
      'Другое место на участке',
      'Уплотнение или дренирование грунта',
      'Опирание ниже опасного слоя',
      'Подземные трубы и резервуары',
    ],
    dataNeeded: ['Зондирование по глубине', 'Состав песка', 'Уровень воды', 'Расчётное землетрясение'],
    specialists: ['Геотехник', 'Инженер-конструктор', 'Сейсмолог'],
    severity: 'critical',
  },
  {
    id: 'liquefaction-conditions',
    title: 'Сошлись условия для разжижения — нужна проверка',
    parameters: ['soil', 'groundwaterDepth', 'groundwaterRise', 'seismicity'],
    when: ({ soil, site }) =>
      mayContainLooseSand(soil) && highestGroundwater(site) < 5 && atLeast(site.seismicity, 'medium'),
    stageIds: [
      '06-geology-geotechnics',
      '08-site-suitability',
      '11-seismic-design',
      '16-foundation-concepts',
    ],
    why:
      'Разжижение требует трёх вещей: рыхлого песчаного слоя, воды в порах и сильной тряски. Здесь возможны все три. ' +
      'Плотный песок или вода на большой глубине изменили бы вывод.',
    reconsider: [
      'Программу изысканий: добавить проверку разжижения',
      'Выбор основания — только после её результата',
    ],
    dataNeeded: [
      'Плотность песка по зондированию',
      'Уровень воды в мокрый сезон',
      'Сейсмические данные района',
    ],
    specialists: ['Геотехник', 'Инженер-геолог'],
    severity: 'critical',
  },
  {
    id: 'liquefaction-contradiction',
    title: 'Исходные данные спорят друг с другом',
    parameters: ['liquefaction', 'soil', 'groundwaterDepth', 'groundwaterRise', 'seismicity'],
    when: ({ soil, site }) =>
      atLeast(site.liquefaction, 'medium') &&
      (!mayContainLooseSand(soil) || highestGroundwater(site) > 15 || site.seismicity === 'none'),
    stageIds: ['05-survey-relief', '06-geology-geotechnics', '08-site-suitability'],
    why:
      'Указан риск сейсмического разжижения, но нет одного из его обычных условий: рыхлого песка, воды в порах или землетрясений. В жизни такое ' +
      'расхождение значит, что карта слишком общая или данные относятся к другому месту.',
    reconsider: ['Какому источнику верить и почему', 'Нужны ли дополнительные скважины'],
    dataNeeded: ['Масштаб и дата карты', 'Координаты скважин', 'Независимая проверка отчёта'],
    specialists: ['Инженер-геолог', 'Геотехник'],
    severity: 'info',
  },
]
