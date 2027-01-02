import { PLOT } from '@/construction'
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
const FAULT: MaterialLook = { color: '#b91c1c', pattern: 'plain' }
const OK: MaterialLook = { color: '#4d7c0f', pattern: 'plain' }
const LIGHT: MaterialLook = { color: '#fbbf24', pattern: 'plain', opacity: 0.35 }
const GLARE: MaterialLook = { color: '#ef4444', pattern: 'plain', opacity: 0.22 }
const PAVER: MaterialLook = { color: '#b9b2a6', pattern: 'tile', scale: 0.4 }
const SAND: MaterialLook = { color: '#e3c98f', pattern: 'soil' }
const STONES: MaterialLook = { color: '#9ca3af', pattern: 'gravel' }
const SOIL: MaterialLook = { color: '#8b6b4a', pattern: 'soil' }
const BASE = -0.5
/** Cut of the terrace view, m. */
const CUT_X = 4.6

const disc = (x: number, z: number, radius: number, y = -0.27): Primitive => ({
  type: 'cylinder',
  from: p(x, y, z),
  to: p(x, y + 0.03, z),
  radius,
})

/** Cube of paving with visible layers, enlarged. */
function layers(
  id: string,
  x: number,
  title: string,
  list: [label: string, thickness: number, look: MaterialLook, part: DemoPart][],
): OverlayItem[] {
  let y = BASE
  const items = list.map(([label, thickness, look, part], i): OverlayItem => {
    const x1 = x + 3.4 - i * 0.65
    const item = {
      id: `${id}-${i}`,
      label,
      labelAt: p(x1 - 0.3, y + thickness, -8.9),
      geometry: [box(x, y, -9, x1, y + thickness, -7.2)],
      look,
      part,
    }
    y += thickness + 0.015
    return item
  })
  return [...items, note(`${id}-title`, title, p(x + 0.7, y + 0.7, -8))]
}

