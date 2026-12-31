import { adjustmentsFor, highestGroundwater } from '@/environment'
import type { Experiment, SceneContext } from '@/domain/education'
import { box, foundationBottom, GROUND, netQuantity, num, plain } from './shared/helpers'

const CUT = 7.4
/** Height of water above the lowest part of the foundation, m. */
const head = (ctx: SceneContext) =>
  Math.max(0, GROUND - highestGroundwater(ctx.environment.site) - foundationBottom(ctx))

const experiment: Experiment = {
  id: 'groundwater-level',
  title: 'Вода поднимается к дому',
  question: 'С какой глубины грунтовая вода начинает менять проект?',
  stageIds: ['05-survey-relief', '07-water-climate-hazards', '15-setting-out-earthworks'],
  baseline: 'Дом и грунт прежние. Сезонный подъём воды принят равным 0,5 м, меняется её обычная глубина.',
  parameterLabel: 'Глубина грунтовой воды от поверхности',
  control: { type: 'range', min: 0.5, max: 6, step: 0.1, unit: 'м', initial: 0.5 },
  apply: (state, value) => ({
    ...state,
    environment: {
      ...state.environment,
      site: { ...state.environment.site, groundwaterDepth: Number(value), groundwaterRise: 0.5 },
    },
  }),
  view: {
    at: { operation: 'slab.strip' },
    layers: ['terrain', 'earthworks', 'foundation', 'waterproofing', 'frame', 'slab', 'sewer'],
    section: { axis: 'x', position: CUT },
    camera: { target: { x: CUT, y: -0.9, z: 4.8 }, alpha: -0.12, beta: 1.3, radius: 17 },
  },
  overlays: (ctx) => {
    const { width } = ctx.model.params
    const { groundwaterDepth, groundwaterRise } = ctx.environment.site
    const usual = GROUND - groundwaterDepth
    const high = GROUND - highestGroundwater(ctx.environment.site)
    const bottom = Math.min(usual, high) - 0.9
    const pressure = head(ctx)
    return [
      {
        id: 'water',
        title: 'Грунтовая вода на разрезе',
        items: [
          {
            id: 'usual',
            label: `Обычно: ${num(groundwaterDepth)} м`,
            labelAt: { x: CUT + 0.05, y: usual, z: width + 1.5 },
            geometry: [
              box({ x: CUT - 0.04, y: (usual + bottom) / 2, z: width / 2 }, 0.02, usual - bottom, width + 6),
            ],
            look: plain('#2f7fb8', 0.6),
          },
          {
            id: 'season',
            label: `После дождей: выше на ${num(groundwaterRise)} м`,
            labelAt: { x: CUT + 0.05, y: high, z: -1.5 },
            geometry: [
              box(
                { x: CUT - 0.04, y: (usual + high) / 2, z: width / 2 },
                0.02,
                Math.max(0.02, high - usual),
                width + 6,
              ),
            ],
            look: plain('#7cc0e8', 0.6),
          },
          ...(pressure > 0
            ? [0.25, 0.5, 0.75].map((share, i) => ({
                id: `uplift-${i}`,
                label: i === 1 ? 'Вода давит снизу' : undefined,
                labelAt: { x: CUT + 0.05, y: foundationBottom(ctx) - 0.75, z: width * share },
                arrow: {
                  from: { x: CUT + 0.08, y: foundationBottom(ctx) - 0.9, z: width * share },
                  to: { x: CUT + 0.08, y: foundationBottom(ctx) - 0.1, z: width * share },
                  flow: true,
                  width: 0.06 + pressure * 0.12,
                },
                look: plain('#1d4ed8'),
              }))
            : []),
        ],
      },
    ]
  },
  metrics: [
    {
      label: 'Вода в сезон дождей, от поверхности',
      unit: 'm',
      digits: 1,
      formula: 'обычная глубина − сезонный подъём',
      value: ({ environment }) => highestGroundwater(environment.site),
    },
    {
      label: 'Напор на низ фундамента',
      unit: 'кПа',
      digits: 1,
      formula: '9,81 × высота воды над подошвой',
      value: (ctx) => 9.81 * head(ctx),
    },
    {
      label: 'Щебёночная подготовка',
      unit: 'm',
      digits: 2,
      formula: 'учебное правило: толще, если вода ближе 1 м',
      value: ({ environment }) => adjustmentsFor(environment).gravelBed,
    },
    {
      label: 'Дренажные трубы',
      unit: 'm',
      digits: 1,
      formula: 'учебное правило: кольцо, если вода ближе 1,5 м или есть другая причина',
      value: ({ model }) => netQuantity(model, 'drainage-pipe'),
    },
  ],
  explain: (before, after) => {
    const level = highestGroundwater(after.environment.site)
    const pressure = head(after)
    const drains = netQuantity(after.model, 'drainage-pipe')
    const same = Math.abs(highestGroundwater(before.environment.site) - level) < 1e-9
    return (
      `${same ? 'Уровень не изменился' : 'Уровень изменился'}: в дождливый сезон вода стоит в ${num(level)} м от поверхности. ` +
      (pressure > 0
        ? `Это выше подошвы, и вода давит на фундамент снизу: ${num(9.81 * pressure)} кПа. Котлован придётся осушать, а гидроизоляция работает под напором. `
        : 'Подошва выше воды, напора нет. Но поры грунта всё равно тянут влагу вверх. ') +
      (drains > 0
        ? 'Модель показывает дренаж и собирает воду по кольцу вокруг дома.'
        : 'Дренаж по этой причине пока не нужен.')
    )
  },
  limits:
    'Давление посчитано для стоячей воды. Дренаж и подушка добавлены по учебным правилам. Настоящий уровень наблюдают в скважине хотя бы один дождливый сезон, а решение принимает геотехник.',
}

export default experiment
