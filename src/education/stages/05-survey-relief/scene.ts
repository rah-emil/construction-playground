import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, OverlayItem, SceneContext, StageOverlays } from '@/domain/education'
import type { BoxPrimitive, GridSolidPrimitive, Primitive, Vec3 } from '@/domain/geometry'
import { PLOT } from '@/construction'
import { formatFixed, formatNumber, roundTo } from '@/utils/units'
import { contour, contourStep, cutAndFill, heightOf, plotRelief, type Relief } from './relief'

const look = (color: string, opacity = 1, pattern: MaterialLook['pattern'] = 'plain'): MaterialLook => ({
  color,
  pattern,
  opacity,
})
const LINE = look('#7c3f12')
const RAY = look('#c0262d')
const STEEL = look('#4b6478', 1, 'metal')
const STAFF = look('#f4f1e6')
const INK = look('#1f2933')
const HOUSE = look('#1f4e79', 0.45)
const CUT = look('#c0262d', 0.8)
const FILL = look('#4d7c0f', 0.85)
const SOIL = look('#b08a5b', 1, 'soil')
const WATER = look('#2f7fb8')

const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): BoxPrimitive => ({
  type: 'box',
  center: v((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: v(x1 - x0, y1 - y0, z1 - z0),
})
const rod = (from: Vec3, to: Vec3, radius: number): Primitive => ({ type: 'cylinder', from, to, radius })
const lines = (segments: [Vec3, Vec3][], radius: number, lift: number): Primitive[] =>
  segments.map(([a, b]) => rod({ ...a, y: a.y + lift }, { ...b, y: b.y + lift }, radius))

export const overlays: StageOverlays = (context) => {
  const list: Overlay[] = [
    { id: 'survey', title: 'Точки съёмки', items: survey(context) },
    { id: 'levelling', title: 'Репер, нивелир и рейка', items: levelling(context) },
    { id: 'shapes', title: 'Формы рельефа (отдельная модель)', items: shapes() },
    { id: 'contours', title: 'Горизонтали участка', items: contours(context) },
    { id: 'slope', title: 'Уклон', items: slopeScheme(context) },
    { id: 'cut-only', title: 'Только срезка', items: platform(context, 'cut') },
    { id: 'fill-only', title: 'Только насыпь', items: platform(context, 'fill') },
    { id: 'balanced', title: 'Срезка и насыпь пополам', items: platform(context, 'balanced') },
    { id: 'runoff', title: 'Путь дождевой воды', items: runoff(context) },
  ]
  return list
}

const reliefOf = ({ model, environment }: SceneContext) =>
  plotRelief(environment.site.slope, model.params.width)

function tripod(x: number, y: number, z: number, height: number): Primitive[] {
  const top = v(x, y + height - 0.25, z)
  const legs = [0, 1, 2].map((i) => {
    const angle = (i * 2 * Math.PI) / 3
    return rod(v(x + 0.55 * Math.cos(angle), y, z + 0.55 * Math.sin(angle)), top, 0.035)
  })
  return [...legs, box(x - 0.17, y + height - 0.25, z - 0.17, x + 0.17, y + height + 0.15, z + 0.17)]
}

function survey(context: SceneContext): OverlayItem[] {
  const ground = reliefOf(context)
  const station = v(7.5, ground(7.5, 3) + 1.6, 3)
  const points = [
    [PLOT.x0, PLOT.z0],
    [PLOT.x1, PLOT.z0],
    [PLOT.x1, PLOT.z1],
    [PLOT.x0, PLOT.z1],
    [1, -5],
    [15, 10],
  ] as const
  return [
    {
      id: 'station',
      look: look('#d9a21b'),
      label: 'Тахеометр',
      labelAt: station,
      geometry: tripod(7.5, ground(7.5, 3), 3, 1.6),
    },
    {
      id: 'poles',
      look: STEEL,
      geometry: points.map(([x, z]) => rod(v(x, ground(x, z), z), v(x, ground(x, z) + 1.6, z), 0.05)),
    },
    {
      id: 'prisms',
      look: RAY,
      geometry: points.map(([x, z]) => ({
        type: 'sphere',
        center: v(x, ground(x, z) + 1.6, z),
        radius: 0.22,
      })),
    },
    ...points.map(([x, z], i): OverlayItem => ({
      id: `point-${i}`,
      look: RAY,
      label: formatFixed(heightOf(ground(x, z)), 2),
      labelAt: v(x, ground(x, z), z),
      geometry: [rod(station, v(x, ground(x, z) + 1.6, z), 0.02)],
    })),
  ]
}

function levelling(context: SceneContext): OverlayItem[] {
  const ground = reliefOf(context)
  const tan = Math.tan((context.environment.site.slope * Math.PI) / 180)
  /** The staff is 4 m long: on a steep slope the points stand closer together. */
  const distance = Math.min(12, 2.2 / Math.max(tan, 0.01))
  const x = 7
  const benchmark = { z: 5 + distance / 2, y: ground(x, 5 + distance / 2) }
  const point = { z: 5 - distance / 2, y: ground(x, 5 - distance / 2) }
  const beam = benchmark.y + 1.2
  const middle = ground(x, 5)
  const staff = (z: number, y: number): Primitive => box(x - 0.06, y, z - 0.1, x + 0.06, y + 4, z + 0.1)
  const marks = (z: number, y: number) =>
    Array.from({ length: 20 }, (_, i) =>
      box(x + 0.06, y + i * 0.2, z - 0.1, x + 0.075, y + i * 0.2 + 0.1, z + 0.02),
    )
  /** The point height is worked out from the rounded readings, as in a field book. */
  const known = roundTo(heightOf(benchmark.y), 2)
  const back = roundTo(beam - benchmark.y, 2)
  const front = roundTo(beam - point.y, 2)
  return [
    {
      id: 'level',
      look: look('#d9a21b'),
      label: 'Нивелир: горизонтальный луч',
      labelAt: v(x, beam + 0.2, 5),
      geometry: tripod(x, middle, 5, Math.max(0.5, beam - middle)),
    },
    { id: 'beam', look: RAY, geometry: [rod(v(x, beam, point.z), v(x, beam, benchmark.z), 0.03)] },
    { id: 'staffs', look: STAFF, geometry: [staff(benchmark.z, benchmark.y), staff(point.z, point.y)] },
    { id: 'marks', look: INK, geometry: [...marks(benchmark.z, benchmark.y), ...marks(point.z, point.y)] },
    {
      id: 'benchmark',
      look: look('#8f9499', 1, 'concrete'),
      label: `Репер ${formatFixed(known, 2)}`,
      labelAt: v(x, benchmark.y, benchmark.z + 0.3),
      geometry: [
        box(
          x - 0.35,
          benchmark.y - 0.5,
          benchmark.z - 0.35,
          x + 0.35,
          benchmark.y + 0.02,
          benchmark.z + 0.35,
        ),
      ],
    },
    {
      id: 'point',
      label: `Точка ${formatFixed(known + back - front, 2)}`,
      labelAt: v(x, point.y, point.z - 0.2),
    },
    {
      id: 'back',
      dimension: {
        from: v(x + 0.4, benchmark.y, benchmark.z),
        to: v(x + 0.4, beam, benchmark.z),
        text: `отсчёт ${formatFixed(back, 2)}`,
      },
    },
    {
      id: 'front',
      dimension: {
        from: v(x + 0.4, point.y, point.z),
        to: v(x + 0.4, beam, point.z),
        text: `отсчёт ${formatFixed(front, 2)}`,
      },
    },
  ]
}

/** Teaching relief: a hill, a valley and a steep bank on one board. */
function shapes(): OverlayItem[] {
  const board = { x0: -1, z0: -4, x1: 15, z1: 12 }
  const base = 1.2
  const bump = (x: number, z: number, cx: number, cz: number, rx: number, rz: number) =>
    Math.exp(-(((x - cx) / rx) ** 2) - ((z - cz) / rz) ** 2)
  const relief: Relief = (x, z) =>
    base +
    0.1 * (z - board.z0) +
    2.3 * bump(x, z, 3, 1, 2.6, 2.6) -
    1.3 * bump(x, z, 9.8, 5, 1.5, 6) +
    1.1 / (1 + Math.exp(-(x - 12.9) * 3.2))
  const n = 40
  const top: number[] = []
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++)
      top.push(relief(board.x0 + ((board.x1 - board.x0) * i) / n, board.z0 + ((board.z1 - board.z0) * j) / n))
  const solid: GridSolidPrimitive = {
    type: 'gridSolid',
    ...board,
    nx: n,
    nz: n,
    top,
    bottom: top.map(() => -1.5),
  }
  const levels = Array.from({ length: 14 }, (_, i) => base + 0.05 + i * 0.3)
  return [
    { id: 'board', look: look('#a9b98a'), geometry: [solid] },
    {
      id: 'lines',
      look: LINE,
      geometry: levels.flatMap((level) => lines(contour(relief, board, level, n), 0.035, 0.02)),
    },
    { id: 'hill', label: 'Холм: кольца', labelAt: v(3, relief(3, 1), 1) },
    { id: 'valley', label: 'Ложбина: остриё вверх по склону', labelAt: v(9.8, relief(9.8, 8), 8) },
    { id: 'steep', label: 'Линии рядом: круто', labelAt: v(12.9, relief(12.9, 0), 0) },
    { id: 'gentle', label: 'Линии далеко: полого', labelAt: v(3.2, relief(3.2, 9), 9) },
    {
      id: 'stream',
      look: WATER,
      arrow: {
        from: v(9.8, relief(9.8, 11.5) + 0.12, 11.5),
        to: v(9.8, relief(9.8, -1) + 0.12, -1),
        width: 0.12,
        flow: true,
      },
    },
  ]
}

function contours(context: SceneContext): OverlayItem[] {
  const ground = reliefOf(context)
  const { length: L, width: W } = context.model.params
  const low = ground(0, PLOT.z0)
  const high = ground(0, PLOT.z1)
  const items: OverlayItem[] = [
    {
      id: 'house',
      look: HOUSE,
      label: 'Место дома',
      labelAt: v(L * 0.7, 0.2, W / 2),
      geometry: [box(0, ground(0, 0) - 0.3, 0, L, ground(0, W) + 0.15, W)],
    },
  ]
  if (high - low < 0.05)
    return [...items, { id: 'flat', label: 'Участок ровный: горизонталей нет', labelAt: v(7.5, low, -5) }]
  const step = contourStep(high - low)
  const first = Math.ceil(heightOf(low) / step + 0.001)
  const last = Math.floor(heightOf(high) / step - 0.001)
  for (let i = first; i <= last; i++) {
    const height = i * step
    const y = height - heightOf(0)
    items.push({
      id: `line-${i}`,
      look: LINE,
      label: formatFixed(height, 2),
      labelAt: v(PLOT.x0 + 1.5 + ((i - first) % 2) * 3, y, contour(ground, PLOT, y, 1)[0]?.[0].z ?? 0),
      geometry: lines(contour(ground, PLOT, y, 1), 0.07, 0.05),
    })
  }
  items.push({
    id: 'downhill',
    look: WATER,
    label: 'Вниз — поперёк линий',
    labelAt: v(18.5, ground(0, -4) + 0.3, -4),
    arrow: {
      from: v(18.5, ground(0, 12) + 0.3, 12),
      to: v(18.5, ground(0, -4) + 0.3, -4),
      width: 0.18,
      flow: true,
    },
  })
  return items
}

function slopeScheme(context: SceneContext): OverlayItem[] {
  const ground = reliefOf(context)
  const { slope } = context.environment.site
  const x = 7
  const [z0, z1] = [0, 10]
  const [low, high] = [ground(x, z0), ground(x, z1)]
  const rise = high - low
  const wedgeTop = [low, low, high, high].map((y) => y + 0.04)
  return [
    {
      id: 'wedge',
      look: SOIL,
      geometry: [
        {
          type: 'gridSolid',
          x0: x,
          z0,
          x1: x + 2,
          z1,
          nx: 1,
          nz: 1,
          top: wedgeTop,
          bottom: wedgeTop.map(() => low),
        },
      ],
    },
    { id: 'horizon', look: INK, geometry: [rod(v(x + 2.1, low, z0), v(x + 2.1, low, z1), 0.03)] },
    {
      id: 'incline',
      look: RAY,
      label: `Уклон ${formatNumber(slope, 1)}° = ${formatNumber(rise * 10, 1)} %`,
      labelAt: v(x + 2.1, ground(x, 4.5) + 0.05, 4.5),
      geometry: [rod(v(x + 2.1, low + 0.05, z0), v(x + 2.1, high + 0.05, z1), 0.05)],
    },
    {
      id: 'run',
      dimension: {
        from: v(x + 2.1, low - 0.7, z0),
        to: v(x + 2.1, low - 0.7, z1),
        text: '10,00 м по горизонтали',
      },
    },
    ...(rise > 0.01
      ? [
          {
            id: 'rise',
            dimension: {
              from: v(x + 2.1, low, z1 + 0.5),
              to: v(x + 2.1, high, z1 + 0.5),
              text: `перепад ${formatFixed(rise, 2)} м`,
            },
          },
        ]
      : []),
  ]
}

/** Side view of the platform on a panel above the plot, looking from the east. Heights are exaggerated. */
function platform(context: SceneContext, kind: 'cut' | 'fill' | 'balanced'): OverlayItem[] {
  const { slope } = context.environment.site
  const { length: L, width: W } = context.model.params
  const tan = Math.tan((slope * Math.PI) / 180)
  const depth = W + 4
  const middle = W / 2
  const half = depth / 2
  const scale = Math.min(6, Math.max(1, 1.6 / Math.max(tan * half, 0.05)))
  const offset = { cut: -tan * half, fill: tan * half, balanced: 0 }[kind]
  const x = 7
  const base = 4.5
  const natural = (z: number) => base + scale * tan * (z - middle)
  const level = base + scale * offset
  const n = 24
  const slice = (
    z0: number,
    z1: number,
    top: (z: number) => number,
    bottom: (z: number) => number,
    x0 = x,
  ): GridSolidPrimitive => {
    const rows = Array.from({ length: n + 1 }, (_, i) => z0 + ((z1 - z0) * i) / n)
    return {
      type: 'gridSolid',
      x0,
      z0,
      x1: x + 1.5,
      z1,
      nx: 1,
      nz: n,
      top: rows.flatMap((z) => [top(z), top(z)]),
      bottom: rows.flatMap((z) => [bottom(z), bottom(z)]),
    }
  }
  const [south, north] = [middle - half, middle + half]
  const bottom = base - scale * tan * (half + 4) - 0.6
  const lower = (z: number) => (z > south && z < north ? Math.min(natural(z), level) : natural(z))
  const cross = middle + offset / Math.max(tan, 1e-6)
  const { cut, fill } = cutAndFill(slope, offset, depth, L + 4)
  const items: OverlayItem[] = [
    {
      id: 'ground',
      look: SOIL,
      geometry: [
        slice(south - 4, south, natural, () => bottom),
        slice(south, north, lower, () => bottom),
        slice(north, north + 4, natural, () => bottom),
      ],
    },
    {
      id: 'house',
      look: look('#d9c9a8'),
      label: 'Дом',
      labelAt: v(x + 1.5, level + 2.4, middle),
      geometry: [box(x + 0.2, level, 0, x + 1.2, level + 2.4, W)],
    },
    {
      id: 'scale',
      label: scale > 1.05 ? `Высота земли увеличена ×${formatNumber(scale, 1)}` : 'Без увеличения высоты',
      labelAt: v(x + 1.5, bottom + 0.3, middle),
    },
  ]
  if (tan * half < 0.03)
    return [
      ...items.filter((item) => item.id !== 'scale'),
      { id: 'flat', label: 'Участок ровный: срезать нечего', labelAt: v(x + 1.5, base - 0.4, middle) },
    ]
  if (cut > 0.05)
    items.push({
      id: 'cut',
      look: CUT,
      label: `Срезать ${Math.round(cut)} м³`,
      labelAt: v(x + 1.5, natural(north) - 0.25, north - 0.8),
      geometry: [
        slice(
          Math.max(south, cross),
          north,
          (z) => Math.max(natural(z), level + 0.001),
          () => level,
          x + 1.45,
        ),
      ],
    })
  if (fill > 0.05)
    items.push({
      id: 'fill',
      look: FILL,
      label: `Насыпать ${Math.round(fill)} м³`,
      labelAt: v(x + 1.5, natural(south) + 0.25, south + 0.8),
      geometry: [
        slice(
          south,
          Math.min(north, cross),
          () => level,
          (z) => Math.min(natural(z), level - 0.001),
        ),
      ],
    })
  return items
}

function runoff(context: SceneContext): OverlayItem[] {
  const ground = reliefOf(context)
  const { length: L, width: W } = context.model.params
  const flat = context.environment.site.slope < 0.5
  const flow = (id: string, points: [number, number][], label?: string): OverlayItem[] =>
    points.slice(1).map(([x, z], i) => {
      const [px, pz] = points[i]!
      return {
        id: `${id}-${i}`,
        look: WATER,
        arrow: {
          from: v(px, ground(px, pz) + 0.35, pz),
          to: v(x, ground(x, z) + 0.35, z),
          width: 0.17,
          flow: true,
        },
        ...(label && i === 0 ? { label, labelAt: v(px, ground(px, pz) + 0.35, pz) } : {}),
      }
    })
  if (flat)
    return [
      ...flow(
        'north',
        [
          [L / 2, W + 1],
          [L / 2, W + 5],
        ],
        'Уклон создают сами: от дома',
      ),
      ...flow('south', [
        [L / 2, -1],
        [L / 2, -5],
      ]),
      ...flow('west', [
        [-1, W / 2],
        [-5, W / 2],
      ]),
      ...flow('east', [
        [L + 1, W / 2],
        [L + 5, W / 2],
      ]),
    ]
  const z = W + 3.2
  return [
    ...flow(
      'left',
      [
        [4, 18],
        [4, z + 0.4],
        [-3.6, z - 0.2],
        [-3.6, -8],
      ],
      'Вода со склона',
    ),
    ...flow('right', [
      [11, 18],
      [11, z + 0.4],
      [L + 3.6, z - 0.2],
      [L + 3.6, -8],
    ]),
    {
      id: 'swale',
      look: look('#6f9f5a', 1, 'grass'),
      label: 'Канава перехватывает поток',
      labelAt: v(L / 2, ground(0, z), z),
      geometry: [
        {
          type: 'tube',
          radius: 0.35,
          points: [
            v(-3.6, ground(0, z - 0.6), z - 0.6),
            v(L / 2, ground(0, z), z),
            v(L + 3.6, ground(0, z - 0.6), z - 0.6),
          ],
        },
      ],
    },
    { id: 'dry', label: 'У стены сухо', labelAt: v(L * 0.75, 0.2, W + 0.2) },
    { id: 'low', label: 'Нижний край участка', labelAt: v(7.5, ground(0, PLOT.z0 + 1), PLOT.z0 + 1) },
  ]
}
