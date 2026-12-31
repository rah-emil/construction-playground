import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, OverlayItem, SceneContext, StageOverlays } from '@/domain/education'
import type { BoxPrimitive, GridSolidPrimitive, Primitive, Vec3 } from '@/domain/geometry'
import { PLOT } from '@/construction'
import { LEVEL_LABELS } from '@/environment'
import { formatNumber } from '@/utils/units'
import { FREE_VERANDA, GREEN_SHARE, PLOT_AREA, SETBACK } from './limits'

const look = (color: string, opacity = 1, pattern: MaterialLook['pattern'] = 'plain'): MaterialLook => ({
  color,
  pattern,
  opacity,
})
const BORDER = look('#c2410c')
const ROAD = look('#6b7075', 1, 'concrete')
const HOUSE = look('#1f4e79', 0.75)
const FORBIDDEN = look('#c0262d', 0.4)
const ALLOWED = look('#4d7c0f', 0.35)
const WATER = look('#2f7fb8', 0.7, 'water')
const PAPER = look('#fbfaf5')

const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): BoxPrimitive => ({
  type: 'box',
  center: v((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: v(x1 - x0, y1 - y0, z1 - z0),
})

/** Natural ground of the current site and flat things that lie on it. */
function site({ model, environment }: SceneContext) {
  const tan = Math.tan((environment.site.slope * Math.PI) / 180)
  const ground = (z: number) => -0.3 + tan * (z - model.params.width / 2)
  const sheet = (
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    lift = 0.06,
    thickness = 0.05,
  ): GridSolidPrimitive => {
    const top = [z0, z0, z1, z1].map((z) => ground(z) + lift)
    return { type: 'gridSolid', x0, z0, x1, z1, nx: 1, nz: 1, top, bottom: top.map((y) => y - thickness) }
  }
  const frame = (x0: number, z0: number, x1: number, z1: number, width: number, lift = 0.1) => [
    sheet(x0, z0, x1, z0 + width, lift),
    sheet(x0, z1 - width, x1, z1, lift),
    sheet(x0, z0 + width, x0 + width, z1 - width, lift),
    sheet(x1 - width, z0 + width, x1, z1 - width, lift),
  ]
  return { tan, ground, sheet, frame }
}

export const overlays: StageOverlays = (context) => {
  const list: Overlay[] = [
    { id: 'plot', title: 'Участок и его границы', items: plot(context) },
    { id: 'access', title: 'Подъезд и сети', items: access(context) },
    { id: 'setbacks', title: 'Отступы (учебные 3 м)', items: setbacks(context) },
    { id: 'coverage', title: 'Процент застройки: 100 клеток участка', items: coverage(context) },
    { id: 'density', title: 'Одинаковая плотность, разный процент застройки', items: density(context) },
    { id: 'what-counts', title: 'Что считают в плотности и проценте', items: whatCounts(context) },
    { id: 'net-area', title: 'Площадь по титулу и чистая площадь', items: netArea(context) },
    { id: 'rights', title: 'Чужие права на вашей земле', items: rights(context) },
    { id: 'share', title: 'Доля и отдельный участок', items: share(context) },
    { id: 'nature', title: 'Подсказки природы', items: nature(context) },
    { id: 'permits', title: 'Шаги разрешений', items: permits(context) },
  ]
  return list
}

const roadOf = ({ ground }: ReturnType<typeof site>): Primitive[] => [
  box(PLOT.x0 - 3, ground(PLOT.z1) - 0.5, PLOT.z1 + 0.8, PLOT.x1 + 3, ground(PLOT.z1) + 0.04, PLOT.z1 + 6),
]

function plot(context: SceneContext): OverlayItem[] {
  const s = site(context)
  const south = s.ground(PLOT.z0)
  const corners = [PLOT.x0, PLOT.x1].flatMap((x) => [PLOT.z0, PLOT.z1].map((z) => ({ x, z })))
  return [
    { id: 'border', look: BORDER, geometry: s.frame(PLOT.x0, PLOT.z0, PLOT.x1, PLOT.z1, 0.25) },
    {
      id: 'pegs',
      look: BORDER,
      label: 'Угол участка',
      labelAt: v(PLOT.x0, south + 1.2, PLOT.z0),
      geometry: corners.map(({ x, z }) => ({
        type: 'cylinder',
        from: v(x, s.ground(z), z),
        to: v(x, s.ground(z) + 1.2, z),
        radius: 0.12,
      })),
    },
    {
      id: 'road',
      look: ROAD,
      label: 'Дорога',
      labelAt: v(7.5, s.ground(PLOT.z1), PLOT.z1 + 3.4),
      geometry: roadOf(s),
    },
    {
      id: 'south-side',
      dimension: { from: v(PLOT.x0, south + 0.2, PLOT.z0 - 1.2), to: v(PLOT.x1, south + 0.2, PLOT.z0 - 1.2) },
    },
    {
      id: 'east-side',
      dimension: {
        from: v(PLOT.x1 + 1.2, south + 0.2, PLOT.z0),
        to: v(PLOT.x1 + 1.2, s.ground(PLOT.z1) + 0.2, PLOT.z1),
        text: `${formatNumber(PLOT.z1 - PLOT.z0, 0)} м`,
      },
    },
    { id: 'area', label: `Площадь ${PLOT_AREA} м²`, labelAt: v(7.5, s.ground(4), 4) },
  ]
}

function access(context: SceneContext): OverlayItem[] {
  const s = site(context)
  const { utilities, machineAccess } = context.environment.site
  const north = s.ground(PLOT.z1)
  const wheel = (x: number, z: number): Primitive => ({
    type: 'cylinder',
    from: v(x - 1.05, north + 0.45, z),
    to: v(x + 1.05, north + 0.45, z),
    radius: 0.42,
  })
  const items: OverlayItem[] = [
    {
      id: 'road',
      look: ROAD,
      label: 'Законный подъезд',
      labelAt: v(-2.5, north, PLOT.z1 + 3.4),
      geometry: roadOf(s),
    },
    {
      id: 'truck',
      look: look('#d9a21b'),
      label: `Доступ техники: ${LEVEL_LABELS[machineAccess]}`,
      labelAt: v(10.4, north + 3, PLOT.z1 + 1),
      geometry: [
        box(9.2, north + 0.9, PLOT.z1 + 0.6, 11.6, north + 2.8, PLOT.z1 + 5),
        box(9.3, north + 0.7, PLOT.z1 - 1.3, 11.5, north + 2.4, PLOT.z1 + 0.4),
      ],
    },
    {
      id: 'wheels',
      look: look('#22272b'),
      geometry: [PLOT.z1 - 0.6, PLOT.z1 + 2, PLOT.z1 + 4].map((z) => wheel(10.4, z)),
    },
    {
      id: 'way',
      look: look('#d9a21b'),
      arrow: { from: v(10.4, north + 0.4, PLOT.z1 - 2), to: v(10.4, s.ground(12) + 0.4, 12), width: 0.3 },
    },
    {
      id: 'gate',
      dimension: { from: v(7.6, north + 0.3, PLOT.z1 - 0.2), to: v(13, north + 0.3, PLOT.z1 - 0.2) },
    },
  ]
  /** The worse the supply, the further from the plot the nearest connection point stands. */
  const reach = { high: 0.8, medium: 2.4, low: 5, none: 5.6 }[utilities]
  const lines = [
    { id: 'power', label: 'Электричество', x: -1, color: '#c2410c' },
    { id: 'water', label: 'Вода', x: 1.2, color: '#2f7fb8' },
    { id: 'sewer', label: 'Канализация', x: 3.4, color: '#7a4a21' },
  ]
  for (const { id, label, x, color } of lines) {
    const z = PLOT.z1 + reach
    items.push({
      id,
      look: look(color),
      label,
      labelAt: v(x, s.ground(8 + (x + 1) * 1.2) + 0.2, 8 + (x + 1) * 1.2),
      geometry: [
        {
          type: 'tube',
          points: [v(x, north + 0.2, z), v(x, north + 0.2, PLOT.z1), v(x, s.ground(6) + 0.2, 6)],
          radius: 0.1,
        },
        { type: 'cylinder', from: v(x, north, z), to: v(x, north + 0.9, z), radius: 0.28 },
      ],
    })
  }
  items.push({
    id: 'supply',
    label: `Уровень снабжения сетями: ${LEVEL_LABELS[utilities]}`,
    labelAt: v(1.2, s.ground(5) + 0.2, 4.6),
  })
  return items
}

function setbacks(context: SceneContext): OverlayItem[] {
  const s = site(context)
  const { length: L, width: W } = context.model.params
  const inner = { x0: PLOT.x0 + SETBACK, z0: PLOT.z0 + SETBACK, x1: PLOT.x1 - SETBACK, z1: PLOT.z1 - SETBACK }
  const y = Math.max(s.ground(0), s.ground(W)) + 0.1
  return [
    {
      id: 'zone',
      look: FORBIDDEN,
      label: 'Здесь дом не ставят',
      labelAt: v(PLOT.x0 + 1.5, s.ground(-4), -4),
      geometry: s.frame(PLOT.x0, PLOT.z0, PLOT.x1, PLOT.z1, SETBACK, 0.08),
    },
    {
      id: 'inner',
      look: ALLOWED,
      label: `Пятно для дома ${inner.x1 - inner.x0} × ${inner.z1 - inner.z0} м`,
      labelAt: v(16, s.ground(-5), -5),
      geometry: [s.sheet(inner.x0, inner.z0, inner.x1, inner.z1, 0.07)],
    },
    {
      id: 'house',
      look: HOUSE,
      label: 'Наш дом помещается',
      labelAt: v(L / 2, y + 3.3, W / 2),
      geometry: [box(0, s.ground(0), 0, L, y + 3.3, W)],
    },
    {
      id: 'setback-west',
      dimension: { from: v(PLOT.x0, s.ground(2) + 0.3, 2), to: v(inner.x0, s.ground(2) + 0.3, 2) },
    },
    {
      id: 'setback-south',
      dimension: {
        from: v(5, s.ground(PLOT.z0) + 0.3, PLOT.z0),
        to: v(5, s.ground(inner.z0) + 0.3, inner.z0),
        text: `${SETBACK},00 м`,
      },
    },
    {
      id: 'terrace-side',
      dimension: { from: v(L * 0.8, s.ground(0) + 0.3, 0), to: v(L * 0.8, s.ground(0) + 0.3, inner.z0) },
    },
  ]
}

function coverage(context: SceneContext): OverlayItem[] {
  const s = site(context)
  const covered = Math.round((context.model.metrics.grossArea / PLOT_AREA) * 100)
  const step = (PLOT.x1 - PLOT.x0) / 10
  const cell = (i: number) => {
    const x = PLOT.x0 + (i % 10) * step
    const z = PLOT.z0 + Math.floor(i / 10) * step
    return s.sheet(x + 0.12, z + 0.12, x + step - 0.12, z + step - 0.12, 0.1, 0.08)
  }
  const cells = Array.from({ length: 100 }, (_, i) => i)
  return [
    {
      id: 'covered',
      look: HOUSE,
      label: `Под домом ${covered} из 100 клеток`,
      labelAt: v(PLOT.x0 + 5 * step, s.ground(PLOT.z0 + step), PLOT.z0 + step),
      geometry: cells.filter((i) => i < covered).map(cell),
    },
    {
      id: 'open',
      look: ALLOWED,
      label: 'Остаток: сад, проезд, терраса',
      labelAt: v(7.5, s.ground(8), 8),
      geometry: cells.filter((i) => i >= covered).map(cell),
    },
    {
      id: 'formula',
      label: `${formatNumber(context.model.metrics.grossArea, 0)} м² ÷ ${PLOT_AREA} м² = ${covered} %`,
      labelAt: v(7.5, s.ground(2), 2),
    },
  ]
}

function density(context: SceneContext): OverlayItem[] {
  const s = site(context)
  const { length: L, width: W } = context.model.params
  const area = context.model.metrics.grossArea
  const k = 0.62
  const base = s.ground(4 + W * k) + 0.25
  const storey = 2
  const slab = (x: number, level: number, length: number): Primitive[] => [
    box(x, base + level * storey, 2, x + length * k, base + level * storey + 0.2, 2 + W * k),
  ]
  const body = (x: number, level: number, length: number): Primitive[] => [
    box(
      x + 0.15,
      base + level * storey + 0.2,
      2.15,
      x + length * k - 0.15,
      base + (level + 1) * storey,
      1.85 + W * k,
    ),
  ]
  const [one, two] = [-3, 10.5]
  const full = Math.round(area)
  const half = Math.round(area / 2)
  return [
    {
      id: 'pads',
      look: ROAD,
      geometry: [
        box(one, base - 1.2, 2, one + L * k, base, 2 + W * k),
        box(two, base - 1.2, 2, two + (L * k) / 2, base, 2 + W * k),
      ],
    },
    { id: 'one-slab', look: HOUSE, geometry: slab(one, 0, L) },
    {
      id: 'one',
      look: look('#d9c9a8'),
      label: `Один этаж: ${full} м²`,
      labelAt: v(one + (L * k) / 2, base + storey, 4),
      geometry: body(one, 0, L),
    },
    { id: 'two-slabs', look: HOUSE, geometry: [...slab(two, 0, L / 2), ...slab(two, 1, L / 2)] },
    {
      id: 'two',
      look: look('#d9c9a8'),
      label: `Два этажа по ${half} м²`,
      labelAt: v(two + (L * k) / 4, base + 2 * storey, 4),
      geometry: [...body(two, 0, L / 2), ...body(two, 1, L / 2)],
    },
    { id: 'one-foot', label: `Закрыто земли: ${full} м²`, labelAt: v(one + (L * k) / 2, base - 0.6, 2) },
    { id: 'two-foot', label: `Закрыто земли: ${half} м²`, labelAt: v(two + (L * k) / 4, base - 0.6, 2) },
  ]
}

/** The same house with the parts that the planning rules treat differently. */
function whatCounts(context: SceneContext): OverlayItem[] {
  const s = site(context)
  const { length: L, width: W } = context.model.params
  const base = Math.max(s.ground(-4), s.ground(W)) + 0.1
  const top = base + 2.8
  const depth = 3.2
  const free = Math.min(L, (FREE_VERANDA * L * W) / depth)
  const roof = (x0: number, z0: number, x1: number, z1: number) => box(x0, top, z0, x1, top + 0.2, z1)
  const post = (x: number, z: number) => box(x - 0.1, s.ground(z) - 0.1, z - 0.1, x + 0.1, top, z + 0.1)
  const items: OverlayItem[] = [
    {
      id: 'rooms',
      look: HOUSE,
      label: `Комнаты ${formatNumber(L * W, 0)} м²: считают везде`,
      labelAt: v(L / 2, top + 0.9, W * 0.7),
      geometry: [box(0, s.ground(0), 0, L, top + 0.2, W)],
    },
    {
      id: 'veranda',
      look: look('#4d7c0f', 0.85),
      label: `Веранда до 25 %: ${formatNumber(free * depth, 0)} м² вне плотности`,
      labelAt: v(free / 2, top + 0.2, -depth),
      geometry: [roof(0, -depth, free, 0), post(0.2, -depth + 0.2), post(free - 0.2, -depth + 0.2)],
    },
    {
      id: 'parking',
      look: look('#8fa9bd'),
      label: 'Стоянка под плитой дома: только в проценте',
      labelAt: v(L + 2.2, top + 0.2, 6),
      geometry: [roof(L, 1.5, L + 4.4, 7.5), post(L + 4.2, 1.7), post(L + 4.2, 7.3)],
    },
    {
      id: 'pergola',
      look: look('#8a5a2b'),
      label: 'Пергола: не считают нигде',
      labelAt: v(-2.2, top + 0.2, 4),
      geometry: [
        ...Array.from({ length: 9 }, (_, i) =>
          box(-4.2, top, 2 + i * 0.5, -0.05, top + 0.12, 2.12 + i * 0.5),
        ),
        post(-4.1, 2.1),
        post(-4.1, 6.1),
      ],
    },
  ]
  if (L - free > 0.1)
    items.push({
      id: 'extra',
      look: look('#e0a100', 0.9),
      label: `Излишек ${formatNumber((L - free) * depth, 0)} м²: уже в плотности`,
      labelAt: v((free + L) / 2 + 0.6, top - 1.6, -depth),
      geometry: [roof(free, -depth, L, 0), post(L - 0.2, -depth + 0.2)],
    })
  return items
}

/** Strips that leave the plot before the house is counted. The road is invented, the green follows the ETEK table. */
function netArea(context: SceneContext): OverlayItem[] {
  const s = site(context)
  const roadZ = PLOT.z1 - 3
  const greenX = PLOT.x1 - (GREEN_SHARE * (PLOT_AREA - (PLOT.x1 - PLOT.x0) * 3)) / (roadZ - PLOT.z0)
  const road = (PLOT.x1 - PLOT.x0) * 3
  const green = GREEN_SHARE * (PLOT_AREA - road)
  const net = PLOT_AREA - road - green
  return [
    { id: 'road', look: ROAD, geometry: roadOf(s) },
    {
      id: 'widening',
      look: look('#c0262d', 0.65),
      label: `Под расширение дороги: ${formatNumber(road, 0)} м²`,
      labelAt: v(3, s.ground(PLOT.z1 - 1.5), PLOT.z1 - 1.5),
      geometry: [s.sheet(PLOT.x0, roadZ, PLOT.x1, PLOT.z1, 0.1)],
    },
    {
      id: 'green',
      look: look('#e0a100', 0.75),
      label: `Общая зелень, 5 %: ${formatNumber(green, 1)} м²`,
      labelAt: v(greenX + 1, s.ground(3), 3),
      geometry: [s.sheet(greenX, PLOT.z0, PLOT.x1, roadZ, 0.1)],
    },
    {
      id: 'net',
      look: ALLOWED,
      label: `Чистая площадь: ${formatNumber(net, 1)} м²`,
      labelAt: v(6, s.ground(6), 6),
      geometry: [s.sheet(PLOT.x0, PLOT.z0, greenX, roadZ, 0.08)],
    },
    { id: 'edge', look: BORDER, geometry: s.frame(PLOT.x0, PLOT.z0, greenX, roadZ, 0.25, 0.14) },
    { id: 'title', label: `В титуле: ${PLOT_AREA} м²`, labelAt: v(6, s.ground(-3), -3) },
  ]
}

/** Left: an undivided share, every metre is common. Right: four separate plots of the same size. */
function share(context: SceneContext): OverlayItem[] {
  const s = site(context)
  const colors = ['#1f4e79', '#e0a100', '#4d7c0f', '#c4693d']
  const size = 2.6
  const n = 5
  const cell = (x0: number, i: number, j: number) => {
    const [x, z] = [x0 + i * size, -2.5 + j * size]
    return s.sheet(x + 0.08, z + 0.08, x + size - 0.08, z + size - 0.08, 0.12, 0.1)
  }
  const cells = Array.from(
    { length: (n + 1) * (n + 1) },
    (_, k) => [k % (n + 1), Math.floor(k / (n + 1))] as const,
  )
  const k = 13.2 / ((n + 1) * size)
  const [left, right] = [PLOT.x0 + 0.6, 8.6]
  const scaled = (x0: number, i: number, j: number): GridSolidPrimitive => {
    const body = cell(0, i, j)
    return s.sheet(x0 + body.x0 * k, body.z0, x0 + body.x1 * k, body.z1, 0.12, 0.1)
  }
  return [
    ...colors.map((color, owner): OverlayItem => ({
      id: `owner-${owner}`,
      look: look(color, 0.85),
      geometry: [
        ...cells.filter(([i, j]) => (i + 2 * j) % 4 === owner).map(([i, j]) => scaled(left, i, j)),
        ...cells
          .filter(([i, j]) => (i > n / 2 ? 1 : 0) + (j > n / 2 ? 2 : 0) === owner)
          .map(([i, j]) => scaled(right, i, j)),
      ],
    })),
    {
      id: 'undivided',
      label: 'Доля 1/4: общий каждый метр',
      labelAt: v(left + 6.6, s.ground(14), 14.2),
    },
    {
      id: 'divided',
      label: 'Раздел: у каждого свой титул',
      labelAt: v(right + 6.6, s.ground(14), 14.2),
    },
    {
      id: 'yours',
      label: 'Где здесь ваш угол? Нигде',
      labelAt: v(left + 6.6, s.ground(0), 0),
    },
    { id: 'corner', label: 'Ваш угол', labelAt: v(right + 3.3, s.ground(0), 0) },
  ]
}

function rights(context: SceneContext): OverlayItem[] {
  const s = site(context)
  const { length: L, width: W } = context.model.params
  const pipe = 11.5
  return [
    { id: 'border', look: BORDER, geometry: s.frame(PLOT.x0, PLOT.z0, PLOT.x1, PLOT.z1, 0.2) },
    {
      id: 'house',
      look: look('#1f4e79', 0.3),
      label: 'Дом, который вы задумали',
      labelAt: v(3, s.ground(3) + 0.4, 3),
      geometry: [s.sheet(0, 0, L, W, 0.14)],
    },
    {
      id: 'passage',
      look: FORBIDDEN,
      label: 'Право прохода соседа',
      labelAt: v(PLOT.x0 + 2, s.ground(12), 12),
      geometry: [s.sheet(PLOT.x0 + 0.5, PLOT.z0, PLOT.x0 + 3.5, PLOT.z1, 0.1)],
    },
    {
      id: 'walk',
      look: FORBIDDEN,
      arrow: {
        from: v(PLOT.x0 + 2, s.ground(PLOT.z0) + 0.4, PLOT.z0),
        to: v(PLOT.x0 + 2, s.ground(6) + 0.4, 6),
        width: 0.2,
        flow: true,
      },
    },
    {
      id: 'strip',
      look: look('#e0a100', 0.45),
      label: 'Охранная полоса трубы',
      labelAt: v(pipe, s.ground(-6), -6),
      geometry: [s.sheet(pipe - 1.5, PLOT.z0, pipe + 1.5, PLOT.z1, 0.18)],
    },
    {
      id: 'pipe',
      look: look('#7a4a21'),
      geometry: [
        {
          type: 'cylinder',
          from: v(pipe, s.ground(PLOT.z0) + 0.3, PLOT.z0),
          to: v(pipe, s.ground(PLOT.z1) + 0.3, PLOT.z1),
          radius: 0.16,
        },
      ],
    },
    { id: 'conflict', label: 'Конфликт: дом стоит на трубе', labelAt: v(pipe, s.ground(W) + 0.4, W - 1) },
  ]
}

function nature(context: SceneContext): OverlayItem[] {
  const s = site(context)
  const { slope, groundwaterDepth, groundwaterRise, flood, seismicity } = context.environment.site
  const x = 7.5
  const wellZ = -4
  const top = s.ground(wellZ)
  const water = top - Math.max(0, groundwaterDepth - groundwaterRise)
  const items: OverlayItem[] = [
    {
      id: 'well',
      look: look('#8f9499', 0.35),
      label: `Вода зимой: ${formatNumber(top - water, 1)} м вниз`,
      labelAt: v(16, water, wellZ),
      geometry: [
        {
          type: 'cylinder',
          from: v(16, Math.min(water, top) - 1.5, wellZ),
          to: v(16, top + 0.6, wellZ),
          radius: 0.7,
        },
      ],
    },
    { id: 'water', look: WATER, geometry: [box(11.5, water - 0.25, wellZ - 4.5, 20.5, water, wellZ + 4.5)] },
    {
      id: 'low',
      look: WATER,
      label: `Низ участка, риск потопа: ${LEVEL_LABELS[flood]}`,
      labelAt: v(-1, s.ground(PLOT.z0 + 1), PLOT.z0 + 1),
      geometry: [s.sheet(PLOT.x0, PLOT.z0, PLOT.x1 - 14, PLOT.z0 + 3, 0.09)],
    },
    {
      id: 'seismic',
      label: `Уровень сейсмичности: ${LEVEL_LABELS[seismicity]}`,
      labelAt: v(-3, s.ground(3), 3),
    },
  ]
  items.push(
    slope > 0
      ? {
          id: 'slope',
          look: BORDER,
          label: `Уклон ${formatNumber(slope, 1)}° вниз к югу`,
          labelAt: v(x, s.ground(10) + 0.6, 10),
          arrow: {
            from: v(x, s.ground(16) + 0.5, 16),
            to: v(x, s.ground(-2) + 0.5, -2),
            width: 0.25,
            flow: true,
          },
        }
      : { id: 'flat', label: 'Ровно: воду придётся отводить', labelAt: v(x, s.ground(8), 8) },
  )
  return items
}

function permits(context: SceneContext): OverlayItem[] {
  const s = site(context)
  const names = [
    'Проверка зоны и прав',
    '1. Предварительное мнение',
    '2. Планировочное разрешение',
    '3. Разрешение на строительство',
    '4. Стройка и надзор',
    '5. Свидетельство об одобрении',
  ]
  const base = s.ground(6) + 0.2
  const items: OverlayItem[] = names.map((label, i) => {
    const x = -2.2 + i * 3.4
    const top = base + 0.6 + i * 0.95
    return {
      id: `step-${i}`,
      look: i === 1 ? look('#d6dde2', 1, 'concrete') : look(i === 0 ? '#e0a100' : '#8fa9bd', 1, 'concrete'),
      label,
      labelAt: v(x + 1.4, top + 1.3, 3),
      geometry: [box(x, base - 1.5, 2, x + 3.2, top, 5)],
    }
  })
  names.forEach((_, i) => {
    const x = -2.2 + i * 3.4
    const top = base + 0.6 + i * 0.95
    items.push(
      i === 4
        ? {
            id: 'site-work',
            look: look('#c4693d', 1, 'brick'),
            geometry: [
              box(x + 0.7, top, 3, x + 2.5, top + 0.9, 3.25),
              box(x + 0.7, top, 3.25, x + 0.95, top + 0.6, 4.4),
            ],
          }
        : {
            id: `paper-${i}`,
            look: PAPER,
            geometry: [box(x + 1.1, top, 3.4, x + 2.1, top + 1.2, 3.46)],
          },
    )
  })
  return items
}
