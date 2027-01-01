import type { Substage } from '@/domain/education'

/** North window of bedroom 2, seen from outside. */
const WINDOW = { target: { x: 13.1, y: 1.75, z: 9.6 }, alpha: 1.5, beta: 1.45, radius: 5.4 }
const SHELL = ['terrain', 'soil', 'earthworks', 'foundation', 'frame', 'slab', 'walls'] as const

export const substages: Substage[] = [
  {
    id: 'opening-size',
    title: 'Проверить проём',
    purpose: 'Получить прямоугольник нужного размера до того, как завод сделает окно.',
    inputs: ['Кладка до верха проёма', 'Спецификация окон'],
    materials: [],
    tools: ['tape-measure', 'laser-level', 'spirit-level'],
    equipment: [],
    people: ['Прораб', 'Замерщик оконной компании'],
    visualChange: 'На северной стене показаны ширина, высота и две диагонали проёма.',
    doneWhen: [
      'Ширина и высота измерены в нескольких местах',
      'Диагонали равны в пределах допуска',
      'Замер подписан',
    ],
    commonMistakes: [
      {
        mistake: 'Заказать окна по чертежу без замера',
        consequence: 'Кладка отличается от чертежа. Рама не войдёт или щель придётся забивать пеной.',
      },
    ],
    view: {
      at: { operation: 'walls.to-lintel' },
      layers: [...SHELL],
      camera: WINDOW,
      overlays: ['opening-size'],
    },
  },
  {
    id: 'lintel',
    title: 'Поставить перемычку',
    purpose: 'Перенести вес кладки над проёмом на простенки.',
    inputs: ['Простенки одной высоты', 'Перемычка нужной длины из проекта'],
    materials: ['precast-lintel', 'masonry-mortar'],
    tools: ['spirit-level', 'trowel', 'tape-measure'],
    equipment: ['eq-scaffold'],
    people: ['Каменщики', 'Прораб'],
    visualChange: 'Перемычка лежит на простенках. Оранжевые стрелки идут сверху к ней, затем вниз по бокам.',
    doneWhen: [
      'Опирание с двух сторон соответствует проекту',
      'Перемычка лежит на растворе и по уровню',
      'Верх не перевёрнут',
    ],
    commonMistakes: [
      {
        mistake: 'Положить сборную балку вверх ногами',
        consequence: 'Арматура окажется в сжатой зоне, а растянутый низ останется без неё.',
      },
      {
        mistake: 'Опереть край на обрезок блока',
        consequence: 'Маленький кусок раскрошится: сила в этом месте больше, чем в обычном ряду.',
      },
    ],
    operations: ['walls.lintels'],
    view: {
      at: { operation: 'walls.lintels' },
      layers: [...SHELL],
      highlight: ['lintel.bedroom-2'],
      camera: { ...WINDOW, target: { x: 13.1, y: 2.15, z: 9.6 }, radius: 4.8 },
      overlays: ['lintel-work'],
    },
  },
  {
    id: 'corner-cracks',
    title: 'Прочитать трещину у окна',
    purpose: 'Отличать место риска от причины и знать, кого звать.',
    inputs: ['Готовая кладка', 'Фото с датой и линейкой'],
    materials: ['wall-tie'],
    tools: ['tape-measure'],
    equipment: [],
    people: ['Прораб', 'Инженер-конструктор'],
    visualChange: 'Красные линии расходятся от углов проёма, а низ слабой перемычки провис.',
    doneWhen: [
      'Записаны место, ширина и дата трещины',
      'Понятно, растёт ли она',
      'Причину назвал специалист',
    ],
    commonMistakes: [
      {
        mistake: 'Сразу замазать трещину',
        consequence: 'Пропадёт возможность увидеть, растёт ли она. Причина останется внутри.',
      },
    ],
    view: {
      at: { operation: 'walls.to-beam' },
      layers: [...SHELL],
      camera: { ...WINDOW, alpha: 1.75 },
      overlays: ['corner-cracks'],
    },
  },
  {
    id: 'top-joint',
    title: 'Оставить шов под балкой',
    purpose: 'Дать балке прогнуться, не раздавив заполнение.',
    inputs: ['Стены до балок', 'Решение конструктора о примыкании'],
    materials: ['pu-foam', 'sealant'],
    tools: ['foam-gun', 'tape-measure'],
    equipment: ['eq-scaffold'],
    people: ['Каменщики', 'Инженер-конструктор'],
    visualChange: 'Красная кривая показывает преувеличенный прогиб балки над гостиной.',
    doneWhen: [
      'Ширина шва соответствует проекту',
      'В шве нет кусков раствора',
      'Заполнение упругое и сплошное',
    ],
    commonMistakes: [
      {
        mistake: 'Забить шов раствором там, где проект требует податливый',
        consequence: 'Балка обопрётся на стену. Блоки выкрошатся, штукатурка треснет полосой под потолком.',
      },
    ],
    operations: ['walls.junctions'],
    view: {
      at: { operation: 'walls.junctions' },
      layers: [...SHELL],
      highlight: ['joint.top'],
      camera: { target: { x: 2.6, y: 2.75, z: 0 }, alpha: -1.45, beta: 1.4, radius: 6 },
      overlays: ['top-gap'],
    },
  },
  {
    id: 'ties',
    title: 'Связать стену с колоннами',
    purpose: 'Удержать заполнение от выпадения при толчке или сильном ветре.',
    inputs: ['Схема связей из проекта'],
    materials: ['wall-tie', 'masonry-mortar'],
    tools: ['cordless-drill', 'trowel'],
    equipment: [],
    people: ['Каменщики', 'Инженер-конструктор'],
    visualChange: 'Вид из комнаты: вдоль колонны видны связи, стрелка показывает толчок поперёк стены.',
    doneWhen: ['Тип и шаг связей совпадают с проектом', 'Связи сфотографированы до штукатурки'],
    commonMistakes: [
      { mistake: 'Загнуть связи и не завести их в шов', consequence: 'На вид они есть, но стену не держат.' },
    ],
    view: {
      at: { operation: 'walls.junctions' },
      layers: ['foundation', 'frame', 'walls'],
      highlight: ['joint.ties'],
      section: { axis: 'z', position: 2.6 },
      camera: { target: { x: 4.9, y: 1.45, z: 0.25 }, alpha: 1.2, beta: 1.35, radius: 4.2 },
      overlays: ['tie-force'],
    },
  },
  {
    id: 'bridges',
    title: 'Найти мостики холода',
    purpose: 'Увидеть до утепления, где бетон проводит тепло мимо блоков.',
    inputs: ['Готовая коробка', 'Разрезы узлов'],
    materials: ['eps', 'xps'],
    tools: ['thermal-camera'],
    equipment: [],
    people: ['Архитектор', 'Инженер по энергоэффективности'],
    visualChange: 'Каркас на южном фасаде закрашен красным. Это почти непрерывная сетка бетона.',
    doneWhen: [
      'Каждый красный участок имеет решение в узле',
      'Показаны окна, цоколь, парапет и опоры навеса',
    ],
    commonMistakes: [
      {
        mistake: 'Утеплить только поля между колоннами',
        consequence: 'Тепло найдёт бетон. Вдоль колонн останутся холодные полосы.',
      },
    ],
    view: {
      at: { operation: 'walls.junctions' },
      layers: [...SHELL],
      camera: { target: { x: 7.3, y: 1.5, z: 0 }, alpha: -1.4, beta: 1.36, radius: 21 },
      overlays: ['bridges'],
    },
  },
  {
    id: 'bare-section',
    title: 'Посмотреть поток тепла в разрезе',
    purpose: 'Связать наружный бетон с тёмным углом под потолком.',
    inputs: ['Разрез стены', 'Влажность в доме'],
    materials: [],
    tools: ['thermal-camera', 'moisture-meter'],
    equipment: [],
    people: ['Инженер по энергоэффективности'],
    visualChange: 'Толстая стрелка проходит через балку, тонкая через блоки. Синим отмечен холодный угол.',
    doneWhen: ['Понятно, где внутри будет самая холодная поверхность'],
    commonMistakes: [
      {
        mistake: 'Бороться с плесенью только краской',
        consequence: 'Поверхность остаётся холодной и снова мокнет.',
      },
    ],
    view: {
      at: { operation: 'walls.junctions' },
      layers: [...SHELL],
      section: { axis: 'x', position: 9.3 },
      camera: { target: { x: 9.3, y: 2.0, z: -0.2 }, alpha: -0.15, beta: 1.4, radius: 5.4 },
      overlays: ['heat-bare'],
    },
  },
  {
    id: 'sound',
    title: 'Проследить путь звука',
    purpose: 'Понять, почему толстая стена не спасает при щели под дверью.',
    inputs: ['Планировка', 'Источники шума'],
    materials: ['hollow-clay-block', 'sealant', 'mineral-wool'],
    tools: [],
    equipment: [],
    people: ['Архитектор', 'Акустик при высоких требованиях'],
    visualChange:
      'Дом разрезан горизонтально. Из гостиной в спальню идут три пути: прямой, через двери и по конструкции.',
    doneWhen: ['Для каждого пути есть решение', 'Розетки и трубы не образуют сквозных отверстий'],
    commonMistakes: [
      {
        mistake: 'Поставить розетки спина к спине с двух сторон стены',
        consequence: 'В этом месте остаётся тонкая крышка вместо перегородки, слышно каждое слово.',
      },
    ],
    view: {
      at: { operation: 'walls.junctions' },
      layers: ['foundation', 'frame', 'walls', 'partitions'],
      section: { axis: 'y', position: 1.6 },
      camera: { target: { x: 7.6, y: 0.8, z: 3 }, alpha: -1.35, beta: 0.55, radius: 15.5 },
      overlays: ['sound-paths'],
    },
  },
]
