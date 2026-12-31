import type { EnvironmentRule } from '@/domain/environment'
import { annualPrecipitation } from '../climates'
import { atLeast } from '../levels'

/** Temperature, moisture, sun, wind, snow, salt. */
export const CLIMATE_RULES: EnvironmentRule[] = [
  {
    id: 'cold-heat-loss',
    title: 'Чем холоднее зима, тем дороже каждый мостик холода',
    parameters: ['minTemperature'],
    when: ({ climate }) => climate.minTemperature <= 0,
    stageIds: [
      '02-building-physics',
      '12-systems-energy-design',
      '21-masonry-walls',
      '22-openings-junctions',
      '23-flat-roof',
      '24-windows-airtightness',
      '27-hvac-fire',
      '32-facade',
    ],
    why:
      'Поток тепла растёт вместе с разницей температур внутри и снаружи. На холодных углах и вокруг окон внутренняя поверхность ' +
      'остывает, и там появляется конденсат.',
    reconsider: [
      'Толщину утеплителя стен и крыши',
      'Непрерывность утепления у плит, колонн и окон',
      'Класс окон и герметичность',
      'Мощность отопления',
    ],
    dataNeeded: [
      'Расчётная зимняя температура района',
      'Требования к энергоэффективности',
      'Расчёт узлов с мостиками холода',
    ],
    specialists: ['Инженер-теплотехник', 'Архитектор', 'Инженер систем ОВК'],
    severity: 'attention',
  },
  {
    id: 'winter-works',
    title: 'Свежий бетон и раствор боятся мороза',
    parameters: ['minTemperature'],
    when: ({ climate }) => climate.minTemperature <= -5,
    stageIds: [
      '13-permits-budget',
      '14-site-setup',
      '17-foundation',
      '19-concrete-frame',
      '20-slabs-stairs-quality',
      '21-masonry-walls',
      '29-wet-finishes',
    ],
    why:
      'На холоде цемент твердеет медленнее. Если вода внутри молодого бетона или раствора замёрзнет раньше набора прочности, ' +
      'структура останется повреждённой.',
    reconsider: [
      'Календарь мокрых работ',
      'Прогрев, укрытие и тёплые материалы',
      'Срок снятия опалубки по фактической прочности',
    ],
    dataNeeded: ['Прогноз и температура бетона', 'Результаты образцов', 'Инструкции производителей смесей'],
    specialists: ['Технолог бетона', 'Инженер-конструктор', 'Производитель работ'],
    severity: 'attention',
  },
  {
    id: 'cold-condensation',
    title: 'Тёплый влажный воздух встречает холодный слой',
    parameters: ['minTemperature'],
    when: ({ climate }) => climate.minTemperature <= -10,
    stageIds: [
      '02-building-physics',
      '23-flat-roof',
      '24-windows-airtightness',
      '27-hvac-fire',
      '32-facade',
      '35-operation',
    ],
    why:
      'Зимой водяной пар движется из дома наружу. Если внутри конструкции он дойдёт до слоя холоднее точки росы, он станет водой ' +
      'и намочит утеплитель.',
    reconsider: [
      'Пароизоляцию с тёплой стороны',
      'Герметичность вокруг труб и окон',
      'Вентиляцию кухни и ванной',
    ],
    dataNeeded: ['Расчёт влажности слоёв', 'Режим влажности в комнатах'],
    specialists: ['Инженер-теплотехник', 'Инженер систем ОВК'],
    severity: 'attention',
  },
  {
    id: 'hot-concrete',
    title: 'В жару бетон теряет воду слишком быстро',
    parameters: ['maxTemperature'],
    when: ({ climate }) => climate.maxTemperature >= 35,
    stageIds: [
      '14-site-setup',
      '17-foundation',
      '19-concrete-frame',
      '20-slabs-stairs-quality',
      '29-wet-finishes',
      '32-facade',
    ],
    why:
      'Цементу нужна вода, чтобы твердеть. Солнце, ветер и горячий воздух сушат поверхность раньше времени, и появляются трещины. ' +
      'Смесь к тому же быстрее теряет подвижность.',
    reconsider: [
      'Бетонирование утром или вечером',
      'Увлажнение и укрытие с первых часов',
      'Тень, воду и перерывы для рабочих',
    ],
    dataNeeded: ['Температура смеси и воздуха', 'Время в пути миксера', 'План ухода за бетоном'],
    specialists: ['Технолог бетона', 'Производитель работ', 'Инженер по охране труда'],
    severity: 'attention',
  },
  {
    id: 'thermal-movement',
    title: 'Материалы расширяются и сжимаются',
    parameters: ['maxTemperature', 'minTemperature'],
    when: ({ climate }) => climate.maxTemperature - climate.minTemperature >= 45,
    stageIds: ['22-openings-junctions', '23-flat-roof', '30-tiles-floors-paint', '32-facade', '33-landscape'],
    why:
      'При большой разнице температур длинные поверхности заметно меняют длину. Если шва нет, материал сделает его сам — трещиной. ' +
      'Тёмная крыша нагревается ещё сильнее воздуха.',
    reconsider: [
      'Деформационные швы фасада, крыши и террасы',
      'Эластичный клей и герметик',
      'Светлый цвет наружных поверхностей',
    ],
    dataNeeded: ['Коэффициенты расширения материалов', 'Температура поверхностей, а не только воздуха'],
    specialists: ['Архитектор', 'Инженер-конструктор', 'Технолог фасадной системы'],
    severity: 'attention',
  },
  {
    id: 'overheating',
    title: 'Дом может перегреваться летом',
    parameters: ['overheatingRisk'],
    when: ({ climate }) => atLeast(climate.overheatingRisk, 'medium'),
    stageIds: [
      '02-building-physics',
      '09-architecture-layout',
      '12-systems-energy-design',
      '23-flat-roof',
      '24-windows-airtightness',
      '27-hvac-fire',
      '32-facade',
      '35-operation',
    ],
    why:
      'Солнце через окно греет комнату сразу, а крышу и стены — постепенно. Остановить лучи снаружи проще, чем потом убирать тепло ' +
      'кондиционером.',
    reconsider: [
      'Наружную тень над окнами',
      'Размер западных и восточных окон',
      'Утепление и светлый цвет крыши',
      'Ночное проветривание',
      'Мощность охлаждения',
    ],
    dataNeeded: ['Положение солнца по месяцам', 'Свойства стекла', 'Расчёт летней температуры в комнатах'],
    specialists: ['Архитектор', 'Инженер-теплотехник', 'Инженер систем ОВК'],
    severity: 'attention',
  },
  {
    id: 'strong-sun-materials',
    title: 'Сильное солнце старит крышу и фасад',
    parameters: ['solarRadiation'],
    when: ({ climate }) => climate.solarRadiation >= 1700,
    stageIds: [
      '09-architecture-layout',
      '23-flat-roof',
      '24-windows-airtightness',
      '32-facade',
      '35-operation',
    ],
    why:
      'Ультрафиолет и ежедневный нагрев делают многие мембраны, герметики и краски хрупкими. Плоская крыша летом получает больше ' +
      'солнца, чем стены.',
    reconsider: ['Защитный слой над мембраной', 'Стойкость герметиков и красок', 'Частоту осмотров'],
    dataNeeded: ['Стойкость материала к ультрафиолету', 'Допустимая температура поверхности'],
    specialists: ['Архитектор', 'Кровельщик', 'Технолог фасадной системы'],
    severity: 'info',
  },
  {
    id: 'solar-potential',
    title: 'Солнце может греть воду и давать ток',
    parameters: ['solarRadiation'],
    when: ({ climate }) => climate.solarRadiation >= 1400,
    stageIds: ['12-systems-energy-design', '13-permits-budget', '26-electrical', '28-hot-water-solar'],
    why:
      'Выработка почти пропорциональна солнечной энергии, которая падает на панель. Но крыша должна выдержать оборудование, а тень ' +
      'способна сильно уменьшить результат.',
    reconsider: [
      'Место, наклон и направление панелей',
      'Нагрузку на крышу и крепления через гидроизоляцию',
      'Запас места в щите',
    ],
    dataNeeded: ['Почасовая выработка для точки', 'Тени от деревьев и домов', 'Условия подключения к сети'],
    specialists: ['Проектировщик солнечных систем', 'Инженер-электрик', 'Инженер-конструктор'],
    severity: 'info',
  },
  {
    id: 'weak-winter-sun',
    title: 'Солнечным системам не хватит зимнего света',
    parameters: ['solarRadiation'],
    when: ({ climate }) => climate.solarRadiation < 1200,
    stageIds: [
      '09-architecture-layout',
      '12-systems-energy-design',
      '24-windows-airtightness',
      '28-hot-water-solar',
    ],
    why:
      'При малой годовой радиации выработка скромнее и сильно падает зимой. Зато свет и солнечное тепло через южные окна становятся ' +
      'ценными.',
    reconsider: [
      'Основной источник тепла и горячей воды',
      'Окупаемость панелей',
      'Расположение гостиных и окон',
    ],
    dataNeeded: ['Помесячная выработка', 'Потребность дома зимой'],
    specialists: ['Проектировщик солнечных систем', 'Архитектор', 'Инженер систем ОВК'],
    severity: 'info',
  },
  {
    id: 'heavy-rain-roof',
    title: 'Дождливый месяц проверяет крышу и воронки',
    parameters: ['precipitation'],
    when: ({ climate }) => Math.max(...climate.monthlyPrecipitation) >= 80,
    stageIds: [
      '07-water-climate-hazards',
      '12-systems-energy-design',
      '23-flat-roof',
      '24-windows-airtightness',
      '25-water-drainage',
      '33-landscape',
      '35-operation',
    ],
    why:
      'Плоская крыша на самом деле имеет уклон: вода должна уйти раньше, чем найдёт слабый шов. Засорённая воронка превращает крышу ' +
      'в бассейн, а его вес немалый.',
    reconsider: [
      'Уклоны и число воронок',
      'Аварийный перелив через парапет',
      'Отлив и герметизацию окон',
      'Чистку перед сезоном дождей',
    ],
    dataNeeded: [
      'Расчётная сила короткого ливня, а не только сумма за месяц',
      'Площадь крыши',
      'Куда разрешён сброс',
    ],
    specialists: ['Инженер по водоотведению', 'Архитектор', 'Кровельщик'],
    severity: 'attention',
  },
  {
    id: 'wet-year-drying',
    title: 'Конструкции редко успевают высохнуть',
    parameters: ['precipitation', 'humidity'],
    when: ({ climate }) => annualPrecipitation(climate) >= 700 && climate.relativeHumidity >= 75,
    stageIds: [
      '13-permits-budget',
      '21-masonry-walls',
      '29-wet-finishes',
      '30-tiles-floors-paint',
      '32-facade',
    ],
    why:
      'Частый дождь мочит, влажный воздух не сушит. Блоки, штукатурка и стяжка долго хранят воду, а потом отдают её под плитку, ' +
      'краску или деревянный пол.',
    reconsider: [
      'Укрытие кладки и склада',
      'Паузы на высыхание в графике',
      'Фасад, который отводит воду и сохнет',
    ],
    dataNeeded: ['Измеренная влажность основания', 'Допустимая влажность для отделки'],
    specialists: ['Производитель работ', 'Технолог отделочных материалов'],
    severity: 'attention',
  },
  {
    id: 'dry-water-supply',
    title: 'Мало дождя — воду нужно беречь',
    parameters: ['precipitation'],
    when: ({ climate }) => annualPrecipitation(climate) < 450,
    stageIds: [
      '07-water-climate-hazards',
      '12-systems-energy-design',
      '25-water-drainage',
      '33-landscape',
      '35-operation',
    ],
    why:
      'В сухом климате полив и бассейн могут требовать больше воды, чем сам дом. При этом редкий ливень бывает сильным, поэтому ' +
      'ливневую систему всё равно не отменяют.',
    reconsider: [
      'Растения, которым хватает местных осадков',
      'Капельный полив',
      'Сбор дождя и повторное использование воды',
      'Размер накопительного бака',
    ],
    dataNeeded: [
      'Помесячная потребность в воде',
      'Перебои водоснабжения',
      'Местные правила повторного использования',
    ],
    specialists: ['Инженер по водоснабжению', 'Ландшафтный архитектор'],
    severity: 'info',
  },
  {
    id: 'humid-air-mould',
    title: 'Во влажном воздухе легче растёт плесень',
    parameters: ['humidity'],
    when: ({ climate }) => climate.relativeHumidity >= 65,
    stageIds: [
      '02-building-physics',
      '12-systems-energy-design',
      '24-windows-airtightness',
      '27-hvac-fire',
      '29-wet-finishes',
      '35-operation',
    ],
    why:
      'Влажному воздуху достаточно немного остыть, чтобы на холодной поверхности появились капли. Постоянная сырость в углах, за ' +
      'шкафами и у труб кормит плесень.',
    reconsider: [
      'Постоянную вентиляцию',
      'Осушение летом',
      'Изоляцию труб холодной воды и кондиционера',
      'Сроки сушки штукатурки и стяжки',
    ],
    dataNeeded: ['Температура и влажность в комнатах', 'Самые холодные точки внутренних поверхностей'],
    specialists: ['Инженер систем ОВК', 'Инженер-теплотехник'],
    severity: 'attention',
  },
  {
    id: 'humid-cooled-house',
    title: 'В жарком влажном климате пар идёт внутрь',
    parameters: ['humidity', 'overheatingRisk'],
    when: ({ climate }) => climate.relativeHumidity >= 75 && atLeast(climate.overheatingRisk, 'high'),
    stageIds: ['02-building-physics', '23-flat-roof', '24-windows-airtightness', '27-hvac-fire', '32-facade'],
    why:
      'Когда дом охлаждают, снаружи пара больше, чем внутри, и он движется к прохладным комнатам. Плотный слой с внутренней стороны ' +
      'может запереть воду в стене.',
    reconsider: [
      'Положение паронепроницаемых слоёв',
      'Куда стена может высыхать',
      'Осушение без переохлаждения комнат',
    ],
    dataNeeded: ['Расчёт переноса влаги для лета', 'Паропроницаемость каждого слоя'],
    specialists: ['Инженер-теплотехник', 'Инженер систем ОВК'],
    severity: 'critical',
  },
  {
    id: 'dry-air-curing',
    title: 'Сухой воздух вытягивает влагу из раствора',
    parameters: ['humidity'],
    when: ({ climate }) => climate.relativeHumidity <= 40,
    stageIds: ['17-foundation', '20-slabs-stairs-quality', '21-masonry-walls', '29-wet-finishes'],
    why:
      'Вода уходит из тонкой штукатурки и поверхности бетона раньше, чем закончится твердение. Поверхность пылит, трескается и хуже ' +
      'держит следующий слой.',
    reconsider: [
      'Смачивание блоков перед работой, если это разрешает производитель',
      'Укрытие и увлажнение',
      'Размер захватки штукатурки',
    ],
    dataNeeded: ['Влажность и ветер в день работ', 'Инструкция к смеси'],
    specialists: ['Технолог бетона', 'Производитель работ'],
    severity: 'attention',
  },
  {
    id: 'snow-load',
    title: 'Снег — это груз на крыше',
    parameters: ['snow'],
    when: ({ climate }) => atLeast(climate.snow, 'medium'),
    stageIds: [
      '09-architecture-layout',
      '10-structural-loads',
      '19-concrete-frame',
      '20-slabs-stairs-quality',
      '23-flat-roof',
      '28-hot-water-solar',
    ],
    why: 'Снег давит на крышу, а ветер собирает его в мешки у парапета и высоких частей. Там местная нагрузка намного больше средней.',
    reconsider: [
      'Форму крыши и парапетов',
      'Нагрузку на плиту и балки',
      'Высоту установки солнечных панелей',
      'Безопасную уборку снега',
    ],
    dataNeeded: ['Снеговая нагрузка по национальному приложению', 'Высота над морем', 'Схема снежных мешков'],
    specialists: ['Инженер-конструктор', 'Архитектор'],
    severity: 'critical',
  },
  {
    id: 'snow-meltwater',
    title: 'Тающий снег ищет путь под мембрану',
    parameters: ['snow'],
    when: ({ climate }) => atLeast(climate.snow, 'medium'),
    stageIds: [
      '07-water-climate-hazards',
      '23-flat-roof',
      '25-water-drainage',
      '33-landscape',
      '35-operation',
    ],
    why: 'Талая вода долго стоит у замёрзшей воронки и просачивается через малейший дефект. На дорожках она ночью превращается в лёд.',
    reconsider: [
      'Высоту гидроизоляции у парапета и дверей',
      'Защиту воронок от замерзания',
      'Уклон и покрытие дорожек',
    ],
    dataNeeded: ['Места, где копится снег', 'Путь талой воды по участку'],
    specialists: ['Кровельщик', 'Инженер по водоотведению'],
    severity: 'attention',
  },
  {
    id: 'wind-suction',
    title: 'Ветер не только толкает, но и отрывает',
    parameters: ['wind'],
    when: ({ climate }) => atLeast(climate.wind, 'medium'),
    stageIds: [
      '10-structural-loads',
      '14-site-setup',
      '19-concrete-frame',
      '23-flat-roof',
      '24-windows-airtightness',
      '28-hot-water-solar',
      '32-facade',
      '33-landscape',
    ],
    why:
      'Обтекая дом, воздух создаёт разрежение над крышей, особенно у краёв и углов. Оно тянет вверх мембрану, панели и лёгкие ' +
      'навесы.',
    reconsider: [
      'Крепление кровли у краёв',
      'Крепление солнечных панелей и навесов',
      'Временные раскосы опалубки и стен',
      'Окна и двери на наветренной стороне',
    ],
    dataNeeded: ['Ветровая нагрузка по национальному приложению', 'Открытость местности', 'Расчёт креплений'],
    specialists: ['Инженер-конструктор', 'Кровельщик', 'Монтажник солнечных систем'],
    severity: 'attention',
  },
  {
    id: 'wind-driven-rain',
    title: 'Ветер загоняет дождь в щели',
    parameters: ['wind', 'precipitation'],
    when: ({ climate }) => atLeast(climate.wind, 'medium') && Math.max(...climate.monthlyPrecipitation) >= 60,
    stageIds: ['21-masonry-walls', '22-openings-junctions', '24-windows-airtightness', '32-facade'],
    why: 'Без ветра дождь падает мимо стены, с ветром — бьёт в неё. Разница давления проталкивает воду через небольшие зазоры вокруг окон.',
    reconsider: [
      'Отливы, капельники и герметизацию окон',
      'Глубину установки окна',
      'Наружную отделку наветренной стены',
    ],
    dataNeeded: ['Направление ветра во время дождя', 'Водонепроницаемость окон'],
    specialists: ['Архитектор', 'Монтажник окон'],
    severity: 'attention',
  },
  {
    id: 'sea-metal',
    title: 'Морской воздух ест обычный металл',
    parameters: ['seaProximity'],
    when: ({ climate }) => atLeast(climate.seaProximity, 'medium'),
    stageIds: [
      '04-land-selection',
      '24-windows-airtightness',
      '27-hvac-fire',
      '28-hot-water-solar',
      '32-facade',
      '33-landscape',
      '35-operation',
    ],
    why:
      'Ветер приносит мельчайшие солёные капли. Соль удерживает влагу и помогает току коррозии, поэтому наружные блоки, ' +
      'крепёж и ограды ржавеют быстрее.',
    reconsider: [
      'Материал и покрытие крепежа',
      'Контакт разных металлов',
      'Место наружных блоков и их промывку',
      'Бюджет обслуживания',
    ],
    dataNeeded: ['Расстояние до берега и направление ветра', 'Класс коррозионной среды для изделий'],
    specialists: ['Архитектор', 'Инженер систем ОВК', 'Специалист по защите от коррозии'],
    severity: 'attention',
  },
  {
    id: 'chloride-rebar',
    title: 'Хлориды добираются до арматуры',
    parameters: ['salinity'],
    when: ({ climate }) => atLeast(climate.salinity, 'medium'),
    stageIds: [
      '10-structural-loads',
      '17-foundation',
      '19-concrete-frame',
      '20-slabs-stairs-quality',
      '32-facade',
      '35-operation',
    ],
    why:
      'Бетон защищает сталь тонкой плёнкой на её поверхности. Соль проходит через поры и трещины и разрушает эту плёнку. Ржавчина ' +
      'занимает больше места, чем сталь, и раскалывает бетон изнутри.',
    reconsider: [
      'Плотность и состав бетона',
      'Толщину и контроль защитного слоя',
      'Уход за бетоном в первые дни',
      'Воду и песок без лишних солей',
    ],
    dataNeeded: ['Класс воздействия среды', 'Содержание хлоридов в материалах', 'Измеренный защитный слой'],
    specialists: ['Инженер-конструктор', 'Технолог бетона'],
    severity: 'critical',
  },
  {
    id: 'salt-surfaces',
    title: 'Соль разрушает пористые поверхности',
    parameters: ['salinity', 'humidity'],
    when: ({ climate }) => atLeast(climate.salinity, 'medium') && climate.relativeHumidity >= 50,
    stageIds: ['21-masonry-walls', '30-tiles-floors-paint', '32-facade', '33-landscape'],
    why: 'Солёная вода заходит в поры, высыхает, и внутри растут кристаллы. Они отслаивают краску, штукатурку и поверхность мягкого камня.',
    reconsider: [
      'Пористость камня и блоков',
      'Паропроницаемую отделку',
      'Отсечку влаги внизу стены',
      'Промывку террасы и фасада',
    ],
    dataNeeded: ['Содержание солей в основании', 'Совместимость слоёв отделки'],
    specialists: ['Технолог фасадной системы', 'Архитектор'],
    severity: 'attention',
  },
  {
    id: 'freeze-thaw-materials',
    title: 'Мокрый материал многократно замерзает',
    parameters: ['freezeThawCycles'],
    when: ({ climate }) => climate.freezeThawCycles >= 20,
    stageIds: [
      '17-foundation',
      '21-masonry-walls',
      '23-flat-roof',
      '32-facade',
      '33-landscape',
      '35-operation',
    ],
    why:
      'Вода в порах замерзает и давит на стенки, затем тает и проникает глубже. Важен не самый сильный мороз, а число переходов через ' +
      'ноль, пока материал насыщен водой.',
    reconsider: [
      'Морозостойкость бетона, плитки и блоков',
      'Уклоны, чтобы вода не стояла',
      'Защиту цоколя и парапета',
    ],
    dataNeeded: [
      'Марка морозостойкости изделий',
      'Число циклов во влажном состоянии',
      'Применение солей против льда',
    ],
    specialists: ['Технолог бетона', 'Архитектор'],
    severity: 'attention',
  },
]
