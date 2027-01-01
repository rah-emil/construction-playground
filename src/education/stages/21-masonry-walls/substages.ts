import type { Substage } from '@/domain/education'

const YARD_CAMERA = { target: { x: 6.6, y: 0.5, z: -4.6 }, alpha: -1.35, beta: 1.12, radius: 13 }
const FRAME_ONLY = ['terrain', 'soil', 'earthworks', 'foundation', 'frame', 'slab'] as const

export const substages: Substage[] = [
  {
    id: 'materials',
    title: 'Выбрать блок',
    purpose: 'Сравнить массу, теплопроводность, прочность и отношение к воде, а не только цену за штуку.',
    inputs: ['Проект стен', 'Энергетический расчёт', 'Готовый каркас'],
    materials: ['hollow-clay-block', 'aac-block', 'concrete-block', 'masonry-mortar', 'thin-bed-adhesive'],
    tools: ['tape-measure'],
    equipment: [],
    people: ['Архитектор', 'Инженер-конструктор', 'Собственник'],
    visualChange: 'Рядом с каркасом стоят три блока, увеличенные в 4 раза. Видно, где внутри воздух.',
    doneWhen: [
      'Марка блока записана в проекте',
      'Известны масса и теплопроводность',
      'Выбран подходящий раствор или клей',
    ],
    commonMistakes: [
      {
        mistake: 'Заменить блок на стройке, потому что другой есть на складе',
        consequence: 'Меняются вес стен, утепление и крепёж. Каркас рассчитан на другую массу.',
      },
      {
        mistake: 'Сравнивать цену блока, а не квадратного метра стены',
        consequence: 'Не видны раствор, работа, утеплитель и отделка, которые часто решают всё.',
      },
    ],
    view: {
      at: { operation: 'slab.strip' },
      layers: [...FRAME_ONLY],
      ghost: ['frame', 'slab'],
      camera: YARD_CAMERA,
      overlays: ['samples'],
    },
  },
  {
    id: 'wall-jobs',
    title: 'Понять работу наружной стены',
    purpose: 'Увидеть, что стена одновременно встречает дождь, жару, шум и влажный воздух дома.',
    inputs: ['Климат участка', 'Стороны света'],
    materials: ['hollow-clay-block'],
    tools: [],
    equipment: [],
    people: ['Архитектор', 'Инженер по энергоэффективности'],
    visualChange:
      'Южная стена разрезана. Слева улица, справа комната, стрелки показывают воздействия с обеих сторон.',
    doneWhen: [
      'Для каждого воздействия назван слой, который его останавливает',
      'Слои показаны на разрезе проекта',
    ],
    commonMistakes: [
      {
        mistake: 'Ждать, что один блок решит все задачи',
        consequence: 'Толстая стена без наружной отделки мокнет, а мокрый блок хуже держит тепло.',
      },
    ],
    view: {
      at: { operation: 'walls.to-beam' },
      layers: ['soil', 'earthworks', 'terrain', 'foundation', 'frame', 'slab', 'walls'],
      section: { axis: 'x', position: 9.3 },
      camera: { target: { x: 9.3, y: 1.35, z: -0.6 }, alpha: -0.12, beta: 1.42, radius: 8 },
      overlays: ['wall-jobs'],
    },
  },
  {
    id: 'first-course',
    title: 'Отсечь влагу и выставить первый ряд',
    purpose: 'Не пустить капиллярную влагу в кладку и задать ровность всей стены.',
    inputs: ['Чистая плита', 'Разметка осей и проёмов'],
    materials: ['bitumen-membrane', 'hollow-clay-block', 'masonry-mortar'],
    tools: ['laser-level', 'string-line', 'spirit-level', 'trowel'],
    equipment: [],
    people: ['Каменщики', 'Прораб'],
    visualChange:
      'На краю плиты лежит тонкая полоса, на ней стоит первый ряд. Синие стрелки доходят до полосы и останавливаются.',
    doneWhen: [
      'Полоса сплошная, стыки внахлёст',
      'Ряд ровный по лазеру',
      'Проёмы совпадают с планом',
      'Диагонали комнат проверены',
    ],
    commonMistakes: [
      {
        mistake: 'Выравнивать кривую плиту растущей толщиной раствора',
        consequence: 'Толстый шов сжимается сильнее тонкого, стена уходит из плоскости.',
      },
      {
        mistake: 'Оставить разрыв в полосе у колонны',
        consequence: 'Через него влага поднимется в кладку, внизу появятся соль и отстающая штукатурка.',
      },
    ],
    operations: ['walls.dpc', 'walls.first-course'],
    view: {
      at: { operation: 'walls.first-course' },
      layers: ['foundation', 'waterproofing', 'walls', 'soil'],
      section: { axis: 'x', position: 9.3 },
      camera: { target: { x: 9.3, y: 0.06, z: 0.2 }, alpha: -0.25, beta: 1.32, radius: 1.75 },
      overlays: ['dpc'],
    },
  },
  {
    id: 'bond',
    title: 'Класть с перевязкой',
    purpose: 'Соединить отдельные блоки в одну стену.',
    inputs: ['Ровный первый ряд', 'Замешанный раствор'],
    materials: ['hollow-clay-block', 'masonry-mortar'],
    tools: ['trowel', 'string-line', 'spirit-level', 'masonry-saw'],
    equipment: [],
    people: ['Каменщики'],
    visualChange:
      'Стены дома выросли до подоконников. Перед ними стоят два образца кладки: правильный и ошибочный.',
    doneWhen: [
      'Вертикальные швы соседних рядов смещены',
      'Швы заполнены',
      'Стена вертикальна и ровна по правилу',
    ],
    commonMistakes: [
      {
        mistake: 'Ставить блоки точно один над другим',
        consequence: 'Вертикальный шов становится готовой линией трещины.',
      },
      {
        mistake: 'Резать блоки болгаркой без воды, пылеудаления и защиты дыхания',
        consequence: 'Мелкая кварцевая пыль попадает глубоко в лёгкие и вредит им необратимо.',
      },
    ],
    operations: ['walls.to-sill'],
    view: {
      at: { operation: 'walls.to-sill' },
      layers: ['soil', 'earthworks', 'terrain', 'foundation', 'frame', 'slab', 'walls'],
      ghost: ['frame', 'slab'],
      camera: { target: { x: 5.7, y: 0.5, z: -4 }, alpha: -1.5, beta: 1.2, radius: 12.5 },
      overlays: ['bond'],
    },
  },
  {
    id: 'scaffold',
    title: 'Подняться на леса',
    purpose: 'Дать каменщикам устойчивое рабочее место и закрыть край до работ на высоте.',
    inputs: ['Уплотнённая площадка вокруг дома', 'Кладка до подоконников'],
    materials: ['hollow-clay-block', 'masonry-mortar'],
    tools: ['scaffold', 'hard-hat', 'harness'],
    equipment: ['eq-scaffold'],
    people: ['Монтажники лесов', 'Координатор безопасности', 'Каменщики'],
    visualChange: 'Вокруг дома появились леса с настилами и перилами. Простенки поднялись до верха проёмов.',
    doneWhen: [
      'Леса собрал и принял обученный человек',
      'Есть перила и безопасный подъём',
      'Настил не перегружен поддонами',
    ],
    commonMistakes: [
      {
        mistake: 'Класть верхние ряды со стремянки или с бочки',
        consequence: 'Обе руки заняты блоком, держаться нечем. Падение с небольшой высоты тоже калечит.',
      },
    ],
    operations: ['walls.scaffold', 'walls.to-lintel'],
    view: {
      at: { operation: 'walls.to-lintel' },
      layers: ['soil', 'earthworks', 'terrain', 'foundation', 'frame', 'slab', 'walls', 'site'],
      highlight: ['scaffold.*'],
      camera: { target: { x: 4.5, y: 1.8, z: 0.5 }, alpha: -2, beta: 1.2, radius: 18 },
      overlays: ['scaffold-parts'],
    },
  },
  {
    id: 'infill',
    title: 'Заполнить каркас до балок',
    purpose: 'Закрыть дом, не превращая блоки в случайную опору крыши.',
    inputs: ['Каркас набрал прочность, стойки сняты', 'Перемычки стоят'],
    materials: ['hollow-clay-block', 'masonry-mortar'],
    tools: ['trowel', 'spirit-level', 'scaffold'],
    equipment: ['eq-scaffold'],
    people: ['Каменщики', 'Инженер-конструктор'],
    visualChange:
      'Стены дошли до балок. Толстые стрелки идут по колоннам, тонкие показывают собственный вес кладки.',
    doneWhen: [
      'Под балкой оставлен шов по проекту',
      'Стены стоят на плите, а не на мусоре',
      'Проёмы сохранили размер',
    ],
    commonMistakes: [
      {
        mistake: 'Класть стены, пока под перекрытием ещё стоят стойки',
        consequence: 'Когда стойки уберут, балка прогнётся и нажмёт на свежую кладку.',
      },
    ],
    operations: ['walls.to-beam'],
    view: {
      at: { operation: 'walls.to-beam' },
      layers: ['soil', 'earthworks', 'terrain', 'foundation', 'frame', 'slab', 'walls'],
      highlight: ['column.A1', 'column.B1', 'column.C1', 'column.D1'],
      camera: { target: { x: 7.5, y: 1.9, z: 0 }, alpha: -1.25, beta: 1.32, radius: 21 },
      overlays: ['load-path'],
    },
  },
  {
    id: 'quake',
    title: 'Учесть землетрясение',
    purpose: 'Понять, почему заполнение обсуждают с конструктором, хотя крышу оно не держит.',
    inputs: ['Расчёт каркаса', 'Схема проёмов и низких стен'],
    materials: ['wall-tie'],
    tools: [],
    equipment: [],
    people: ['Инженер-конструктор'],
    visualChange:
      'Перед домом две рамы: с полной стеной и со стеной до середины. Красные кресты отмечают короткие колонны.',
    doneWhen: [
      'Конструктор знает материал и места всех стен',
      'Отделение или плотное примыкание указано в проекте',
      'Низкие стены у колонн проверены',
    ],
    commonMistakes: [
      {
        mistake: 'Добавить низкую стенку между колоннами без согласования',
        consequence:
          'Свободная часть колонны становится короткой, жёсткой и берёт на себя слишком большую силу.',
      },
    ],
    view: {
      at: { operation: 'walls.to-beam' },
      layers: [...FRAME_ONLY],
      ghost: ['frame', 'slab'],
      camera: { target: { x: 6.6, y: 1.1, z: -4.6 }, alpha: -1.5, beta: 1.35, radius: 18 },
      overlays: ['quake'],
    },
  },
  {
    id: 'partitions',
    title: 'Разделить дом перегородками',
    purpose: 'Создать комнаты и дать каждой границе нужные свойства: тишину, влагостойкость, крепление.',
    inputs: ['Планировка', 'Места дверей', 'Места тяжёлых шкафов и труб'],
    materials: ['hollow-clay-block', 'masonry-mortar', 'precast-lintel'],
    tools: ['laser-level', 'string-line', 'trowel', 'spirit-level'],
    equipment: [],
    people: ['Каменщики', 'Сантехник', 'Электрик'],
    visualChange: 'Дом разрезан горизонтально. Цветом выделены перегородки с особыми требованиями.',
    doneWhen: [
      'Двери открываются в нужную сторону',
      'Проёмы совпадают с размером дверей',
      'Перегородки связаны с наружными стенами',
      'Места штроб согласованы',
    ],
    commonMistakes: [
      {
        mistake: 'Штробить тонкую стену с двух сторон в одном месте',
        consequence: 'Остаётся слабая перемычка в пару сантиметров, она трескается и пропускает звук.',
      },
      {
        mistake: 'Не отметить, где повиснут шкафы и бойлер',
        consequence: 'Крепёж попадёт в пустоту блока и вырвется.',
      },
    ],
    operations: ['walls.partitions'],
    view: {
      at: { operation: 'walls.partitions' },
      layers: ['foundation', 'frame', 'walls', 'partitions'],
      section: { axis: 'y', position: 1.5 },
      camera: { target: { x: 7.5, y: 0.6, z: 4.8 }, alpha: -1.5708, beta: 0.3, radius: 22 },
      overlays: ['partition-map'],
    },
  },
]
