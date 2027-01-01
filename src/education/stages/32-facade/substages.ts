import type { Substage } from '@/domain/education'

const YARD = { target: { x: 7.3, y: 0.7, z: -4.9 }, alpha: -1.25, beta: 1.15, radius: 16 }
const WALL_SECTION = [
  'foundation',
  'frame',
  'slab',
  'walls',
  'insulation',
  'facade',
  'waterproofing',
  'finishes',
] as const

export const substages: Substage[] = [
  {
    id: 'systems',
    title: 'Сравнить фасадные системы',
    purpose: 'Выбрать, кто держит тепло, кто встречает дождь и как стена высыхает.',
    inputs: ['Энергетический расчёт', 'Требования пожарной безопасности', 'Желаемый вид'],
    materials: ['facade-render', 'eps', 'mineral-wool'],
    tools: [],
    equipment: [],
    people: ['Архитектор', 'Собственник', 'Инженер по энергоэффективности'],
    visualChange:
      'Перед домом три образца со снятыми слоями: штукатурка, утеплённый фасад и фасад с воздушным зазором.',
    doneWhen: ['Выбрана система целиком, а не отдельные материалы', 'Понятны ремонт и срок обслуживания'],
    commonMistakes: [
      {
        mistake: 'Собрать систему из самых дешёвых слоёв разных марок',
        consequence: 'Их совместимость никто не проверял, и за трещины никто не отвечает.',
      },
    ],
    view: {
      at: { operation: 'fin.screed' },
      layers: ['soil', 'earthworks', 'foundation', 'frame', 'slab', 'walls'],
      ghost: ['foundation', 'frame', 'slab', 'walls'],
      camera: YARD,
      overlays: ['systems'],
    },
  },
  {
    id: 'base',
    title: 'Проверить основание',
    purpose: 'Не запереть воду и не приклеить систему к пыли.',
    inputs: ['Окна установлены', 'Крыша закрыта', 'Мокрые работы внутри почти высохли'],
    materials: ['cement-plaster'],
    tools: ['moisture-meter', 'screeding-rule', 'tape-measure'],
    equipment: ['eq-scaffold'],
    people: ['Фасадчики', 'Прораб'],
    visualChange: 'Дом стоит в лесах. Подписи показывают пять мест, которые проверяют до первой плиты.',
    doneWhen: [
      'Стена сухая, прочная и ровная',
      'Верх парапета закрыт',
      'Кабели, трубы и крепления навесов готовы',
      'Сделана пробная приклейка',
    ],
    commonMistakes: [
      {
        mistake: 'Клеить на мокрую или осыпающуюся стену',
        consequence: 'Клей держится за слабый слой, и тот отрывается вместе с плитой.',
      },
    ],
    view: {
      at: { operation: 'fin.screed' },
      layers: [
        'soil',
        'earthworks',
        'terrain',
        'foundation',
        'frame',
        'slab',
        'walls',
        'openings',
        'roof',
        'site',
        'insulation',
        'waterproofing',
      ],
      camera: { target: { x: 7.5, y: 1.7, z: 0 }, alpha: -1.3, beta: 1.25, radius: 19 },
      overlays: ['base-check'],
    },
  },
  {
    id: 'boards',
    title: 'Приклеить утеплитель',
    purpose: 'Закрыть блоки и бетон одной непрерывной оболочкой.',
    inputs: ['Принятое основание', 'Схема клея и дюбелей', 'Цокольный профиль или решение низа'],
    materials: ['eps', 'mineral-wool', 'xps', 'etics-adhesive'],
    tools: ['notched-trowel', 'spirit-level', 'rotary-hammer'],
    equipment: ['eq-scaffold'],
    people: ['Фасадчики'],
    visualChange:
      'Фасад закрыт плитами. На образцах видна тыльная сторона: клей рамкой и клей только точками.',
    doneWhen: [
      'Клей нанесён, как велит инструкция: здесь по краю и в середине',
      'Стыки плотные и с перевязкой',
      'У углов окон нет стыков плит',
      'Плоскость проверена правилом',
    ],
    commonMistakes: [
      {
        mistake: 'Нанести клей только точками',
        consequence: 'За плитами гуляет воздух, края отходят, а швы видны на готовом фасаде.',
      },
      {
        mistake: 'Заполнить щели между плитами клеем',
        consequence: 'Получаются холодные линии. Щели закрывают утеплителем или подходящей пеной.',
      },
    ],
    operations: ['fac.insulation'],
    view: {
      at: { operation: 'fac.insulation' },
      layers: [
        'terrain',
        'soil',
        'earthworks',
        'foundation',
        'frame',
        'slab',
        'walls',
        'insulation',
        'openings',
        'roof',
      ],
      highlight: ['facade.insulation'],
      camera: { target: { x: 6.6, y: 0.6, z: -4 }, alpha: -1.45, beta: 1.22, radius: 12.5 },
      overlays: ['adhesive'],
    },
  },
  {
    id: 'temperature',
    title: 'Увидеть температуру внутри стены',
    purpose: 'Понять, почему утеплитель снаружи делает стену тёплой и сухой.',
    inputs: ['Толщины слоёв', 'Теплопроводность', 'Зимняя температура'],
    materials: ['eps'],
    tools: ['thermal-camera'],
    equipment: [],
    people: ['Инженер по энергоэффективности'],
    visualChange:
      'На разрезе две кривые температуры. Зелёная держится высоко в кладке и падает внутри утеплителя.',
    doneWhen: ['Есть расчёт стены и отдельный расчёт мостиков холода'],
    commonMistakes: [
      {
        mistake: 'Утеплить изнутри, чтобы не ставить леса',
        consequence:
          'Кладка остаётся холодной, край плиты не закрыт, а влага комнаты встречает холод за утеплителем.',
      },
    ],
    view: {
      at: { operation: 'fac.finish' },
      layers: [...WALL_SECTION],
      section: { axis: 'x', position: 9.3 },
      camera: { target: { x: 9.3, y: 1.5, z: 0.12 }, alpha: -0.1, beta: 1.42, radius: 3.5 },
      overlays: ['temperature'],
    },
  },
  {
    id: 'mesh',
    title: 'Утопить сетку',
    purpose: 'Сделать тонкую оболочку, которая терпит жару, холод и удары.',
    inputs: ['Клей под плитами затвердел', 'Плоскость выровнена: EPS шлифуют, вату выравнивают раствором'],
    materials: ['etics-adhesive', 'fibreglass-mesh'],
    tools: ['putty-knife', 'notched-trowel', 'screeding-rule'],
    equipment: ['eq-scaffold'],
    people: ['Фасадчики', 'Технадзор'],
    visualChange:
      'Окно спальни снаружи. Красным показаны косые полосы у углов, зелёным нахлёст двух полотен.',
    doneWhen: [
      'Сетка не видна и не лежит на утеплителе',
      'Полотна перекрыты',
      'У углов проёмов есть косые полосы',
    ],
    commonMistakes: [
      {
        mistake: 'Приложить сетку к утеплителю и замазать сверху',
        consequence: 'Она лежит у нижней поверхности и не удерживает верх. Трещины придут в первый же сезон.',
      },
    ],
    operations: ['fac.basecoat'],
    view: {
      at: { operation: 'fac.basecoat' },
      layers: ['foundation', 'walls', 'facade', 'insulation', 'openings', 'frame', 'slab'],
      camera: { target: { x: 13.1, y: 1.75, z: 9.7 }, alpha: 1.6, beta: 1.42, radius: 4.9 },
      overlays: ['mesh-corners'],
    },
  },
  {
    id: 'finish',
    title: 'Нанести декоративный слой',
    purpose: 'Закрыть систему от дождя и солнца и получить ровный цвет.',
    inputs: ['Сухой базовый слой', 'Подходящая погода', 'Краска или штукатурка одной партии'],
    materials: ['facade-render'],
    tools: ['trowel', 'plastering-machine'],
    equipment: ['eq-scaffold'],
    people: ['Фасадчики'],
    visualChange:
      'Западная стена с двумя пробными выкрасками. Стрелки показывают, сколько солнца уходит обратно.',
    doneWhen: [
      'Стена закончена от угла до угла без перерыва',
      'Нет пятен и полос от ярусов лесов',
      'Тон разрешён производителем системы',
    ],
    commonMistakes: [
      {
        mistake: 'Работать на солнце и ветру без защиты',
        consequence: 'Слой высыхает раньше, чем набирает прочность. Остаются стыки и мелкие трещины.',
      },
      {
        mistake: 'Повесить сетку на леса, не спросив их монтажников',
        consequence: 'Сетка ловит ветер, как парус. Леса, не рассчитанные на это, может оторвать от стены.',
      },
    ],
    operations: ['fac.finish'],
    view: {
      at: { operation: 'fac.finish' },
      layers: ['soil', 'earthworks', 'foundation', 'facade', 'openings', 'roof', 'terrain', 'walls'],
      camera: { target: { x: 0, y: 1.6, z: 5.3 }, alpha: -2.75, beta: 1.3, radius: 9.5 },
      overlays: ['finish-sun'],
    },
  },
  {
    id: 'plinth',
    title: 'Закончить низ и верх',
    purpose: 'Защитить края, через которые вода попадает за систему.',
    inputs: ['Отметка будущей отмостки', 'Крышка парапета', 'Отливы окон'],
    materials: ['xps', 'facade-render', 'sealing-tape', 'parapet-coping'],
    tools: ['putty-knife', 'spirit-level'],
    equipment: [],
    people: ['Фасадчики', 'Кровельщики'],
    visualChange: 'Крупный разрез низа стены: два вида утеплителя, стекающая вода и брызги от земли.',
    doneWhen: [
      'Внизу влагостойкий материал',
      'Отливы и крышка парапета имеют капельник',
      'Земля и плитка не поднимутся выше проектного уровня',
    ],
    commonMistakes: [
      {
        mistake: 'Опустить фасадную штукатурку прямо в землю',
        consequence: 'Она тянет влагу, темнеет и отслаивается снизу.',
      },
    ],
    view: {
      at: { operation: 'fac.finish' },
      layers: ['foundation', 'walls', 'insulation', 'facade', 'waterproofing', 'soil', 'earthworks'],
      section: { axis: 'x', position: 9.3 },
      camera: { target: { x: 9.3, y: 0.15, z: -0.1 }, alpha: -0.2, beta: 1.33, radius: 2.5 },
      overlays: ['plinth'],
    },
  },
  {
    id: 'fire',
    title: 'Снять леса и убрать горючее от стен',
    purpose: 'Принять фасад вблизи и не создать новый риск у готового дома.',
    inputs: ['Осмотр с каждого яруса', 'Заделка мест крепления лесов'],
    materials: ['facade-render', 'mineral-wool'],
    tools: ['scaffold'],
    equipment: ['eq-scaffold'],
    people: ['Прораб', 'Технадзор', 'Специалист по пожарной безопасности'],
    visualChange: 'Леса исчезли. У западной стены показан опасный бак и его безопасное место.',
    doneWhen: [
      'Дефекты записаны до демонтажа лесов',
      'Отверстия от креплений закрыты той же системой',
      'Место для баков и дров вынесено от стены',
    ],
    commonMistakes: [
      {
        mistake: 'Поставить мусорный бак под окном у горючего утеплителя',
        consequence: 'Пожар бака переходит на фасад и поднимается вверх.',
      },
    ],
    operations: ['fac.scaffold-down'],
    view: {
      at: { operation: 'fac.scaffold-down' },
      layers: ['soil', 'earthworks', 'terrain', 'foundation', 'facade', 'openings', 'roof', 'walls'],
      camera: { target: { x: -1.4, y: 1.3, z: 5.2 }, alpha: -2.5, beta: 1.22, radius: 13 },
      overlays: ['fire'],
    },
  },
]
