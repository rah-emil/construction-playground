import { adjustmentsFor, SOILS } from '@/environment'
import type { Experiment, OverlayItem } from '@/domain/education'
import type { SoilType } from '@/domain/environment'
import { box, estimateOf, GROUND, num, plain, withParams } from './shared/helpers'

const CUT = 7.4
/** Lower edge of the drawn soil, m. */
const BOTTOM = -4.8
const CHOICES: SoilType[] = ['rock', 'gravel', 'sand', 'clay', 'loam', 'fill', 'organic', 'expansive-clay']

/** The cut faces away from the sun, so the colour of the soil is mixed with white to stay readable. */
const lighter = (hex: string) =>
  `#${[1, 3, 5]
    .map((i) => Math.round(Number.parseInt(hex.slice(i, i + 2), 16) * 0.55 + 255 * 0.45))
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')}`

const experiment: Experiment = {
  id: 'foundation-soil',
  title: 'Один дом, разные грунты',
  question: 'Почему у соседа фундамент глубже, хотя дом такой же?',
  stageIds: ['06-geology-geotechnics', '08-site-suitability', '16-foundation-concepts'],
  baseline:
    'Чтобы глубина была видна, под домом показан ленточный фундамент. Климат и вода прежние, меняется только грунт.',
  parameterLabel: 'Грунт под домом',
  control: {
    type: 'options',
    options: CHOICES.map((id) => ({ value: id, label: SOILS.find((soil) => soil.id === id)?.name.ru ?? id })),
    initial: 'expansive-clay',
  },
  apply: (state, value) => {
    const next = withParams(state, { foundation: 'strip' })
    return { ...next, environment: { ...next.environment, soilId: value as SoilType } }
  },
  view: {
    at: { operation: 'slab.strip' },
    layers: ['terrain', 'earthworks', 'foundation', 'frame', 'slab'],
    section: { axis: 'x', position: CUT },
    camera: { target: { x: CUT, y: -1, z: 4.8 }, alpha: -0.15, beta: 1.28, radius: 18 },
  },
  overlays: ({ model, environment }) => {
    const { width } = model.params
    const { footingDepth } = adjustmentsFor(environment)
    const { layers } = environment.soil
    let top = GROUND
    // Coloured sheets just behind the cut: solid parts of the house stay in front of them.
    const sheets = layers.flatMap((layer, i): OverlayItem[] => {
      const from = top
      const to = i === layers.length - 1 ? BOTTOM : Math.max(BOTTOM, top - layer.thickness)
      top = to
      if (from - to < 0.01) return []
      const y = (from + to) / 2
      return [
        {
          id: `layer-${i}`,
          // The topsoil is already stripped and too thin for a label.
          label: i > 0 ? layer.name.ru : undefined,
          labelAt: { x: CUT + 0.05, y, z: width + 1.6 },
          geometry: [box({ x: CUT - 0.05, y, z: width / 2 }, 0.02, from - to, width + 6)],
          look: plain(lighter(layer.color)),
        },
      ]
    })
    return [
      {
        id: 'soil',
        title: 'Слои грунта и глубина подошвы',
        items: [
          ...sheets,
          {
            id: 'depth',
            dimension: {
              from: { x: CUT + 0.1, y: GROUND, z: -0.9 },
              to: { x: CUT + 0.1, y: GROUND - footingDepth, z: -0.9 },
            },
          },
        ],
      },
    ]
  },
  metrics: [
    {
      label: 'Глубина подошвы',
      unit: 'm',
      digits: 2,
      formula:
        'наибольшее из: базовая, мороз + 0,1, слабый слой + 0,1, зона набухания; в модели не глубже 2 м',
      value: ({ environment }) => adjustmentsFor(environment).footingDepth,
    },
    {
      label: 'Щебёночная подготовка',
      unit: 'm',
      digits: 2,
      formula: 'базовая + добавки за плотный, слабый или мокрый грунт',
      value: ({ environment }) => adjustmentsFor(environment).gravelBed,
    },
    {
      label: 'Объём котлована',
      unit: 'm3',
      digits: 0,
      formula: 'Σ площадь участка дна × глубина',
      value: ({ model }) => model.metrics.excavationVolume,
    },
    {
      label: 'Бетон фундамента',
      unit: 'm3',
      digits: 1,
      formula: 'Σ объём лент и плиты пола',
      value: ({ model }) => model.metrics.foundationConcrete,
    },
    {
      label: 'Этап «Фундамент», демонстрационные цены',
      unit: '€',
      digits: 0,
      formula: 'Σ объём × цена этапа 17',
      value: ({ model }) => estimateOf(model, { type: 'stage', stageId: '17-foundation' }).total,
    },
  ],
  explain: (before, after) => {
    const a = adjustmentsFor(before.environment)
    const b = adjustmentsFor(after.environment)
    const soil = after.environment.soil.name.ru.toLowerCase()
    const reason = b.notes.find((note) => note.parameter === 'soil')
    const swapped = before.model.params.foundation !== 'strip'
    return (
      `Грунт: ${soil}. Подошва ${b.footingDepth > a.footingDepth ? 'ушла глубже' : b.footingDepth < a.footingDepth ? 'поднялась' : 'осталась на той же глубине'}: ` +
      `${num(a.footingDepth, 2)} → ${num(b.footingDepth, 2)} м. ` +
      (reason
        ? `${reason.reason} `
        : 'Этот грунт не требует опускаться ниже обычного, важнее ровное непромоченное дно. ') +
      'Каждый лишний сантиметр глубины умножается на длину всех лент, поэтому растут и земля, и бетон.' +
      (swapped
        ? ' Часть разницы в бетоне появилась и потому, что в вашем доме стоит другой тип фундамента.'
        : '')
    )
  },
  limits:
    'Глубины получены по простым учебным правилам, а не расчётом. На слабых грунтах лента может вообще не подойти. Тип и глубину выбирает инженер по изысканиям.',
}

export default experiment
