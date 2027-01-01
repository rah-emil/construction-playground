import type { StageView, Substage } from '@/domain/education'

const scheme = (overlay: string, y: number, beta = 1.45): StageView => ({
  at: { operation: 'fin.ceilings' },
  layers: [],
  camera: { target: { x: 7.3, y, z: -4 }, alpha: -1.57, beta, radius: 9.6 },
  overlays: [overlay],
})
const ROOMS: NonNullable<StageView['layers']> = [
  'finishes',
  'walls',
  'partitions',
  'frame',
  'openings',
  'foundation',
  'insulation',
]

export const substages: Substage[] = [
  {
    id: 'layout',
    title: 'Раскладка плитки',
    purpose: 'Решить на бумаге, где окажутся обрезки, пока они ничего не стоят.',
    inputs: ['Точные размеры комнаты', 'Размер плитки и шва'],
    materials: ['porcelain-tile'],
    tools: ['tape-measure', 'laser-level'],
    equipment: ['Чертёж раскладки'],
    people: ['Плиточник', 'Хозяин или дизайнер'],
    visualChange:
      'Два одинаковых пола сверху: слева тонкая оранжевая полоска, справа ровная подрезка с двух сторон.',
    doneWhen: ['На чертеже подписана ширина каждой подрезки', 'Выбрана стена, на которую смотрят первой'],
    commonMistakes: [
      {
        mistake: 'Начать от угла, не считая',
        consequence: 'У последней стены остаётся узкая полоска. Она ломается и сразу видна.',
      },
    ],
    view: scheme('layout', 1.5),
  },
  {
    id: 'adhesive',
    title: 'Клей под плиткой',
    purpose: 'Увидеть, почему пустота под плиткой опасна.',
    inputs: ['Ровное сухое основание', 'Клей под выбранную плитку'],
    materials: ['tile-adhesive', 'porcelain-tile'],
    tools: ['notched-trowel', 'spirit-level'],
    equipment: ['Система выравнивания плитки'],
    people: ['Плиточник'],
    visualChange: 'Слева плитка на лепёшках треснула от удара, справа сплошной клей передал нагрузку полу.',
    doneWhen: ['Пробная плитка снята и клей на ней почти без пустот', 'При простукивании звук одинаковый'],
    commonMistakes: [
      {
        mistake: 'Приклеить плитку на пять точек, чтобы легче ровнять',
        consequence: 'Угол висит в воздухе и откалывается от упавшей кастрюли.',
      },
      {
        mistake: 'Намазать сразу большую площадь в жару',
        consequence: 'Клей покрывается коркой, и плитка лежит на нём, но не держится.',
      },
    ],
    view: scheme('bed', 1.15),
  },
  {
    id: 'wall-tiles',
    title: 'Плитка в санузле',
    purpose: 'Защитить мембрану и получить стены, которые легко мыть.',
    inputs: ['Мембрана, проверенная водой', 'Раскладка с учётом окна и труб'],
    materials: ['ceramic-wall-tile', 'tile-adhesive', 'tile-grout', 'sealant'],
    tools: ['tile-cutter', 'notched-trowel', 'laser-level'],
    equipment: ['Мокрый плиткорез', 'Респиратор'],
    people: ['Плиточник'],
    visualChange: 'Бирюзовая мембрана исчезла под плиткой, шов в углу остаётся мягким.',
    doneWhen: [
      'Швы сходятся по линии',
      'Углы заполнены эластичным герметиком',
      'Отверстия труб закроет накладка',
    ],
    commonMistakes: [
      {
        mistake: 'Заполнить угол обычной затиркой',
        consequence: 'Стены чуть двигаются, затирка трескается, и вода идёт в щель.',
      },
    ],
    operations: ['fin.wall-tiles'],
    view: {
      at: { operation: 'fin.wall-tiles' },
      layers: ['finishes', 'waterproofing', 'partitions', 'walls', 'frame', 'openings', 'foundation'],
      section: { axis: 'x', position: 7.85 },
      camera: { target: { x: 6.6, y: 1.25, z: 7.8 }, alpha: -0.12, beta: 1.38, radius: 5.2 },
      overlays: ['wall-tiles'],
    },
  },
  {
    id: 'ceiling',
    title: 'Подвесной потолок',
    purpose: 'Спрятать воздуховод и свет, но сохранить к ним доступ.',
    inputs: ['Испытанные трубы и каналы', 'Фото всего, что закроют'],
    materials: ['gypsum-board', 'luminaire'],
    tools: ['laser-level', 'cordless-drill', 'rotary-hammer'],
    equipment: ['Металлические профили и подвесы', 'Подъёмник листов'],
    people: ['Монтажник гипсокартона', 'Электрик'],
    visualChange: 'Разрез: лист висит на профилях под плитой, внутри проходит воздуховод, рядом есть люк.',
    doneWhen: ['Подвесы закреплены в плите', 'У каждого узла есть люк', 'Место люстры усилено'],
    commonMistakes: [
      {
        mistake: 'Повесить профиль на воздуховод или трубу',
        consequence: 'Потолок дрожит вместе с вентилятором и трескается по швам.',
      },
    ],
    operations: ['fin.ceilings'],
    view: scheme('ceiling', 1.6),
  },
  {
    id: 'putty',
    title: 'Шпаклёвка и боковой свет',
    purpose: 'Найти бугорки до краски, а не после.',
    inputs: ['Сухая штукатурка', 'План светильников и окон'],
    materials: ['wall-putty', 'fibreglass-mesh'],
    tools: ['putty-knife'],
    equipment: ['Яркий фонарь', 'Шлифовальная машинка с пылесосом'],
    people: ['Маляр'],
    visualChange: 'Один и тот же бугорок: при свете напротив он незаметен, при боковом отбрасывает тень.',
    doneWhen: ['Стены осмотрены фонарём вдоль поверхности', 'Пыль после шлифовки убрана'],
    commonMistakes: [
      {
        mistake: 'Принять стены днём при рассеянном свете',
        consequence: 'Вечером включают подсветку, и стена оказывается в волнах.',
      },
    ],
    view: scheme('raking', 1.5, 1.38),
  },
  {
    id: 'paint',
    title: 'Покраска',
    purpose: 'Закрыть стены ровным слоем, который можно мыть.',
    inputs: ['Сухие обеспыленные стены', 'Закрытые плёнкой окна и пол'],
    materials: ['interior-paint'],
    tools: ['paint-roller', 'moisture-meter'],
    equipment: ['Стремянка', 'Плёнка и малярная лента'],
    people: ['Маляр'],
    visualChange: 'Стены стали светлыми и ровными, пол ещё остаётся стяжкой.',
    doneWhen: ['Нет пятен и полос при боковом свете', 'Код краски записан'],
    commonMistakes: [
      {
        mistake: 'Остановиться посередине стены',
        consequence: 'Край высохнет, и новый слой ляжет заметной полосой.',
      },
      {
        mistake: 'Покрасить влажную стену',
        consequence: 'Краска пузырится и сходит плёнкой.',
      },
    ],
    operations: ['fin.paint'],
    view: {
      at: { operation: 'fin.paint' },
      layers: ROOMS,
      section: { axis: 'y', position: 2.65 },
      camera: { target: { x: 4.1, y: 1, z: 3.6 }, alpha: -1.5, beta: 0.68, radius: 13.5 },
      overlays: ['paint-order'],
    },
  },
  {
    id: 'floors',
    title: 'Чистовые полы',
    purpose: 'Закрыть стяжку покрытием, которое подходит к воде, теплу и жизни семьи.',
    inputs: ['Измеренная влажность стяжки', 'Прогретый тёплый пол', 'Покрашенные стены'],
    materials: ['porcelain-tile', 'tile-adhesive', 'tile-grout', 'laminate', 'engineered-wood'],
    tools: ['notched-trowel', 'tile-cutter', 'spirit-level'],
    equipment: ['Картон или плёнка для защиты пола'],
    people: ['Плиточник или укладчик пола'],
    visualChange: 'Во всех комнатах лежит чистовой пол, линия швов тянется вдоль гостиной.',
    doneWhen: ['Нет ступенек между плитками', 'У стен оставлен зазор', 'Готовый пол закрыт до переезда'],
    commonMistakes: [
      {
        mistake: 'Прижать ламинат вплотную к стене',
        consequence: 'Летом он расширяется, и посередине комнаты появляется горб.',
      },
    ],
    operations: ['fin.floors'],
    view: {
      at: { operation: 'fin.floors' },
      layers: ROOMS,
      section: { axis: 'y', position: 1.6 },
      camera: { target: { x: 6.4, y: 0.3, z: 3.8 }, alpha: -1.57, beta: 0.5, radius: 19 },
      overlays: ['floor'],
    },
  },
]
