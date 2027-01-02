import { getMaterial } from '@/catalog'
import type { DemoPart, OverlayItem, StageOverlays } from '@/domain/education'
import type { MaterialLook } from '@/domain/catalog'
import type { BuildingModel } from '@/domain/building'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { samples } from './samples'

const p = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
/** Box by two opposite corners. */
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Primitive => ({
  type: 'box',
  center: { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2 },
  size: { x: x1 - x0, y: y1 - y0, z: z1 - z0 },
})
const line = (radius: number, ...points: Vec3[]): Primitive => ({ type: 'tube', radius, points })
const note = (id: string, label: string, labelAt: Vec3): OverlayItem => ({ id, label, labelAt })
const arrow = (
  id: string,
  from: Vec3,
  to: Vec3,
  look: MaterialLook,
  label?: string,
  width = 0.06,
  flow = true,
): OverlayItem => ({
  id,
  arrow: { from, to, width, flow },
  look,
  ...(label ? { label, labelAt: from } : {}),
})
/** Outer box of an element of the house: overlays follow the real geometry. */
function boundsOf(model: BuildingModel, id: string) {
  const boxes = (model.elements.find((element) => element.id === id)?.geometry ?? []).flatMap((g) =>
    g.type === 'box' ? [g] : [],
  )
  const range = (axis: 'x' | 'y' | 'z'): [number, number] =>
    boxes.length === 0
      ? [0, 1]
      : [
          Math.min(...boxes.map((b) => b.center[axis] - b.size[axis] / 2)),
          Math.max(...boxes.map((b) => b.center[axis] + b.size[axis] / 2)),
        ]
  return { x: range('x'), y: range('y'), z: range('z') }
}

const WATER: MaterialLook = { color: '#2f7fb8', pattern: 'plain' }
const HEAT: MaterialLook = { color: '#d97706', pattern: 'plain' }
const FAULT: MaterialLook = { color: '#b91c1c', pattern: 'plain' }
const OK: MaterialLook = { color: '#4d7c0f', pattern: 'plain' }
const AIR: MaterialLook = { color: '#0f766e', pattern: 'plain' }
const BLOCK: MaterialLook = { color: '#c0673f', pattern: 'block', scale: 0.4 }
const FOAM: MaterialLook = { color: '#f7f3e3', pattern: 'insulation' }
const GLUE: MaterialLook = { color: '#8b8f94', pattern: 'plain' }
const MESH: MaterialLook = { color: '#6aa7c8', pattern: 'tile', scale: 0.12 }
const RENDER: MaterialLook = { color: '#efe2c8', pattern: 'plain' }
/** Cut through a solid part of the south wall, m. */
const CUT_X = 9.3
const BASE = -0.5
const INSIDE = 20

/** Wall sample next to the house: every outer layer is shorter, the outside looks south. */
function peel(
  id: string,
  x: number,
  step: number,
  layers: [label: string, thickness: number, look: MaterialLook, part: DemoPart][],
): OverlayItem[] {
  let z = -4.6
  const height = 2.3
  return layers.map(([label, thickness, look, part], i) => {
    const x1 = x + step * (layers.length - i)
    const item: OverlayItem = {
      id: `${id}-${i}`,
      label,
      labelAt: p(x1 - step / 2, BASE + height - (i % 2) * 0.55 - 0.1, z - thickness),
      geometry: [box(x, BASE, z - thickness, x1, BASE + height, z)],
      look,
      part,
    }
    z -= thickness + 0.01
    return item
  })
}

/** Curve on the face of a cut. */
const curve = (id: string, points: Vec3[], look: MaterialLook): OverlayItem => ({
  id,
  geometry: [line(0.012, ...points)],
  look,
  onTop: true,
})

