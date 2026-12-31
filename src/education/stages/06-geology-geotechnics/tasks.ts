import type { StageTask, StageView } from '@/domain/education'
import { formatNumber } from '@/utils/units'
import { CUT_X } from './cuts'
import { CLAY_CV, raftDepth, yearsTo90 } from './ground'
import { depthsOf } from './helpers'

const HOLES: StageView = {
  at: 'empty-plot',
  layers: ['terrain', 'soil'],
  ghost: ['terrain', 'soil'],
  camera: { target: { x: 7.5, y: -3.4, z: 4 }, alpha: -1.15, beta: 1.2, radius: 34 },
  overlays: ['boreholes'],
}
const PANELS: StageView = {
  at: 'empty-plot',
  layers: ['terrain'],
  camera: { target: { x: 7.5, y: 4.6, z: 2 }, alpha: -1.57, beta: 1.45, radius: 23 },
  overlays: ['between'],
}

export const tasks: StageTask[] = [
  {
    type: 'choice',
    id: 'investigation-plan',
    title: 'Как исследовать участок?',
    intro:
      'Дом 15 × 9,6 м. Сосед предлагает свой отчёт, подрядчик — выкопать яму экскаватором, геолог — программу из нескольких точек с лабораторией. Что выбрать?',
    options: [
      {
        id: 'neighbour',
        label: 'Взять отчёт соседа: его дом в двадцати метрах',
        verdict: 'bad',
        explanation:
          'Двадцать метров — это много. На нижнем разрезе линза и выступ скалы помещаются между двумя скважинами одного дома.',
        view: PANELS,
      },
      {
        id: 'pit',
        label: 'Выкопать одну яму и посмотреть, что внутри',
        verdict: 'acceptable',
        explanation:
          'Шурф полезен: верхние слои видно глазами. Но он не достаёт до глубины, которую почувствует дом, не даёт испытаний и говорит только об одном месте.',
        view: {
          at: 'complete',
          layers: ['soil', 'foundation', 'frame', 'slab', 'walls', 'roof'],
          section: { axis: 'x', position: CUT_X },
          camera: { target: { x: CUT_X, y: -1.6, z: 4.8 }, alpha: -0.1, beta: 1.45, radius: 24 },
          overlays: ['influence'],
        },
      },
      {
        id: 'program',
        label: 'Заказать программу у геолога и показать ему отчёт соседа',
        verdict: 'good',
        explanation:
          'Точки стоят под домом, образцы идут в лабораторию, вода измерена. Отчёт соседа помогает выбрать глубину. Если скважины не совпадут, добавят ещё одну.',
        view: HOLES,
      },
    ],
    limits: 'Число и глубину точек для настоящего дома назначает геотехник.',
  },
  {
    type: 'calculation',
    id: 'layer-depth',
    title: 'На какой глубине начинается нижний слой?',
    intro:
      'Перед вами толщины слоёв текущего участка, сверху вниз. Сложите те, что лежат над последним, и найдите глубину его верха.',
    givens: ({ environment }) =>
      environment.soil.layers.map((layer, i) => ({
        label: `${i + 1}. ${layer.name.ru}`,
        value: layer.thickness,
        unit: 'м',
      })),
    answer: ({ environment }) => {
      const layers = depthsOf(environment.soil)
      const last = layers.at(-1)!
      const sum = layers
        .slice(0, -1)
        .map((layer) => formatNumber(layer.thickness, 2))
        .join(' + ')
      return {
        value: last.from,
        unit: 'м',
        tolerance: 0.05,
        solution: `${sum} = ${formatNumber(last.from, 2)} м. Ниже этой глубины начинается «${last.name.ru.toLowerCase()}». Смените грунт участка, и числа станут другими.`,
      }
    },
  },
  {
    type: 'sort',
    id: 'signs',
    title: 'Узнайте грунт по признакам',
    intro: 'Геолог записал наблюдения. К какому грунту они ближе?',
    buckets: [
      { id: 'fill', label: 'Насыпной' },
      { id: 'expansive', label: 'Набухающая глина' },
      { id: 'organic', label: 'Органический' },
      { id: 'sand', label: 'Песчаный' },
    ],
    items: [
      {
        id: 'bricks',
        label: 'В земле кирпичи, стекло и куски бетона',
        bucketId: 'fill',
        why: 'Такой слой принёс человек. Что лежит рядом, угадать нельзя.',
      },
      {
        id: 'cracks',
        label: 'Летом широкие трещины, зимой липкая масса',
        bucketId: 'expansive',
        why: 'Глина сильно меняет объём вместе с влажностью. Подтвердит лаборатория.',
      },
      {
        id: 'dark',
        label: 'Тёмный, лёгкий, видны остатки корней, пахнет болотом',
        bucketId: 'organic',
        why: 'Это растительные остатки. Они сильно сжимаются и продолжают разлагаться.',
      },
      {
        id: 'grains',
        label: 'Зёрна видны, сухой комок рассыпается в руке',
        bucketId: 'sand',
        why: 'Частицы держатся трением, а не слипанием.',
      },
      {
        id: 'layers-mixed',
        label: 'Соседние ямы совсем не похожи, слои перемешаны',
        bucketId: 'fill',
        why: 'Природа чаще укладывает слоями. Беспорядок — след засыпанной ямы или стройки.',
      },
    ],
    limits: 'Признаки дают догадку. Название и свойства грунта подтверждают испытания.',
  },
  {
    type: 'calculation',
    id: 'raft-depth',
    title: 'Какой глубины просить скважину?',
    intro:
      'Дом стоит на сплошной плите. Ориентир из приложения к Еврокоду 7: смотреть под плитой не меньше чем на полторы её ширины. Ширину берут по короткой стороне. Какая получится глубина?',
    givens: ({ model }) => [
      { label: 'Длина плиты', value: model.params.length, unit: 'м' },
      { label: 'Ширина плиты', value: model.params.width, unit: 'м' },
      { label: 'Множитель', value: 1.5, unit: '×' },
    ],
    answer: ({ model }) => ({
      value: raftDepth(model.params.width),
      unit: 'м',
      tolerance: 0.1,
      solution: `1,5 × ${formatNumber(model.params.width, 1)} = ${formatNumber(raftDepth(model.params.width), 1)} м ниже подошвы. Если раньше встретилась надёжная скала, геотехник может остановиться и объяснить это в отчёте.`,
    }),
    limits:
      'Это ориентир для разговора, а не норма для вашего дома. Для маленького дома на хорошем грунте геотехник может назначить меньше, для слабого — больше.',
  },
  {
    type: 'choice',
    id: 'read-blows',
    title: 'Средняя цифра хорошая. Строим?',
    intro:
      'Журнал зондирования, удары на каждой глубине: 1 м — 32, 2,5 м — 35, 4 м — 4, 5,5 м — 38. Подрядчик говорит: «В среднем 27, отличный грунт». Что ответить?',
    options: [
      {
        id: 'average',
        label: 'Согласиться: 27 ударов — это средняя плотность, такой грунт держит',
        verdict: 'bad',
        explanation:
          'Дом стоит не на среднем числе. На четырёх метрах всего 4 удара. Если там мягкий слой, сожмётся прежде всего он.',
        view: HOLES,
      },
      {
        id: 'ask',
        label: 'Спросить, что лежит на 4 м и есть ли это в других скважинах',
        verdict: 'good',
        explanation:
          'Одна цифра ещё не диагноз: мог быть и сбой испытания. Нужны образец, толщина слоя, соседняя скважина и расчёт осадки.',
        view: {
          at: 'empty-plot',
          layers: ['terrain'],
          camera: { target: { x: 6.5, y: 4.2, z: 2 }, alpha: -1.57, beta: 1.42, radius: 22 },
          overlays: ['weak-log'],
        },
      },
      {
        id: 'piles',
        label: 'Сразу заказать сваи до 5,5 м, раз там 38 ударов',
        verdict: 'bad',
        explanation:
          'Сваи — одно из возможных решений, но его выбирает конструктор по расчёту. Что лежит ниже 5,5 м, журнал не говорит.',
        view: PANELS,
      },
    ],
    limits: 'Числа придуманы. Для мягкой глины этот опыт груб, и геотехник выбирает другой способ.',
  },
  {
    type: 'parameter',
    id: 'drain-time',
    title: 'Сколько ждать, пока глина отдаст воду?',
    intro:
      'Слой глины не тоньше 3 м лежит под домом. Подберите условия, при которых 90 % осадки пройдёт за два года. Вода может уходить только вверх или вверх и вниз, если под глиной песок.',
    controls: [
      { id: 'layer', label: 'Толщина глины', unit: 'м', min: 1, max: 8, step: 0.5, initial: 6 },
      { id: 'sides', label: 'Сторон, куда уходит вода', unit: 'шт.', min: 1, max: 2, step: 1, initial: 1 },
    ],
    compute: ({ layer = 6, sides = 1 }) => {
      const path = layer / sides
      const years = yearsTo90(path)
      const solved = years <= 2 && layer >= 3
      return {
        outputs: [
          {
            label: 'Самый длинный путь воды',
            value: path,
            unit: 'м',
            digits: 2,
            formula: 'толщина ÷ стороны',
          },
          {
            label: 'До 90 % осадки',
            value: years,
            unit: 'лет',
            digits: 1,
            formula: `0,848 × путь² ÷ ${CLAY_CV} м²/год`,
          },
        ],
        solved,
        feedback: solved
          ? 'Получилось. Песок под глиной сократил путь воды вдвое, а время — вчетверо. Поэтому геотехник ищет даже тонкие песчаные прослойки.'
          : layer < 3
            ? 'Быстро, но слой тоньше заданных 3 м. Толщину слоя выбирает природа, а не мы.'
            : 'Долго. Время растёт как квадрат пути: слой вдвое толще ждёт вчетверо дольше. Попробуйте дать воде второй выход.',
      }
    },
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { target: { x: 7, y: 3.6, z: 2 }, alpha: -1.57, beta: 1.42, radius: 23 },
      overlays: ['time'],
    },
    limits:
      'Скорость 1 м² в год учебная: у настоящих глин она отличается во много раз. Её находят в лаборатории. Сцена показывает другой пример: путь воды 3 м.',
  },
  {
    type: 'order',
    id: 'sample-path',
    title: 'Путь образца',
    intro: 'Расставьте работы от первой к последней. Подумайте, что испортит образец, если поменять порядок.',
    items: [
      {
        id: 'program',
        label: 'Согласовать точки, глубину и список испытаний',
        why: 'От вопроса зависит, сколько образцов и каких брать.',
      },
      {
        id: 'drill',
        label: 'Пробурить до нужной глубины и поднять образец в трубке',
        why: 'Трубка сохраняет строение грунта.',
      },
      {
        id: 'seal',
        label: 'Закрыть торцы и подписать: скважина, глубина, дата',
        why: 'Без крышки образец высохнет, без подписи станет просто комком глины.',
      },
      {
        id: 'test',
        label: 'Сжать, намочить и измерить в лаборатории',
        why: 'Опыты повторяют то, что сделают дом и дождь.',
      },
      {
        id: 'report',
        label: 'Соединить скважины, воду и опыты в отчёт с выводами',
        why: 'Конструктору нужны не числа по отдельности, а поведение всего основания.',
      },
      { id: 'pit', label: 'Сравнить отчёт с открытым котлованом', why: 'Это последняя проверка до бетона.' },
    ],
  },
]
