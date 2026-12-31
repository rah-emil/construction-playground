import { highestGroundwater } from '@/environment'
import type { Experiment, OverlayItem } from '@/domain/education'
import { box, foundationBottom, GROUND, num, plain } from './shared/helpers'

const MOISTURE = {
  dry: { groundwaterDepth: 8, groundwaterRise: 1 },
  wet: { groundwaterDepth: 1.8, groundwaterRise: 1 },
  high: { groundwaterDepth: 0.8, groundwaterRise: 0.5 },
}
const Z = -8
const SOIL_BOTTOM = GROUND - 1.5

/** Teaching picture: how high the damp climbs in an unprotected wall, m above the ground. */
const dampHeight = (depth: number) => Math.min(1.2, Math.max(0.25, 1.3 - 0.5 * depth))

const experiment: Experiment = {
  id: 'why-waterproofing',
  title: 'Две стены в одной мокрой земле',
  question: 'Что меняет слой толщиной в несколько миллиметров?',
  stageIds: ['07-water-climate-hazards', '16-foundation-concepts', '18-underground-services'],
  baseline:
    'Перед домом два одинаковых образца стены. Левый без гидроизоляции, правый с ней. Меняется влажность грунта.',
  parameterLabel: 'Вода в грунте',
  control: {
    type: 'options',
    options: [
      { value: 'dry', label: 'Глубоко, грунт только влажный' },
      { value: 'wet', label: 'Поднимается в сезон дождей' },
      { value: 'high', label: 'Стоит у самой поверхности' },
    ],
    initial: 'high',
  },
  apply: (state, value) => ({
    ...state,
    environment: {
      ...state.environment,
      site: { ...state.environment.site, ...MOISTURE[value as keyof typeof MOISTURE] },
    },
  }),
  view: {
    at: 'complete',
    layers: ['walls', 'openings', 'facade', 'roof', 'insulation'],
    ghost: ['walls', 'openings', 'facade', 'roof', 'insulation'],
    camera: { target: { x: 7.5, y: 0, z: Z }, alpha: -1.35, beta: 1.25, radius: 11 },
  },
  overlays: ({ model, environment }) => {
    const depth = highestGroundwater(environment.site)
    const waterTop = Math.max(SOIL_BOTTOM + 0.05, GROUND - depth)
    const damp = dampHeight(depth)
    const middle = model.params.length / 2
    const sample = (x: number, protectedWall: boolean): OverlayItem[] => {
      const front = Z - 0.6
      const id = protectedWall ? 'with' : 'without'
      return [
        {
          id: `${id}-soil`,
          geometry: [-1, 1].map((side) =>
            box({ x: x + side * 0.92, y: (GROUND + SOIL_BOTTOM) / 2, z: Z }, 1.5, GROUND - SOIL_BOTTOM, 1.2),
          ),
          look: plain('#9b7b55'),
        },
        {
          id: `${id}-wall`,
          label: protectedWall ? 'С гидроизоляцией: сухо' : 'Без неё: вода поднимается',
          labelAt: { x, y: 1.5, z: front },
          geometry: [box({ x, y: (1.4 + SOIL_BOTTOM) / 2, z: Z }, 0.3, 1.4 - SOIL_BOTTOM, 1.2)],
          look: plain('#d8d3c8'),
        },
        {
          id: `${id}-water`,
          geometry: [-1, 1].map((side) =>
            box(
              { x: x + side * 0.92, y: (waterTop + SOIL_BOTTOM) / 2, z: Z - 0.012 },
              1.5,
              waterTop - SOIL_BOTTOM,
              1.21,
            ),
          ),
          look: plain('#2f7fb8', 0.75),
        },
        protectedWall
          ? {
              id: 'membrane',
              label: 'Гидроизоляция',
              labelAt: { x: x + 0.17, y: GROUND + 0.1, z: front },
              geometry: [
                ...[-1, 1].map((side) =>
                  box(
                    { x: x + side * 0.165, y: (GROUND + 0.15 + SOIL_BOTTOM) / 2, z: Z - 0.02 },
                    0.035,
                    GROUND + 0.15 - SOIL_BOTTOM,
                    1.22,
                  ),
                ),
                box({ x, y: SOIL_BOTTOM - 0.02, z: Z - 0.02 }, 0.36, 0.04, 1.22),
              ],
              look: plain('#1f2937'),
            }
          : {
              id: 'damp',
              label: 'Мокрое пятно и соли',
              labelAt: { x: x + 0.15, y: GROUND + damp, z: front },
              geometry: [
                box(
                  { x, y: (GROUND + damp + SOIL_BOTTOM) / 2, z: Z - 0.01 },
                  0.312,
                  GROUND + damp - SOIL_BOTTOM,
                  1.212,
                ),
              ],
              look: plain('#5d7686'),
            },
      ]
    }
    return [
      {
        id: 'samples',
        title: 'Схема без расчёта: высота сырости условна',
        items: [...sample(middle - 1.9, false), ...sample(middle + 1.9, true)],
      },
    ]
  },
  metrics: [
    {
      label: 'Самый высокий уровень воды от земли',
      unit: 'm',
      digits: 1,
      formula: 'глубина воды − сезонный подъём',
      value: ({ environment }) => highestGroundwater(environment.site),
    },
    {
      label: 'Запас от воды до низа фундамента дома',
      unit: 'm',
      digits: 1,
      formula: 'глубина воды − глубина подошвы (минус: вода выше подошвы)',
      value: (ctx) => highestGroundwater(ctx.environment.site) - (GROUND - foundationBottom(ctx)),
    },
  ],
  explain: (before, after) => {
    const a = highestGroundwater(before.environment.site)
    const b = highestGroundwater(after.environment.site)
    const start =
      Math.abs(a - b) < 1e-9
        ? 'Вода осталась на прежнем уровне. '
        : `Вода ${b < a ? 'поднялась' : 'опустилась'}: была в ${num(a)} м от поверхности, стала в ${num(b)} м. `
    return (
      start +
      'Бетон и кладка пронизаны тонкими порами. По ним вода ползёт вверх, как чай по кусочку сахара, даже если до самой воды ещё далеко. ' +
      'Наверху она испаряется, а соли остаются и рвут штукатурку. Мембрана перекрывает поры, поэтому правая стена сухая при любом уровне. ' +
      'Чем ближе вода, тем строже требования к стыкам: одна дыра отменяет весь слой.'
    )
  },
  limits:
    'Это качественная схема. Высота сырости не рассчитана: она зависит от пор, испарения и солей. При напоре воды нужна проектная система гидроизоляции, а не просто слой битума.',
}

export default experiment
