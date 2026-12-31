import { thermalResistance } from '@/construction'
import type { Experiment } from '@/domain/education'
import { isInsulated, num, plain, skinOf, wallLayers, wallU, withParams } from './shared/helpers'

const CUT = 9.3

const experiment: Experiment = {
  id: 'insulation-thickness',
  title: 'Ещё сантиметр утеплителя',
  question: 'Два раза толще — в два раза теплее?',
  stageIds: ['02-building-physics', '12-systems-energy-design', '32-facade'],
  baseline: 'Блок и вид утеплителя прежние. Меняется только толщина слоя снаружи стены.',
  parameterLabel: 'Толщина утеплителя стен',
  control: { type: 'range', min: 0, max: 0.2, step: 0.01, unit: 'м', initial: 0.16 },
  apply: (state, value) => withParams(state, { facade: 'etics', wallInsulationThickness: Number(value) }),
  view: {
    at: 'complete',
    layers: ['walls', 'frame', 'insulation', 'facade', 'finishes', 'slab', 'foundation'],
    section: { axis: 'x', position: CUT },
    camera: { target: { x: CUT, y: 1.3, z: 0.1 }, alpha: -0.25, beta: 1.25, radius: 3.6 },
  },
  overlays: ({ model }) => {
    const u = wallU(model.params)
    const skin = skinOf(model.params)
    return [
      {
        id: 'heat',
        title: 'Поток тепла зимой: ширина стрелки по U',
        items: [
          ...[0.8, 1.3, 1.8].map((y, i) => ({
            id: `flow-${i}`,
            label: i === 1 ? `U = ${num(u, 2)} Вт/(м²·К)` : undefined,
            labelAt: { x: CUT + 0.05, y: y + 0.12, z: 0.75 },
            arrow: {
              from: { x: CUT + 0.05, y, z: 0.85 },
              to: { x: CUT + 0.05, y, z: -skin - 0.45 },
              flow: true,
              width: 0.012 + u * 0.035,
            },
            look: plain('#d97706'),
          })),
          ...(isInsulated(model.params)
            ? [
                {
                  id: 'thickness',
                  dimension: {
                    from: { x: CUT + 0.02, y: 2.05, z: 0 },
                    to: { x: CUT + 0.02, y: 2.05, z: -model.params.wallInsulationThickness },
                  },
                },
              ]
            : []),
        ],
      },
    ]
  },
  metrics: [
    {
      label: 'Сопротивление стены R',
      unit: 'м²·К/Вт',
      digits: 2,
      formula: 'R = Σ толщина ÷ теплопроводность: блок и утеплитель',
      value: ({ model }) => thermalResistance(wallLayers(model.params)),
    },
    {
      label: 'Теплопередача U',
      unit: 'Вт/(м²·К)',
      digits: 3,
      formula: 'U = 1 ÷ (0,13 + R + 0,04)',
      value: ({ model }) => wallU(model.params),
    },
    {
      label: 'Потери 1 м² при разнице 20 °C',
      unit: 'Вт/м²',
      digits: 1,
      formula: 'q = U × 20',
      value: ({ model }) => wallU(model.params) * 20,
    },
  ],
  explain: (before, after) => {
    const a = before.model.params
    const b = after.model.params
    const [ua, ub] = [wallU(a), wallU(b)]
    if (Math.abs(ua - ub) < 1e-9) return 'Толщина та же. Сравните 0, 5, 10 и 20 см.'
    return (
      `Тепла через квадратный метр уходит ${ub < ua ? 'меньше' : 'больше'}: ${num(ua * 20)} → ${num(ub * 20)} Вт/м². ` +
      'Сопротивление растёт ровно, по прямой: каждый сантиметр добавляет одинаковую порцию. А потери — это единица, делённая на сопротивление, поэтому они падают всё медленнее. ' +
      'Первые пять сантиметров меняют дом, последние пять — уже счёт за утеплитель.'
    )
  },
  limits:
    'Посчитаны блок и утеплитель, тонкая штукатурка почти ничего не добавляет. Расчёт для ровного участка стены без окон, углов, дюбелей и колонн. Летом в жару важны ещё тень, цвет фасада и масса стены.',
}

export default experiment
