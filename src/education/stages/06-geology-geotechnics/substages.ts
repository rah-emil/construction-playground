import type { Substage } from '@/domain/education'
import { CUT_X } from './cuts'

const COLUMNS = { target: { x: 7, y: 3.2, z: 2 }, alpha: -1.5, beta: 1.35, radius: 25 }

export const substages: Substage[] = [
  {
    id: 'influence',
    title: 'Как глубоко дом чувствует землю',
    purpose: 'Понять, почему смотрят глубже подошвы фундамента.',
    inputs: ['Представление о давлении'],
    materials: [],
    tools: [],
    equipment: [],
    people: ['Геотехник', 'Инженер-конструктор'],
    visualChange:
      'Разрез дома и земли. Стрелки давления под плитой с глубиной становятся короче и расходятся.',
    doneWhen: ['Можете объяснить, чем опасен мягкий слой на трёх метрах'],
    commonMistakes: [
      {
        mistake: 'Проверить только верхние полметра',
        consequence: 'Слабый слой ниже сожмётся уже под готовым домом.',
      },
    ],
    view: {
      at: 'complete',
      layers: ['soil', 'foundation', 'frame', 'slab', 'walls', 'partitions', 'openings', 'roof', 'facade'],
      section: { axis: 'x', position: CUT_X },
      camera: { target: { x: CUT_X, y: -1.6, z: 4.8 }, alpha: -0.1, beta: 1.45, radius: 24 },
      overlays: ['influence'],
    },
  },
  {
    id: 'how-deep',
    title: 'До какой глубины смотреть',
    purpose: 'Связать глубину скважины с шириной фундамента.',
    inputs: ['Размер фундамента'],
    materials: [],
    tools: ['drilling-rig'],
    equipment: [],
    people: ['Геотехник', 'Инженер-конструктор'],
    visualChange:
      'Под плитой дома три проверки: ямка лопатой, шурф и скважина. До нужной глубины достаёт только одна.',
    doneWhen: ['Умножили ширину плиты на 1,5', 'Спросили, почему скважину остановили'],
    commonMistakes: [
      {
        mistake: 'Остановить скважину на первом твёрдом слое',
        consequence: 'Под тонкой коркой останется слабый слой, и о нём никто не узнает.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain', 'soil'],
      ghost: ['terrain', 'soil'],
      camera: { target: { x: 15, y: -6.2, z: 4.8 }, alpha: 0, beta: 1.42, radius: 34 },
      overlays: ['how-deep'],
    },
  },
  {
    id: 'boreholes',
    title: 'Скважины и образцы',
    purpose: 'Увидеть, что исследование — это несколько точек, а не весь участок.',
    inputs: ['Место дома на плане', 'Разрешение на изыскания'],
    materials: [],
    tools: ['drilling-rig', 'penetrometer'],
    equipment: [],
    people: ['Геолог', 'Бурильщик', 'Лаборант'],
    visualChange: 'Земля прозрачна. Четыре столбика керна стоят под углами будущего дома.',
    doneWhen: ['Точки стоят под домом', 'Образцы подписаны: скважина, глубина, дата', 'Измерен уровень воды'],
    commonMistakes: [
      {
        mistake: 'Бурить там, где проще подъехать',
        consequence: 'Отчёт честно опишет обочину, а не место под несущей колонной.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain', 'soil'],
      ghost: ['terrain', 'soil'],
      camera: { target: { x: 7.5, y: -3.4, z: 4 }, alpha: -1.15, beta: 1.2, radius: 34 },
      overlays: ['boreholes'],
    },
  },
  {
    id: 'blows',
    title: 'Сколько ударов нужно',
    purpose: 'Прочитать график зондирования рядом с колонкой грунта.',
    inputs: ['Колонка скважины', 'Журнал ударов'],
    materials: [],
    tools: ['drilling-rig', 'penetrometer'],
    equipment: [],
    people: ['Бурильщик', 'Геотехник'],
    visualChange:
      'Слева колонка слоёв, справа полоски: чем длиннее, тем больше ударов. Красные — слабый ответ, его проверяют. Чёрная метка — трубка не идёт.',
    doneWhen: ['Нашли самый слабый участок', 'Проверили, что лежит под твёрдым слоем'],
    commonMistakes: [
      {
        mistake: 'Смотреть на среднее число ударов',
        consequence: 'Среднее спрячет тонкий слабый слой, а осядет именно он.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { target: { x: 6.5, y: 4.2, z: 2 }, alpha: -1.57, beta: 1.42, radius: 22 },
      overlays: ['blows'],
    },
  },
  {
    id: 'layers',
    title: 'Слои под участком',
    purpose: 'Прочитать геологический разрез: что, какой толщины и где вода.',
    inputs: ['Колонки скважин'],
    materials: [],
    tools: [],
    equipment: [],
    people: ['Геолог', 'Инженер-конструктор'],
    visualChange: 'Участок разрезан поперёк. Подписаны слои выбранного грунта и уровни воды.',
    doneWhen: [
      'Назвали слой, на который можно было бы опереться',
      'Нашли разницу между летней и зимней водой',
    ],
    commonMistakes: [
      {
        mistake: 'Запомнить летний уровень воды',
        consequence: 'Зимой вода придёт в котлован или в подвал, хотя «её тут не было».',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain', 'soil', 'water'],
      section: { axis: 'x', position: CUT_X },
      camera: { target: { x: CUT_X, y: -4.8, z: 4 }, alpha: -0.1, beta: 1.42, radius: 36 },
      overlays: ['layers'],
    },
  },
  {
    id: 'between-holes',
    title: 'Ошибка между скважинами',
    purpose: 'Научиться видеть, где отчёт знает, а где предполагает.',
    inputs: ['Разрез из отчёта'],
    materials: [],
    tools: ['penetrometer'],
    equipment: [],
    people: ['Геолог', 'Геотехник'],
    visualChange:
      'Два разреза друг над другом. Скважины одни и те же, но внизу между ними линза и выступ скалы.',
    doneWhen: ['Показали два места, которые не попали в отчёт', 'Решили, где нужна ещё одна точка'],
    commonMistakes: [
      {
        mistake: 'Считать линию между скважинами измеренной',
        consequence: 'Половина дома окажется на слабой линзе и осядет сильнее.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { target: { x: 7.5, y: 4.6, z: 2 }, alpha: -1.57, beta: 1.45, radius: 23 },
      overlays: ['between'],
    },
  },
  {
    id: 'particles',
    title: 'Из чего состоит грунт',
    purpose: 'Связать размер частиц с водой и прочностью.',
    inputs: ['Образцы грунта'],
    materials: ['crushed-stone', 'sand'],
    tools: [],
    equipment: [],
    people: ['Лаборант', 'Геолог'],
    visualChange: 'Четыре увеличенных образца: гравий, песок, пыль и пластинки глины. Синие стрелки — вода.',
    doneWhen: ['Объяснили, почему вода уходит из гравия и стоит в глине'],
    commonMistakes: [
      {
        mistake: 'Засыпать дренаж вынутой глиной',
        consequence: 'Мелкие частицы забивают поры, и вода остаётся у дома.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { target: { x: 6.9, y: 0.7, z: 2 }, alpha: -1.5, beta: 1.15, radius: 22.5 },
      overlays: ['particles'],
    },
  },
  {
    id: 'lab',
    title: 'Три опыта в лаборатории',
    purpose: 'Понять, что делают с образцом и какие вопросы он закрывает.',
    inputs: ['Ненарушенный образец в трубке'],
    materials: [],
    tools: [],
    equipment: [],
    people: ['Лаборант', 'Геотехник'],
    visualChange:
      'Три стола. На первом образец сжимают грузом, на втором он набухает в воде, на третьем катают глиняный жгут.',
    doneWhen: ['Для каждого опыта назвали вопрос, на который он отвечает'],
    commonMistakes: [
      {
        mistake: 'Испытать образец, который высох в машине',
        consequence: 'Лаборатория честно измерит уже другой грунт.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { target: { x: 7.2, y: 1.9, z: 2 }, alpha: -1.52, beta: 1.3, radius: 21 },
      overlays: ['lab'],
    },
  },
  {
    id: 'familiar-soils',
    title: 'Скала, гравий, песок, суглинок, глина',
    purpose: 'Сравнить пять привычных оснований под одинаковым грузом.',
    inputs: ['Свойства частиц'],
    materials: [],
    tools: ['penetrometer', 'plate-compactor'],
    equipment: [],
    people: ['Геотехник'],
    visualChange: 'Пять колонок со слоями. Чем выше уровень осадки грунта, тем глубже ушёл бетонный блок.',
    doneWhen: ['Расставили пять грунтов по осадке', 'Назвали, что проверить у каждого'],
    commonMistakes: [
      {
        mistake: 'Успокоиться, услышав слово «скала»',
        consequence: 'Трещины, пустоты и неровная кровля скалы тоже требуют проверки.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: COLUMNS,
      overlays: ['familiar'],
    },
  },
  {
    id: 'difficult-soils',
    title: 'Пять трудных грунтов',
    purpose: 'Узнать грунты, с которыми не начинают работу без специалиста.',
    inputs: ['Сравнение привычных грунтов'],
    materials: [],
    tools: ['drilling-rig'],
    equipment: ['eq-piling-rig'],
    people: ['Геотехник', 'Инженер-конструктор'],
    visualChange: 'Новые пять колонок. Блок уходит глубже, а под набухающей глиной стрелка направлена вверх.',
    doneWhen: [
      'Объяснили, чем набухающая глина отличается от остальных',
      'Назвали признаки насыпного грунта',
    ],
    commonMistakes: [
      {
        mistake: 'Поставить лёгкий дом на набухающую глину, «он же лёгкий»',
        consequence: 'Лёгкий дом глине проще поднять, чем тяжёлый, и стены треснут.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { ...COLUMNS, target: { x: 6.4, y: 3.2, z: 2 }, alpha: -1.6, radius: 26 },
      overlays: ['difficult'],
    },
  },
  {
    id: 'time',
    title: 'Осадка идёт годами',
    purpose: 'Увидеть, почему на глине дом садится дольше, чем на песке.',
    inputs: ['Толщина глины', 'Результат опыта на сжатие'],
    materials: [],
    tools: [],
    equipment: [],
    people: ['Геотехник', 'Инженер-конструктор'],
    visualChange:
      'Два ряда. На песке блок сел сразу. На глине он опускается год за годом. Осадка сильно увеличена.',
    doneWhen: ['Объяснили, куда девается вода', 'Спросили, какая осадка придётся на время после отделки'],
    commonMistakes: [
      {
        mistake: 'Решить, что дом «уже сел», через месяц после стройки',
        consequence: 'На толстой глине впереди ещё годы осадки, и трещины придут после ремонта.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { target: { x: 7, y: 3.6, z: 2 }, alpha: -1.57, beta: 1.42, radius: 23 },
      overlays: ['time'],
    },
  },
  {
    id: 'passport',
    title: 'Паспорт нашего грунта',
    purpose: 'Собрать свойства выбранного участка и превратить их в вопросы.',
    inputs: ['Отчёт об исследовании'],
    materials: [],
    tools: [],
    equipment: [],
    people: ['Геотехник', 'Инженер-конструктор', 'Собственник'],
    visualChange:
      'Четыре шкалы: несущая способность, осадка, подъём, вода. Они меняются вместе с грунтом участка.',
    doneWhen: ['Для самой плохой шкалы записали вопрос конструктору'],
    commonMistakes: [
      {
        mistake: 'Выбрать фундамент по одной шкале',
        consequence: 'Прочный, но набухающий грунт обманет: держит хорошо, а дом двигает.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { target: { x: 7.2, y: 2.4, z: 2.6 }, alpha: -1.5, beta: 1.28, radius: 22 },
      overlays: ['passport'],
    },
  },
]
