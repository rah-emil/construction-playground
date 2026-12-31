import type { Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import type { MaterialLook } from '@/domain/catalog'
import type { Primitive, Vec3 } from '@/domain/geometry'

const look = (color: string, opacity?: number): MaterialLook => ({ color, pattern: 'plain', opacity })
const LOAD = look('#c2410c')
const LIVE = look('#15803d')
const WIND = look('#2f7fb8')
const QUAKE = look('#7e22ce')
// Same code as in stage 02: blue is compressed, red is stretched.
const PRESS = look('#1d4ed8')
const PULL = look('#b91c1c')
const WEAK = look('#b91c1c')
const BODY = look('#b9bcc0')
const DARK = look('#6b7280')

const p = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const tube = (radius: number, ...points: Vec3[]): Primitive => ({ type: 'tube', radius, points })
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Primitive => ({
  type: 'box',
  center: p((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: p(x1 - x0, y1 - y0, z1 - z0),
})
const support = (x: number, y: number, z = 0.5): Primitive => ({
  type: 'cylinder',
  from: p(x, y - 0.8, z),
  to: p(x, y, z),
  radius: 0.5,
  radiusTo: 0.06,
})

/** Beam from x0 to x1 that sags by `sag` in the middle; the shape of a uniformly loaded beam. */
function bent(x0: number, x1: number, y: number, height: number, sag: number, z0 = 0, z1 = 1): Primitive {
  const nx = 32
  const line = Array.from({ length: nx + 1 }, (_, i) => {
    const t = i / nx
    return y - sag * 3.2 * (t - 2 * t ** 3 + t ** 4)
  })
  const top = line.map((v) => v + height)
  return { type: 'gridSolid', x0, x1, z0, z1, nx, nz: 1, top: [...top, ...top], bottom: [...line, ...line] }
}

export const overlays: StageOverlays = ({ model, environment }) => {
  const { length, width } = model.params
  const axisX = (i: number) => 0.15 + (i * (length - 0.3)) / 3
  const axisZ = (i: number) => 0.15 + (i * (width - 0.3)) / 2
  const top = 3.3
  const snow = environment.climate.snow !== 'none'

  const types: Overlay = {
    id: 'load-types',
    title: 'Кто давит на дом',
    items: [
      ...[4.5, 12.5].map((x, i): OverlayItem => ({
        id: `dead-${i}`,
        label: i === 0 ? 'Собственный вес' : undefined,
        labelAt: p(x, 6.6, 7.2),
        arrow: { from: p(x, 6.6, 7.2), to: p(x, 3.9, 7.2), width: 0.34 },
        look: LOAD,
      })),
      {
        id: 'live',
        label: 'Люди и вещи',
        labelAt: p(7.5, 6.2, 2.4),
        arrow: { from: p(7.5, 6.2, 2.4), to: p(7.5, 3.9, 2.4), width: 0.24 },
        look: LIVE,
      },
      ...[1.5, 4.8, 8].map((z, i): OverlayItem => ({
        id: `wind-${i}`,
        label: i === 0 ? 'Ветер давит' : undefined,
        labelAt: p(-4, 2, z),
        arrow: { from: p(-4.2, 2, z), to: p(-0.4, 2, z), flow: true, width: 0.26 },
        look: WIND,
      })),
      {
        id: 'suction',
        label: 'и отрывает кромку крыши',
        labelAt: p(0.8, 6.8, 1),
        arrow: { from: p(0.8, 4, 1), to: p(0.8, 6.8, 1), flow: true, width: 0.26 },
        look: WIND,
      },
      {
        id: 'quake',
        label: 'Землетрясение качает снизу',
        labelAt: p(11, -0.2, -2.6),
        arrow: { from: p(6.5, -0.2, -2.4), to: p(13.5, -0.2, -2.4), width: 0.34 },
        look: QUAKE,
      },
      ...(snow
        ? [
            {
              id: 'snow',
              label: 'Снег',
              labelAt: p(10, 4.2, 5),
              geometry: [box(0.4, 3.75, 0.4, length - 0.4, 4.15, width - 0.4)],
              look: look('#ffffff', 0.85),
            } satisfies OverlayItem,
          ]
        : []),
    ],
  }

  const zMid = axisZ(1)
  const path: Overlay = {
    id: 'load-path',
    title: 'Дорога силы',
    items: [
      ...[3.6, 7.5, 11.4].map((x, i): OverlayItem => ({
        id: `slab-${i}`,
        label: i === 1 ? '1. Плита' : undefined,
        labelAt: p(x, top + 1.9, 2.4),
        arrow: { from: p(x, top + 1.9, 2.4), to: p(x, top + 0.05, 2.4), width: 0.24 },
        look: LOAD,
      })),
      {
        id: 'beam',
        label: '2. Балка',
        labelAt: p(axisX(2) - 1.6, 2.6, -0.3),
        arrow: { from: p(axisX(1) + 2.3, 3.05, -0.35), to: p(axisX(2) - 0.2, 3.05, -0.35), width: 0.22 },
        look: LOAD,
      },
      ...[0, 1, 2, 3].map((i): OverlayItem => ({
        id: `column-${i}`,
        label: i === 1 ? '3. Колонна' : undefined,
        labelAt: p(axisX(i), 1.5, -0.4),
        arrow: { from: p(axisX(i), 2.7, -0.4), to: p(axisX(i), 0.25, -0.4), width: 0.24 },
        look: LOAD,
      })),
      ...[0.8, 4, 7.5, 11, 14.2].map((x, i): OverlayItem => ({
        id: `ground-${i}`,
        label: i === 3 ? '4. Фундамент раздаёт грунту' : undefined,
        labelAt: p(x, -2.3, 0),
        arrow: { from: p(x, -0.9, 0), to: p(x, -2.4, 0), width: 0.2 },
        look: LOAD,
      })),
    ],
  }

  const bay = { x: (length - 0.3) / 3, z: (width - 0.3) / 2 }
  const area = bay.x * bay.z
  const tributary: Overlay = {
    id: 'tributary',
    title: 'Какую часть крыши несёт колонна',
    items: [
      {
        id: 'inner',
        label: `Средняя: ${area.toFixed(1).replace('.', ',')} м²`,
        labelAt: p(axisX(1), top + 0.1, zMid),
        geometry: [
          box(
            axisX(1) - bay.x / 2,
            top + 0.02,
            zMid - bay.z / 2,
            axisX(1) + bay.x / 2,
            top + 0.1,
            zMid + bay.z / 2,
          ),
        ],
        look: look('#f97316', 0.85),
      },
      {
        id: 'edge',
        label: 'Крайняя: половина',
        labelAt: p(axisX(2), top + 0.1, 1.2),
        geometry: [
          box(axisX(2) - bay.x / 2, top + 0.02, 0, axisX(2) + bay.x / 2, top + 0.1, axisZ(0) + bay.z / 2),
        ],
        look: look('#38bdf8', 0.85),
      },
      {
        id: 'corner',
        label: 'Угловая: четверть',
        labelAt: p(axisX(3) - 1.1, top + 0.1, width - 1.2),
        geometry: [box(axisX(3) - bay.x / 2, top + 0.02, axisZ(2) - bay.z / 2, length, top + 0.1, width)],
        look: look('#a3e635', 0.9),
      },
      ...[0, 1, 2, 3].flatMap((i) =>
        [0, 1, 2].map((j): OverlayItem => ({
          id: `mark-${i}-${j}`,
          geometry: [
            {
              type: 'cylinder',
              from: p(axisX(i), top + 0.1, axisZ(j)),
              to: p(axisX(i), top + 0.3, axisZ(j)),
              radius: 0.2,
            },
          ],
          look: DARK,
        })),
      ),
    ],
  }

  const bending: Overlay = {
    id: 'bending',
    title: 'Балка под нагрузкой (прогиб увеличен)',
    items: [
      { id: 'beam', geometry: [bent(0, 10, 0, 1.3, 1)], look: BODY },
      { id: 'supports', geometry: [support(0.2, -0.02), support(9.8, -0.02)], look: DARK },
      ...[1, 3, 5, 7, 9].map((x, i): OverlayItem => ({
        id: `w-${i}`,
        label: i === 1 ? 'Нагрузка' : undefined,
        labelAt: p(x, 3.6, 0.5),
        arrow: { from: p(x, 3.6, 0.5), to: p(x, 1.5, 0.5), width: 0.18 },
        look: LOAD,
      })),
      {
        id: 'press-l',
        label: 'Верх сжимается',
        labelAt: p(5, 0.12, -0.1),
        arrow: { from: p(2.6, 0.45, -0.15), to: p(4.7, 0.1, -0.15), width: 0.2 },
        look: PRESS,
      },
      {
        id: 'press-r',
        arrow: { from: p(7.4, 0.45, -0.15), to: p(5.3, 0.1, -0.15), width: 0.2 },
        look: PRESS,
      },
      {
        id: 'pull-l',
        label: 'Низ растягивается',
        labelAt: p(5, -0.95, -0.1),
        arrow: { from: p(4.7, -0.8, -0.15), to: p(2.5, -0.45, -0.15), width: 0.2 },
        look: PULL,
      },
      {
        id: 'pull-r',
        arrow: { from: p(5.3, -0.8, -0.15), to: p(7.5, -0.45, -0.15), width: 0.2 },
        look: PULL,
      },
    ],
  }

  const M = (t: number) => 4 * t * (1 - t)
  const curve = Array.from({ length: 25 }, (_, i) => i / 24)
  // Continuous beam over four columns: hogging above the inner supports, sagging in the spans.
  const spans3 = Array.from({ length: 61 }, (_, i) => i / 20)
  const hog = (s: number) => {
    const k = Math.min(2, Math.floor(s))
    const t = s - k
    const left = k === 0 ? 0 : -0.8
    const right = k === 2 ? 0 : -0.8
    return M(t) * 1 + left * (1 - t) + right * t
  }
  const moment: Overlay = {
    id: 'moment',
    title: 'Где балку гнёт сильнее всего',
    items: [
      { id: 'beam', geometry: [box(0, 4.6, 0, 12, 5, 0.6)], look: BODY },
      { id: 'beam-supports', geometry: [support(0.2, 4.58, 0.3), support(11.8, 4.58, 0.3)], look: DARK },
      {
        id: 'one',
        label: 'Максимум посередине',
        labelAt: p(6, 1.4, 0),
        geometry: [
          tube(0.09, ...curve.map((t) => p(12 * t, 3.4 - 2 * M(t), 0.3))),
          tube(0.04, p(0, 3.4, 0.3), p(12, 3.4, 0.3)),
          ...curve
            .slice(1, -1)
            .filter((_, i) => i % 2 === 0)
            .map((t) => tube(0.03, p(12 * t, 3.4, 0.3), p(12 * t, 3.4 - 2 * M(t), 0.3))),
        ],
        look: PULL,
      },
      {
        id: 'beam-3',
        label: 'Одна балка на четырёх колоннах',
        labelAt: p(9.4, -0.4, 0),
        geometry: [box(0, -0.8, 0, 12, -0.4, 0.6)],
        look: BODY,
      },
      {
        id: 'columns',
        geometry: [0.2, 4, 8, 11.8].map((x) => box(x - 0.2, -1.6, 0.1, x + 0.2, -0.8, 0.5)),
        look: DARK,
      },
      {
        id: 'three',
        label: 'Над колонной растянут верх',
        labelAt: p(4, -2.3, 0),
        geometry: [
          tube(0.09, ...spans3.map((s) => p(4 * s, -3.6 - 1.4 * hog(s), 0.3))),
          tube(0.04, p(0, -3.6, 0.3), p(12, -3.6, 0.3)),
        ],
        look: PULL,
      },
      { id: 'mid', label: 'В пролёте растянут низ', labelAt: p(10, -4.4, 0) },
    ],
  }

  const spans: Overlay = {
    id: 'spans',
    title: 'Одинаковая балка, разный пролёт',
    items: [3, 5, 7].flatMap((span, i): OverlayItem[] => {
      const y = 5.4 - i * 2.9
      const sag = 0.9 * (span / 7) ** 4
      return [
        {
          id: `beam-${span}`,
          label: ['3 м: прогиб 1', '5 м: прогиб почти 8', '7 м: прогиб почти 30'][i],
          labelAt: p(span / 2, y - sag + 0.35, 0),
          geometry: [bent(0, span, y, 0.35, sag, 0, 0.6)],
          look: i === 0 ? look('#7aa35a') : i === 1 ? look('#e0a100') : WEAK,
        },
        {
          id: `support-${span}`,
          geometry: [support(0.15, y, 0.3), support(span - 0.15, y, 0.3)],
          look: DARK,
        },
      ]
    }),
  }

  const shape: Overlay = {
    id: 'section-shape',
    title: 'Та же доска, другое положение',
    items: [
      {
        id: 'flat',
        label: 'Плашмя: гнётся в 16 раз сильнее',
        labelAt: p(4, 3.4, 0),
        geometry: [bent(0, 8, 4, 0.25, 1.28, 0, 1)],
        look: WEAK,
      },
      { id: 'flat-s', geometry: [support(0.2, 4), support(7.8, 4)], look: DARK },
      {
        id: 'edge',
        label: 'На ребре: почти прямая',
        labelAt: p(4, 1, 0),
        geometry: [bent(0, 8, 0, 1, 0.08, 0.375, 0.625)],
        look: look('#7aa35a'),
      },
      { id: 'edge-s', geometry: [support(0.2, 0), support(7.8, 0)], look: DARK },
    ],
  }

  const frame = (x: number, lean: number): Primitive[] => [
    tube(0.18, p(x, 0, 0), p(x + lean, 3, 0)),
    tube(0.18, p(x + 4, 0, 0), p(x + 4 + lean, 3, 0)),
    tube(0.18, p(x + lean, 3, 0), p(x + 4 + lean, 3, 0)),
  ]
  const sway: Overlay = {
    id: 'sway',
    title: 'Чем удержать дом от складывания',
    items: [
      { id: 'floor', geometry: [box(-1, -0.25, -0.6, 19.5, 0, 0.6)], look: look('#d6d3c9') },
      {
        id: 'hinge',
        label: 'Шарниры: складывается',
        labelAt: p(3.4, 3.2, 0),
        geometry: frame(0, 1.3),
        look: WEAK,
      },
      {
        id: 'diagonal',
        label: 'Диагональ держит',
        labelAt: p(9, 3.2, 0),
        geometry: [...frame(7, 0.05), tube(0.12, p(7, 0.1, 0), p(11, 2.9, 0))],
        look: look('#7aa35a'),
      },
      {
        id: 'rigid',
        label: 'Жёсткие узлы держат',
        labelAt: p(16, 3.2, 0),
        geometry: [
          ...frame(14, 0.15),
          box(14, 2.45, -0.18, 14.7, 3, 0.18),
          box(17.4, 2.45, -0.18, 18.1, 3, 0.18),
        ],
        look: look('#6f93c4'),
      },
      ...[-1.6, 5.2, 12.2].map((x, i): OverlayItem => ({
        id: `push-${i}`,
        arrow: { from: p(x, 3, 0), to: p(x + 1.5, 3, 0), width: 0.22 },
        look: WIND,
      })),
    ],
  }

  return [types, path, tributary, bending, moment, spans, shape, sway]
}