export const overlays: StageOverlays = ({ model, environment }) => {
  const { length, width } = model.params
  const terrace = boundsOf(model, 'landscape.terrace')
  const [z0, z1] = [terrace.z[1] - 3.5, terrace.z[1]]
  const away = (id: string, x: number, z: number, dx: number, dz: number, label?: string): OverlayItem => ({
    ...arrow(id, p(x, 0.25, z), p(x + dx, -0.05, z + dz), WATER, undefined, 0.12),
    ...(label ? { label, labelAt: p(x + dx, 0.05, z + dz) } : {}),
  })
  const pathX = 3.4
  const lampX = model.elements
    .find((element) => element.id === 'landscape.lights')
    ?.geometry.find((g) => g.type === 'cylinder')
  const [lx, lz] = lampX?.type === 'cylinder' ? [lampX.from.x, lampX.from.z] : [pathX - 1, width + 3]
  const water = boundsOf(model, 'pool.water')
  const pool = model.params.pool
    ? { x: water.x, z: water.z }
    : { x: [2, 9] as [number, number], z: [-8.4, -4.9] as [number, number] }
  // The barrier crosses the terrace: the steps and the terrace edge stay inside, away from climbers.
  const [bx0, bx1, bz0, bz1] = [pool.x[0] - 0.8, pool.x[1] + 0.6, pool.z[0] - 0.8, -1.9]
  const TERRACE_EDGE = -3.6
  const [LAWN_Y, TERRACE_Y] = [-0.3, 0.1]
  const TOP = TERRACE_Y + 1.3 // measured from the higher approach side
  const [gate0, gate1] = [bx0 + 5.4, bx0 + 6.4]
  /** Straight run of pickets 2 cm wide, clear gaps under 10 cm, rails only at the bottom and the top. */
  const fence = (a: Vec3, b: Vec3): Primitive[] => {
    const count = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.11)
    const low = a.y + 0.06
    return [
      line(0.02, p(a.x, low, a.z), p(b.x, low, b.z)),
      line(0.025, p(a.x, TOP, a.z), p(b.x, TOP, b.z)),
      ...Array.from({ length: count + 1 }, (_, i): Primitive => {
        const [x, z] = [a.x + ((b.x - a.x) * i) / count, a.z + ((b.z - a.z) * i) / count]
        return box(x - 0.01, low, z - 0.01, x + 0.01, TOP, z + 0.01)
      }),
    ]
  }

  return [
    {
      id: 'runoff',
      title: 'Вода уходит от стен',
      items: [
        away('s1', 2, -3.7, 0, -2.4),
        away('s2', 7.5, -3.7, 0, -2.4, 'Уклон от дома'),
        away('s3', 13, -3.7, 0, -2.4),
        away('n1', 0.6, width + 0.9, 0, 2.4),
        away('n2', 7.5, width + 0.9, 0, 2.4),
        away('n3', 13, width + 0.9, 0, 2.4, 'И с северной стороны тоже'),
        away('w1', -0.9, 2, -2.4, 0),
        away('w2', -0.9, 7, -2.4, 0),
        away('e1', length + 0.9, 2.5, 2.4, 0),
        away('e2', length + 0.9, 7, 2.4, 0),
        note('apron', 'Отмостка ловит воду с фасада', p(length + 0.5, 0, 5)),
        note(
          'rain',
          `В самый дождливый месяц около ${Math.round(Math.max(...environment.climate.monthlyPrecipitation))} мм`,
          p(length / 2, 4, width / 2),
        ),
      ],
    },
    {
      id: 'terrace-fall',
      title: 'Терраса в разрезе',
      items: [
        {
          id: 'level',
          geometry: [line(0.014, p(CUT_X - 0.01, 0.42, z1), p(CUT_X - 0.01, 0.42, z0))],
          look: { color: '#475569', pattern: 'plain' },
          label: 'Горизонталь',
          labelAt: p(CUT_X, 0.42, z0 + 0.9),
        },
        {
          id: 'fall',
          geometry: [line(0.024, p(CUT_X - 0.01, 0.42, z1), p(CUT_X - 0.01, 0.22, z0))],
          look: WATER,
          label: 'Уклон, преувеличен',
          labelAt: p(CUT_X, 0.22, z0),
        },
        arrow(
          'water',
          p(CUT_X + 0.02, 0.17, z1 - 0.5),
          p(CUT_X + 0.02, 0.15, z0 + 0.3),
          WATER,
          undefined,
          0.045,
        ),
        note('step', 'Ступенька вниз у двери', p(CUT_X, 0.1, z1 - 0.03)),
        note('cover', 'Плиты', p(CUT_X, 0.07, z1 - 1.3)),
        note('bed', 'Уплотнённый щебень', p(CUT_X, -0.25, z1 - 2)),
      ],
    },
    {
      id: 'terrace-joints',
      title: 'Швы делят террасу на карты',
      items: [
        {
          id: 'lines',
          geometry: [
            ...[1, 2, 3, 4].map((i) =>
              line(0.03, p((length * i) / 5, 0.12, z0), p((length * i) / 5, 0.12, z1)),
            ),
          ],
          look: FAULT,
          label: 'Деформационные швы',
          labelAt: p((length * 3) / 5, 0.12, z0 + 0.6),
        },
        {
          id: 'wall',
          geometry: [line(0.03, p(0, 0.12, z1), p(length, 0.12, z1))],
          look: OK,
          label: 'Шов у стены дома',
          labelAt: p(length * 0.7, 0.12, z1),
        },
        arrow(
          'grow-1',
          p(length * 0.52, 0.2, -1.8),
          p(length * 0.58, 0.2, -1.8),
          { color: '#d97706', pattern: 'plain' },
          'На солнце плиты удлиняются',
          0.07,
        ),
        arrow(
          'grow-2',
          p(length * 0.48, 0.2, -1.8),
          p(length * 0.42, 0.2, -1.8),
          { color: '#d97706', pattern: 'plain' },
          undefined,
          0.07,
        ),
      ],
    },
    {
      id: 'paving-layers',
      title: 'Дорожка и парковка: слои увеличены',
      items: [
        ...layers('path', 1.2, 'Под ноги', [
          ['Грунт', 0.35, SOIL, samples.soil],
          ['Геотекстиль', 0.03, { color: '#f8fafc', pattern: 'plain' }, samples.geotextile],
          ['Щебень', 0.35, STONES, samples.stones],
          ['Песок', 0.1, SAND, samples.sand],
          ['Плитка', 0.14, PAVER, samples.paver],
        ]),
        ...layers('car', 7.4, 'Под колёса: основание толще', [
          ['Грунт', 0.35, SOIL, samples.soil],
          ['Геотекстиль', 0.03, { color: '#f8fafc', pattern: 'plain' }, samples.geotextile],
          ['Щебень слоями', 0.8, STONES, samples.thickStones],
          ['Песок', 0.1, SAND, samples.sand],
          ['Толстая плитка', 0.2, PAVER, samples.thickPaver],
        ]),
        arrow('wheel', p(7.9, 2.9, -8.1), p(7.9, 1.05, -8.1), FAULT, undefined, 0.14),
        arrow('foot', p(1.7, 1.9, -8.1), p(1.7, 0.5, -8.1), OK, undefined, 0.06),
      ],
    },
    {
      id: 'infiltration',
      title: 'Куда девается дождь',
      items: [
        { id: 'solid', part: samples.soilDry, geometry: [box(0.8, BASE, -9, 5, 0.1, -6.8)], look: SOIL },
        {
          id: 'solid-top',
          part: samples.concrete,
          geometry: [box(0.8, 0.1, -9, 5, 0.28, -6.8)],
          look: { color: '#7b8187', pattern: 'concrete' },
          label: 'Сплошной бетон',
          labelAt: p(2.9, 0.3, -7.3),
        },
        { id: 'open', part: samples.soilWet, geometry: [box(7.6, BASE, -9, 11.8, -0.15, -6.8)], look: SOIL },
        { id: 'open-bed', part: samples.bed, geometry: [box(7.6, -0.15, -9, 11.8, 0.1, -6.8)], look: STONES },
        {
          id: 'open-top',
          part: samples.openPaver,
          geometry: Array.from({ length: 28 }, (_, i) =>
            box(
              7.6 + (i % 7) * 0.6,
              0.1,
              -9 + Math.floor(i / 7) * 0.55,
              8.15 + (i % 7) * 0.6,
              0.28,
              -8.5 + Math.floor(i / 7) * 0.55,
            ),
          ),
          look: PAVER,
          label: 'Плитка с открытыми швами',
          labelAt: p(9.7, 0.3, -7.3),
        },
        ...[1.6, 2.9, 4.2].map((x) =>
          arrow(`rain-a-${x}`, p(x, 1.7, -8), p(x, 0.32, -8), WATER, undefined, 0.06),
        ),
        ...[8.4, 9.7, 11].map((x) =>
          arrow(`rain-b-${x}`, p(x, 1.7, -8), p(x, 0.32, -8), WATER, undefined, 0.06),
        ),
        arrow('flood', p(3.6, 0.4, -9.05), p(6.3, 0.05, -9.05), FAULT, undefined, 0.15),
        note('flood-text', 'Почти всё стекает к соседям', p(6.2, 0.1, -9.05)),
        ...[8.4, 9.7, 11].map((x, i) =>
          arrow(
            `sink-${x}`,
            p(x, 0.12, -9.06),
            p(x, -0.45, -9.06),
            WATER,
            i === 1 ? 'Вода уходит в грунт' : undefined,
            0.07,
          ),
        ),
      ],
    },
    {
      id: 'fence-notes',
      title: 'Что решает ограда',
      items: [
        note('border', 'Точно по границе участка', p(PLOT.x0 + 5, 0.4, PLOT.z1)),
        note('wind', 'Щели пропускают ветер', p(17.5, 1.2, PLOT.z1)),
        {
          id: 'view',
          geometry: [
            line(0.03, p(10.3, 1, PLOT.z1 - 2.5), p(6.6, 1, PLOT.z1 + 2.6)),
            line(0.03, p(10.3, 1, PLOT.z1 - 2.5), p(14, 1, PLOT.z1 + 2.6)),
          ],
          look: OK,
          label: 'Водителю нужен обзор',
          labelAt: p(10.3, 1.1, PLOT.z1 - 2.5),
        },
        note('gate', 'Ворота шире машины', p(11.5, 1.6, PLOT.z1)),
      ],
    },
    {
      id: 'light-cones',
      title: 'Свет вниз и свет в небо',
      items: [
        ...[0, 1, 2, 3].map((i): OverlayItem => ({
          id: `good-${i}`,
          look: LIGHT,
          geometry: [
            {
              type: 'cylinder',
              from: p(lx, -0.27, lz + i * ((PLOT.z1 - 0.7 - lz) / 3)),
              to: p(lx, 0.36, lz + i * ((PLOT.z1 - 0.7 - lz) / 3)),
              radius: 1.15,
              radiusTo: 0.06,
            },
          ],
          ...(i === 1
            ? {
                label: 'Низкий столбик светит на дорожку',
                labelAt: p(lx, 0.4, lz + (PLOT.z1 - 0.7 - lz) / 3),
              }
            : {}),
        })),
        {
          id: 'pole',
          geometry: [{ type: 'cylinder', from: p(5.9, -0.3, 14), to: p(5.9, 2.2, 14), radius: 0.05 }],
          look: { color: '#334155', pattern: 'plain' },
        },
        {
          id: 'ball',
          geometry: [{ type: 'sphere', center: p(5.9, 2.35, 14), radius: 0.2 }],
          look: { color: '#fde68a', pattern: 'plain' },
        },
        {
          id: 'glare',
          geometry: [{ type: 'sphere', center: p(5.9, 2.35, 14), radius: 1.7 }],
          look: GLARE,
          label: 'Шар светит в небо и в окна',
          labelAt: p(5.9, 4, 14),
        },
      ],
    },
    {
      id: 'planting-zones',
      title: 'Корни и зоны полива',
      items: [
        {
          id: 'tree',
          geometry: [disc(-5.2, -7.5, 3), disc(16.9, -7.2, 3)],
          look: { color: '#92400e', pattern: 'plain', opacity: 0.4 },
          label: 'Корни шире кроны',
          labelAt: p(16.9, 0, -7.2),
        },
        {
          id: 'dry',
          geometry: [box(length - 5, -0.27, -4.8, length + 0.3, -0.22, -3.75)],
          look: { color: '#7c3aed', pattern: 'plain', opacity: 0.45 },
          label: 'Сухая зона: капля',
          labelAt: p(length - 2.4, 0.2, -4.4),
        },
        {
          id: 'wet',
          geometry: [box(-3.4, -0.27, -9.6, 7, -0.24, -5.2)],
          look: { color: '#0ea5e9', pattern: 'plain', opacity: 0.35 },
          label: 'Газон: самая жадная зона',
          labelAt: p(1.8, 0, -7.4),
        },
        {
          id: 'keep',
          dimension: { from: p(length, 0, -7.2), to: p(length, 0, 0), text: 'отступ решает специалист' },
        },
      ],
    },
    {
      id: 'pool-barrier',
      title: 'Барьер вокруг воды',
      items: [
        {
          id: 'fence',
          geometry: [
            ...fence(p(bx0, LAWN_Y, bz0), p(bx1, LAWN_Y, bz0)),
            ...[bx0, bx1].flatMap((x) => [
              ...fence(p(x, LAWN_Y, bz0), p(x, LAWN_Y, TERRACE_EDGE)),
              ...fence(p(x, TERRACE_Y, TERRACE_EDGE), p(x, TERRACE_Y, bz1)),
            ]),
            ...fence(p(bx0, TERRACE_Y, bz1), p(gate0, TERRACE_Y, bz1)),
            ...fence(p(gate1, TERRACE_Y, bz1), p(bx1, TERRACE_Y, bz1)),
          ],
          look: OK,
          label: 'Просветы меньше 10 см: посередине нет перекладин',
          labelAt: p(bx1, 0.9, bz0 + 1.2),
        },
        {
          id: 'gate',
          geometry: fence(p(gate0 + 0.04, TERRACE_Y, bz1), p(gate1 - 0.04, TERRACE_Y, bz1)),
          look: { color: '#f59e0b', pattern: 'plain' },
          label: 'Калитка закрывается сама',
          labelAt: p((gate0 + gate1) / 2, TOP, bz1),
        },
        {
          id: 'height',
          dimension: {
            from: p(bx0, TERRACE_Y, bz1 + 0.05),
            to: p(bx0, TOP, bz1 + 0.05),
            text: '1,3 м снаружи',
          },
        },
        note('steps', 'Ступени внутри барьера', p(4.2, 0, -3.9)),
        note(
          'water',
          'Вода: только после барьера',
          p((pool.x[0] + pool.x[1]) / 2, -0.4, (pool.z[0] + pool.z[1]) / 2),
        ),
      ],
    },
    {
      id: 'pool-forces',
      title: 'Силы на чашу бассейна',
      items: [
        ...[-0.9, 0, 0.9].map((shift, i) =>
          arrow(
            `up-${i}`,
            p((pool.x[0] + pool.x[1]) / 2 + 0.02, -3.1, (pool.z[0] + pool.z[1]) / 2 + shift),
            p((pool.x[0] + pool.x[1]) / 2 + 0.02, -2.15, (pool.z[0] + pool.z[1]) / 2 + shift),
            WATER,
            i === 0 ? 'Грунтовая вода толкает вверх' : undefined,
            0.08,
          ),
        ),
        arrow(
          'side',
          p((pool.x[0] + pool.x[1]) / 2 + 0.02, -1.2, pool.z[1] + 1.5),
          p((pool.x[0] + pool.x[1]) / 2 + 0.02, -1.2, pool.z[1] + 0.3),
          FAULT,
          'Грунт давит сбоку',
          0.08,
        ),
      ],
    },
  ]
}
