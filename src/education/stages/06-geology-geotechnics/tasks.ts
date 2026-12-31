import type { StageTask, StageView } from '@/domain/education'
import { formatNumber } from '@/utils/units'
import { CUT_X } from './cuts'
import { depthsOf } from './scene'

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
]
