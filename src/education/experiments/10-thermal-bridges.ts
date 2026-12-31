import { RSI } from '@/construction'
import type { HouseParams } from '@/domain/building'
import type { Experiment } from '@/domain/education'
import { box, columnU, isInsulated, num, plain, skinOf, wallU, withParams } from './shared/helpers'

const INSIDE = 20
const OUTSIDE = 0
/** Temperature of the inner face: the air next to it gives up heat through the resistance 0.13. */
const inner = (u: number) => INSIDE - u * RSI * (INSIDE - OUTSIDE)
const gap = (params: HouseParams) => inner(wallU(params)) - inner(columnU(params))
/** Column B1 on the south wall. */
const X = 5.05
const CUT = 1.6

const experiment: Experiment = {
  id: 'thermal-bridges',
  title: 'Колонна как открытая форточка',
  question: 'Почему плесень любит угол у колонны, а не середину стены?',
  stageIds: ['02-building-physics', '22-openings-junctions', '32-facade'],
  baseline: 'Внутри 20 °C, снаружи 0 °C. Сравниваем стену из блоков и бетонную колонну рядом.',
  parameterLabel: 'Утеплитель снаружи стены',
  control: { type: 'range', min: 0, max: 0.2, step: 0.01, unit: 'м', initial: 0 },
  apply: (state, value) => withParams(state, { facade: 'etics', wallInsulationThickness: Number(value) }),
  view: {
    at: { operation: 'fac.finish' },
    layers: ['walls', 'frame', 'insulation', 'facade', 'finishes', 'slab'],
    section: { axis: 'y', position: CUT },
    camera: { target: { x: X + 0.05, y: CUT, z: 0.1 }, alpha: -1.5708, beta: 0.35, radius: 3.4 },
  },
  overlays: ({ model }) => {
    const { params } = model
    const skin = skinOf(params)
    const places = [
      { id: 'block', x: X - 0.62, u: wallU(params), name: 'Блок' },
      { id: 'column', x: X, u: columnU(params), name: 'Колонна' },
    ]
    return [
      {
        id: 'bridge',
        title: 'Схема: стрелки показывают U каждого места, поток вбок не рассчитан',
        items: [
          ...places.map(({ id, x, u, name }) => ({
            id: `flow-${id}`,
            label: `${name}: внутри ${num(inner(u))} °C`,
            labelAt: { x, y: CUT + 0.05, z: 0.75 },
            arrow: {
              from: { x, y: CUT + 0.05, z: 0.7 },
              to: { x, y: CUT + 0.05, z: -skin - 0.4 },
              flow: true,
              width: 0.015 + u * 0.03,
            },
            look: plain('#d97706'),
          })),
          {
            id: 'cold-spot',
            label: isInsulated(params) ? 'Холодного пятна почти нет' : 'Холодное пятно',
            labelAt: { x: X + 0.45, y: CUT + 0.03, z: 0.36 },
            geometry: [box({ x: X, y: CUT + 0.01, z: 0.36 }, 0.5, 0.02, 0.05 + gap(params) * 0.05)],
            look: plain('#3b82f6'),
          },
        ],
      },
    ]
  },
  metrics: [
    {
      label: 'U стены по блоку',
      unit: 'Вт/(м²·К)',
      digits: 2,
      formula: 'U = 1 ÷ (0,13 + Σ толщина ÷ теплопроводность + 0,04)',
      value: ({ model }) => wallU(model.params),
    },
    {
      label: 'U по колонне',
      unit: 'Вт/(м²·К)',
      digits: 2,
      formula: 'та же формула, вместо блока 30 см бетона',
      value: ({ model }) => columnU(model.params),
    },
    {
      label: 'Поверхность стены внутри',
      unit: '°C',
      digits: 1,
      formula: '20 − U × 0,13 × (20 − 0)',
      value: ({ model }) => inner(wallU(model.params)),
    },
    {
      label: 'Поверхность колонны внутри',
      unit: '°C',
      digits: 1,
      formula: '20 − U × 0,13 × (20 − 0)',
      value: ({ model }) => inner(columnU(model.params)),
    },
  ],
  explain: (before, after) => {
    const a = before.model.params
    const b = after.model.params
    return (
      `Разница между стеной и колонной изнутри: ${num(gap(a))} → ${num(gap(b))} °C. ` +
      'Бетон проводит тепло в несколько раз лучше блока, и колонна работает как мостик наружу. Зимой её внутренняя поверхность холоднее, на ней первой оседает влага. ' +
      (isInsulated(b)
        ? 'Сплошной утеплитель снаружи укрывает и блок, и колонну одним пальто. Теперь почти всё сопротивление даёт он, и что под ним, уже не так важно.'
        : 'Без утеплителя тёплый блок не спасает: тепло уходит там, где легче пройти.')
    )
  },
  limits:
    'Схема качественная: тепло течёт ещё и вбок, поэтому настоящие температуры углов считают в двумерной программе. Влажность воздуха и мебель у стены здесь не учтены.',
}

export default experiment