export const overlays: StageOverlays = ({ model, environment }) => {
  const { params } = model
  const { width, storeyHeight } = params
  const insulated = params.facade === 'etics' && params.wallInsulationThickness > 0
  const t = insulated ? params.wallInsulationThickness : 0
  const face = -(t + 0.02)
  const lambda = (id: string) => getMaterial(id)?.thermalConductivity?.numeric ?? 1
  const blockId = {
    'hollow-clay': 'hollow-clay-block',
    aac: 'aac-block',
    'concrete-block': 'concrete-block',
  }[params.wallBlock]
  const outside = Math.min(environment.climate.minTemperature, INSIDE - 5)

  /** Temperatures through the wall by thermal resistances in series, drawn as a curve on the cut. */
  const profile = (thickness: number) => {
    const resistances = [0.13, 0.25 / lambda(blockId), thickness / lambda(params.wallInsulation), 0.04]
    const total = resistances.reduce((sum, value) => sum + value, 0)
    let left = INSIDE
    const temperatures = [
      INSIDE,
      ...resistances.map((value) => (left -= ((INSIDE - outside) * value) / total)),
    ]
    const depths = [0.65, 0.25, 0, -thickness, -thickness - 0.4]
    const y = (value: number) => 0.9 + ((value - outside) / (INSIDE - outside)) * 1.3
    return {
      surface: temperatures[1]!,
      points: temperatures.map((value, i) => p(CUT_X + 0.03, y(value), depths[i]!)),
    }
  }
  const bare = profile(0)
  const current = profile(t > 0 ? t : 0.08)
  const z = width - face
  const window = boundsOf(model, 'window.bedroom-2')
  const [x0, x1, y0, y1] = [window.x[0], window.x[1], window.y[0], window.y[1]]
  const patch = (id: string, x: number, y: number, dx: number, dy: number, label?: string): OverlayItem => ({
    id,
    look: FAULT,
    ...(label ? { label, labelAt: p(x + dx * 0.25, y + dy * 0.3, z) } : {}),
    geometry: [-0.12, -0.06, 0, 0.06, 0.12].map((shift) =>
      line(
        0.012,
        p(x + dx * (0.02 + shift) + dx * 0.12, y + dy * (0.14 - shift) - dy * 0.12 - dy * 0.12, z + 0.01),
        p(x + dx * (0.16 + shift) + dx * 0.12, y + dy * (0.28 - shift) - dy * 0.12, z + 0.01),
      ),
    ),
  })
  /** Back side of a board, 2.5 times larger than life. */
  const board = (x: number): Primitive => box(x, BASE, -4.6, x + 2.5, BASE + 1.5, -4.35)
  const dab = (x: number, y: number): Primitive => ({
    type: 'cylinder',
    from: p(x, y, -4.6),
    to: p(x, y, -4.72),
    radius: 0.24,
  })

  return [
    {
      id: 'systems',
      title: 'Три фасадные системы',
      items: [
        ...peel('plain', 1.5, 1.2, [
          ['Блок', 0.5, BLOCK, samples.block],
          ['Штукатурка', 0.06, RENDER, samples.render],
        ]),
        ...peel('etics', 5.1, 0.95, [
          ['Блок', 0.5, BLOCK, samples.block],
          ['Утеплитель', 0.35, FOAM, samples.eticsFoam],
          ['Сетка в клее', 0.05, MESH, samples.mesh],
          ['Декоративный слой', 0.04, RENDER, samples.finish],
        ]),
        ...peel('vented', 10.1, 0.95, [
          ['Блок', 0.5, BLOCK, samples.block],
          ['Утеплитель', 0.35, FOAM, samples.ventedFoam],
          ['Воздушный зазор', 0.2, { color: '#7dd3fc', pattern: 'plain', opacity: 0.25 }, samples.gap],
          ['Облицовка', 0.08, { color: '#7c5a43', pattern: 'wood' }, samples.cladding],
        ]),
        arrow('air', p(10.5, BASE, -5.6), p(10.5, 2.3, -5.6), AIR, undefined, 0.07),
        note('t1', 'Тонкая штукатурка', p(2.7, 2.35, -4.9)),
        note('t2', 'Утеплённая, ETICS', p(7, 2.35, -4.9)),
        note('t3', 'Вентилируемая', p(12, 2.35, -4.9)),
      ],
    },
    {
      id: 'base-check',
      title: 'Что проверить до утепления',
      items: [
        note('wall', 'Основание сухое, прочное, ровное', p(9.4, 1.4, -0.02)),
        note('roof', 'Верх парапета закрыт от дождя', p(6, storeyHeight + 0.55, -0.1)),
        note('window', 'Окна стоят, рамы закрыты плёнкой', p(7.5, 1.5, 0)),
        note('scaffold', 'Леса дают доступ и тень', p(11.5, 1.5, -1)),
        note('plinth', 'Цоколь уже утеплён', p(3.8, -0.15, -0.06)),
      ],
    },
    {
      id: 'adhesive',
      title: 'Как клеят плиту: вид с тыльной стороны',
      items: [
        {
          id: 'boards',
          part: samples.board,
          geometry: [board(3.2), board(7.6)],
          look: { color: '#fbf7e8', pattern: 'plain' },
        },
        {
          id: 'rim',
          part: samples.rim,
          geometry: [
            box(3.2, BASE, -4.72, 5.7, BASE + 0.18, -4.6),
            box(3.2, BASE + 1.32, -4.72, 5.7, BASE + 1.5, -4.6),
            box(3.2, BASE + 0.18, -4.72, 3.38, BASE + 1.32, -4.6),
            box(5.52, BASE + 0.18, -4.72, 5.7, BASE + 1.32, -4.6),
            ...[3.9, 4.45, 5].map((x) => dab(x, BASE + 0.75)),
          ],
          look: GLUE,
        },
        {
          id: 'dots',
          part: samples.dots,
          geometry: [7.95, 9.75].flatMap((x) => [BASE + 0.35, BASE + 1.15].map((y) => dab(x, y))),
          look: GLUE,
        },
        arrow('draught', p(8.85, BASE - 0.02, -4.75), p(8.85, BASE + 2.2, -4.75), FAULT, undefined, 0.09),
        note('good', 'Рамка и точки: край держится', p(4.45, 1.15, -4.6)),
        note('bad', 'Только точки: воздух ходит за плитой', p(8.85, 1.6, -4.7)),
      ],
    },
    {
      id: 'temperature',
      title: 'Температура внутри стены',
      items: [
        curve('bare', bare.points, FAULT),
        curve('current', current.points, OK),
        note('bare-text', `Без утеплителя: внутри на стене ${Math.round(bare.surface)} °C`, bare.points[1]!),
        note(
          'current-text',
          `С утеплителем: ${Math.round(current.surface)} °C`,
          p(CUT_X, current.points[1]!.y + 0.02, 0.4),
        ),
        note('out', `Снаружи ${Math.round(outside)} °C`, p(CUT_X, 0.9, face - 0.35)),
        note('in', `В комнате ${INSIDE} °C`, p(CUT_X, 2.2, 0.65)),
      ],
    },
    {
      id: 'mesh-corners',
      title: 'Косынки у углов окна',
      items: [
        patch('a', x0, y1, -1, 1, 'Диагональная полоса сетки'),
        patch('b', x1, y1, 1, 1),
        patch('c', x0, y0, -1, -1),
        patch('d', x1, y0, 1, -1),
        {
          id: 'overlap',
          geometry: [
            line(0.01, p(x1 + 0.62, y0 - 0.7, z), p(x1 + 0.62, y1 + 0.7, z)),
            line(0.01, p(x1 + 0.72, y0 - 0.7, z), p(x1 + 0.72, y1 + 0.7, z)),
          ],
          look: AIR,
          label: 'Нахлёст полотен 100 мм',
          labelAt: p(x1 + 0.67, (y0 + y1) / 2, z),
        },
      ],
    },
    {
      id: 'finish-sun',
      title: 'Тёмный и светлый тон',
      items: [
        {
          id: 'dark',
          part: samples.dark,
          geometry: [box(face - 0.015, 0.3, 4.1, face - 0.005, 2.6, 5.4)],
          look: { color: '#3f3f46', pattern: 'plain' },
          label: 'Тёмный: греется сильно',
          labelAt: p(face, 2.3, 4.75),
        },
        {
          id: 'light',
          part: samples.light,
          geometry: [box(face - 0.015, 0.3, 5.42, face - 0.005, 2.6, 6.7)],
          look: { color: '#fbf6ea', pattern: 'plain' },
          label: 'Светлый: отражает',
          labelAt: p(face, 1.2, 6.05),
        },
        arrow('sun-1', p(-2.6, 2.9, 4.4), p(face - 0.05, 1.6, 4.7), HEAT, 'Вечернее солнце', 0.09),
        arrow('sun-2', p(-2.6, 2.9, 5.8), p(face - 0.05, 1.7, 6.05), HEAT, undefined, 0.09),
        arrow('back', p(face - 0.05, 1.7, 6.15), p(-1.9, 2.7, 7), HEAT, undefined, 0.06),
      ],
    },
    {
      id: 'plinth',
      title: 'Низ фасада',
      items: [
        arrow('splash', p(CUT_X, -0.28, -0.75), p(CUT_X, 0.05, face - 0.02), WATER, 'Брызги от земли', 0.025),
        arrow(
          'run',
          p(CUT_X, 0.9, face - 0.03),
          p(CUT_X, 0.05, face - 0.03),
          WATER,
          'Дождь стекает по фасаду',
          0.02,
        ),
        note('xps', 'Цоколь: влагостойкий утеплитель', p(CUT_X, -0.14, -0.03)),
        note('wall', 'Выше: фасадный утеплитель', p(CUT_X, 0.4, face / 2)),
        note('dpc', 'Отсечная полоса под кладкой', p(CUT_X, 0, 0.2)),
      ],
    },
    {
      id: 'fire',
      title: 'Огонь у фасада',
      items: [
        {
          id: 'bin',
          geometry: [box(-1, -0.3, 5.3, -0.35, 0.75, 6)],
          look: { color: '#365314', pattern: 'plain' },
          label: 'Мусорный бак у стены',
          labelAt: p(-0.7, 0.75, 5.65),
        },
        ...[5.4, 5.65, 5.9].map((v, i) =>
          arrow(
            `flame-${i}`,
            p(-0.4 - 0.05 * i, 0.8, v),
            p(face - 0.12, 3.2 + 0.2 * i, v),
            FAULT,
            i === 1 ? 'Пламя идёт вверх по фасаду' : undefined,
            0.09,
          ),
        ),
        {
          id: 'far',
          geometry: [box(-5.4, -0.3, 5.3, -4.75, 0.75, 6)],
          look: OK,
          label: 'Бак в стороне от дома',
          labelAt: p(-5.1, 0.75, 5.65),
        },
      ],
    },
  ]
}
