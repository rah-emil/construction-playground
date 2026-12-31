import type { EnvironmentRule } from '@/domain/environment'
import { atLeast, atMost } from '../levels'
import { highestGroundwater } from '../site'

/** Relief, hazards of the surroundings, neighbours, access and networks. */
export const SITE_RULES: EnvironmentRule[] = [
  {
    id: 'slope-levels',
    title: 'На уклоне появляется перепад высот',
    parameters: ['slope'],
    when: ({ site }) => site.slope >= 5,
    stageIds: [
      '03-drawings',
      '04-land-selection',
      '05-survey-relief',
      '09-architecture-layout',
      '13-permits-budget',
      '15-setting-out-earthworks',
      '33-landscape',
    ],
    why:
      'Чем круче участок, тем больше разница высот под домом. Её приходится решать выемкой, подсыпкой, ступенями или другим ' +
      'этажом, и каждый способ стоит по-своему.',
    reconsider: [
      'Посадку дома вдоль линий высот',
      'Террасы и ступени фундамента',
      'Въезд и доступность входа',
      'Баланс выемки и насыпи',
    ],
    dataNeeded: [
      'Топографическая съёмка с горизонталями',
      'Разрезы участка',
      'Допустимые высоты по градостроительным правилам',
    ],
    specialists: ['Геодезист', 'Архитектор', 'Инженер-конструктор'],
    severity: 'attention',
  },
  {
    id: 'slope-stability',
    title: 'Крутой склон нужно проверить на устойчивость',
    parameters: ['slope'],
    when: ({ site }) => site.slope >= 15,
    stageIds: [
      '06-geology-geotechnics',
      '08-site-suitability',
      '10-structural-loads',
      '15-setting-out-earthworks',
      '16-foundation-concepts',
    ],
    why:
      'Сила тяжести тянет грунт вниз. Подрезка нижней части склона убирает его опору, а насыпь или дом наверху добавляют вес — ' +
      'оба действия приближают сползание.',
    reconsider: [
      'Где копать и куда класть вынутый грунт',
      'Подпорные стены с дренажом за ними',
      'Порядок работ небольшими участками',
    ],
    dataNeeded: [
      'Расчёт устойчивости до, во время и после стройки',
      'Наклон слоёв и трещин',
      'Вода в склоне',
    ],
    specialists: ['Геотехник', 'Инженер-геолог', 'Инженер-конструктор'],
    severity: 'critical',
  },
  {
    id: 'slope-runoff',
    title: 'Склон приносит чужую воду',
    parameters: ['slope', 'precipitation'],
    when: ({ site, climate }) => site.slope >= 5 && Math.max(...climate.monthlyPrecipitation) >= 60,
    stageIds: [
      '07-water-climate-hazards',
      '15-setting-out-earthworks',
      '18-underground-services',
      '25-water-drainage',
      '33-landscape',
    ],
    why: 'К верхней стене дома стекает дождь со всего склона, а не только со своего участка. Вода давит на стену и размывает засыпку.',
    reconsider: [
      'Перехватывающую канаву выше дома',
      'Дренаж и гидроизоляцию верхней стены',
      'Безопасный выпуск воды ниже участка',
    ],
    dataNeeded: ['Площадь, с которой стекает вода', 'Сила ливня', 'Права соседей ниже по склону'],
    specialists: ['Инженер по водоотведению', 'Геодезист'],
    severity: 'attention',
  },
  {
    id: 'landslide-signs',
    title: 'Есть признаки подвижного склона',
    parameters: ['landslide'],
    when: ({ site }) => atLeast(site.landslide, 'medium'),
    stageIds: [
      '04-land-selection',
      '06-geology-geotechnics',
      '07-water-climate-hazards',
      '08-site-suitability',
      '13-permits-budget',
      '16-foundation-concepts',
      '35-operation',
    ],
    why:
      'Оползень движется целиком вместе с домом, поэтому обычный прочный фундамент его не остановит. Вода, подрезка склона и ' +
      'землетрясение могут запустить движение.',
    reconsider: [
      'Другой участок или другое место дома',
      'Осушение склона',
      'Наблюдение до начала проектирования',
      'Полив и сброс воды при эксплуатации',
    ],
    dataNeeded: [
      'Карты оползней и зон геологической пригодности',
      'Глубина поверхности скольжения',
      'Инклинометры и замеры движения',
    ],
    specialists: ['Инженер-геолог', 'Геотехник', 'Геологическая служба'],
    severity: 'critical',
  },
  {
    id: 'flood-levels',
    title: 'Воде оставляют место, а дому — высоту',
    parameters: ['flood'],
    when: ({ site }) => atLeast(site.flood, 'medium'),
    stageIds: [
      '04-land-selection',
      '07-water-climate-hazards',
      '08-site-suitability',
      '09-architecture-layout',
      '13-permits-budget',
      '25-water-drainage',
      '26-electrical',
      '35-operation',
    ],
    why:
      'Паводок может прийти с территории намного больше участка. Дренаж вокруг дома с ним не справится: важны отметка пола, путь ' +
      'воды и размещение электрики.',
    reconsider: [
      'Высоту пола и вводов',
      'Щит и розетки выше возможного уровня воды',
      'Обратный клапан канализации',
      'Материалы нижней части стен',
    ],
    dataNeeded: ['Официальные карты затопления', 'Глубина и скорость воды', 'История прошлых паводков'],
    specialists: ['Гидролог', 'Архитектор', 'Инженер-электрик', 'Инженер по водоотведению'],
    severity: 'critical',
  },
  {
    id: 'flood-building-site',
    title: 'Котлован — самая низкая точка участка',
    parameters: ['flood', 'groundwaterDepth', 'groundwaterRise'],
    when: ({ site }) => atLeast(site.flood, 'medium') || highestGroundwater(site) < 1,
    stageIds: ['14-site-setup', '15-setting-out-earthworks', '17-foundation'],
    why: 'Во время стройки вода первой заполняет яму. Размокает дно, сдвигается опалубка, портятся материалы, лежащие на земле.',
    reconsider: ['Сезон земляных работ', 'Высоту склада и бытовки', 'Насосы и запасной отвод воды'],
    dataNeeded: ['Прогноз и предупреждения о ливнях', 'План действий при подтоплении'],
    specialists: ['Производитель работ', 'Инженер по охране труда'],
    severity: 'attention',
  },
  {
    id: 'erosion-control',
    title: 'Верхний слой уносит вода или ветер',
    parameters: ['erosion'],
    when: ({ site }) => atLeast(site.erosion, 'medium'),
    stageIds: [
      '07-water-climate-hazards',
      '14-site-setup',
      '15-setting-out-earthworks',
      '33-landscape',
      '35-operation',
    ],
    why:
      'После снятия растений почву ничего не держит. Потоки прорезают борозды, оголяют фундамент дорожек и забивают ливневую ' +
      'канализацию.',
    reconsider: [
      'Порядок расчистки: не оголять всё сразу',
      'Временные барьеры и укрытие отвалов',
      'Посадки и укрепление откосов',
    ],
    dataNeeded: ['Пути стока на съёмке', 'Состав верхнего слоя', 'Сила ливней и ветра'],
    specialists: ['Ландшафтный архитектор', 'Инженер по водоотведению'],
    severity: 'attention',
  },
  {
    id: 'erosion-slope',
    title: 'Уклон ускоряет размыв',
    parameters: ['erosion', 'slope'],
    when: ({ site }) => atLeast(site.erosion, 'medium') && site.slope >= 8,
    stageIds: ['05-survey-relief', '15-setting-out-earthworks', '33-landscape'],
    why: 'На крутом склоне вода течёт быстрее и поднимает больше частиц. Размыв у подножия ещё и убирает опору склона.',
    reconsider: [
      'Короткие террасы вместо длинного откоса',
      'Каменные или сетчатые укрепления',
      'Гашение скорости воды',
    ],
    dataNeeded: ['Длина и крутизна откосов', 'Точки выхода воды'],
    specialists: ['Геотехник', 'Ландшафтный архитектор'],
    severity: 'attention',
  },
  {
    id: 'neighbours-excavation',
    title: 'Котлован рядом с чужим фундаментом',
    parameters: ['neighbours'],
    when: ({ site }) => atLeast(site.neighbours, 'medium'),
    stageIds: [
      '04-land-selection',
      '05-survey-relief',
      '13-permits-budget',
      '14-site-setup',
      '15-setting-out-earthworks',
      '16-foundation-concepts',
    ],
    why:
      'Грунт сбоку от соседнего фундамента тоже держит его. Если выкопать яму рядом, опора ослабнет, и чужая стена может ' +
      'треснуть.',
    reconsider: [
      'Расстояние и глубину котлована',
      'Крепление стенок',
      'Виброплиту или забивку: заменить тихим способом',
      'Осмотр соседних домов до начала',
    ],
    dataNeeded: [
      'Глубина и тип соседних фундаментов',
      'Фотофиксация существующих трещин',
      'Права и отступы от границы',
    ],
    specialists: ['Геотехник', 'Инженер-конструктор', 'Геодезист', 'Юрист по недвижимости'],
    severity: 'critical',
  },
  {
    id: 'neighbours-dewatering',
    title: 'Откачка воды может осадить соседа',
    parameters: ['neighbours', 'groundwaterDepth', 'groundwaterRise'],
    when: ({ site }) => atLeast(site.neighbours, 'medium') && highestGroundwater(site) < 2,
    stageIds: ['07-water-climate-hazards', '15-setting-out-earthworks', '17-foundation'],
    why:
      'Вода в порах поддерживает грунт. Когда её откачивают, зёрна сжимаются плотнее, и поверхность оседает не только на вашем ' +
      'участке.',
    reconsider: [
      'Глубину работ ниже воды',
      'Отсечку притока вместо долгой откачки',
      'Наблюдение за соседними домами',
    ],
    dataNeeded: ['Радиус влияния откачки', 'Сжимаемость слоёв', 'Марки на соседних зданиях'],
    specialists: ['Гидрогеолог', 'Геотехник', 'Геодезист'],
    severity: 'critical',
  },
  {
    id: 'neighbours-privacy-fire',
    title: 'Близкий сосед меняет окна, шум и огонь',
    parameters: ['neighbours'],
    when: ({ site }) => atLeast(site.neighbours, 'high'),
    stageIds: ['09-architecture-layout', '24-windows-airtightness', '27-hvac-fire', '32-facade'],
    why:
      'Через малый промежуток легче переходит пожар, слышен наружный блок кондиционера, а окна смотрят в окна. Соседний дом ещё ' +
      'и затеняет участок.',
    reconsider: ['Расположение окон', 'Материалы фасада и расстояния', 'Место наружных блоков'],
    dataNeeded: ['Требования к противопожарным расстояниям', 'Местные отступы', 'Тень от соседнего дома'],
    specialists: ['Архитектор', 'Специалист по пожарной безопасности'],
    severity: 'attention',
  },
  {
    id: 'poor-machine-access',
    title: 'Большая машина может не доехать',
    parameters: ['machineAccess'],
    when: ({ site }) => atMost(site.machineAccess, 'low'),
    stageIds: [
      '04-land-selection',
      '13-permits-budget',
      '14-site-setup',
      '15-setting-out-earthworks',
      '17-foundation',
      '19-concrete-frame',
      '20-slabs-stairs-quality',
    ],
    why:
      'Бетон нужно уложить, пока он подвижен, а перекрытие — без случайных долгих перерывов. Если миксер и насос не проходят, ' +
      'меняются техника, порядок работ и цена.',
    reconsider: [
      'Временную дорогу',
      'Длину стрелы или трассы бетононасоса',
      'Размер элементов и способ подъёма',
      'Место складирования',
    ],
    dataNeeded: [
      'Ширина и уклон подъезда',
      'Несущая способность дороги',
      'Воздушные линии',
      'Время доставки бетона',
    ],
    specialists: ['Производитель работ', 'Поставщик бетона', 'Инженер по охране труда'],
    severity: 'attention',
  },
  {
    id: 'missing-utilities',
    title: 'Сетей нет у границы',
    parameters: ['utilities'],
    when: ({ site }) => atMost(site.utilities, 'low'),
    stageIds: [
      '04-land-selection',
      '12-systems-energy-design',
      '13-permits-budget',
      '14-site-setup',
      '18-underground-services',
      '25-water-drainage',
      '26-electrical',
      '28-hot-water-solar',
    ],
    why:
      'Дому нужны вода, электричество, канализация и связь. Подвести их издалека или заменить автономными системами — отдельный ' +
      'проект со своим сроком и ценой.',
    reconsider: [
      'Временное питание и воду для стройки',
      'Местную очистку стоков',
      'Запас воды и долю солнечной энергии',
      'Бюджет подключения',
    ],
    dataNeeded: [
      'Технические условия сетевых компаний',
      'Доступная мощность',
      'Разрешённый способ очистки стоков',
    ],
    specialists: ['Инженер наружных сетей', 'Инженер-электрик', 'Инженер по водоснабжению'],
    severity: 'attention',
  },
  {
    id: 'septic-soil-water',
    title: 'Автономные стоки зависят от грунта и воды',
    parameters: ['utilities', 'soil', 'groundwaterDepth', 'groundwaterRise'],
    when: ({ site, soil }) =>
      atMost(site.utilities, 'low') && (soil.permeability === 'low' || highestGroundwater(site) < 2),
    stageIds: [
      '07-water-climate-hazards',
      '12-systems-energy-design',
      '18-underground-services',
      '25-water-drainage',
    ],
    why: 'Очищенный сток должен куда-то уйти. Плотный грунт его не впитает, а близкая вода унесёт загрязнение к скважинам.',
    reconsider: ['Место и тип очистки', 'Герметичную ёмкость с вывозом', 'Расстояние до скважин и границ'],
    dataNeeded: ['Испытание на впитывание', 'Максимальный уровень воды', 'Требования местных властей'],
    specialists: ['Инженер по водоотведению', 'Гидрогеолог', 'Эколог'],
    severity: 'attention',
  },
]
