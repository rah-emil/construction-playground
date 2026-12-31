import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, OverlayItem, SceneContext, StageOverlays } from '@/domain/education'
import type { Level, SoilProfile, SoilType } from '@/domain/environment'
import type { BoxPrimitive, GridSolidPrimitive, Primitive, Vec3 } from '@/domain/geometry'
import { highestGroundwater, LEVEL_LABELS, LEVELS_ORDER, SOILS } from '@/environment'
import { formatNumber } from '@/utils/units'
import { CUT_X } from './cuts'

const look = (color: string, opacity = 1, pattern: MaterialLook['pattern'] = 'plain'): MaterialLook => ({
  color,
  pattern,
  opacity,
})
const LOAD = look('#c2410c')
const WATER = look('#2f7fb8')
const CONCRETE = look('#b4b8ba', 1, 'concrete')
const INK = look('#1f2933')

const PATTERN: Partial<Record<SoilType, MaterialLook['pattern']>> = {
  rock: 'concrete',
  gravel: 'gravel',
  fill: 'gravel',
}
const soilLook = (soil: SoilType, color: string): MaterialLook => look(color, 1, PATTERN[soil] ?? 'soil')

const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): BoxPrimitive => ({
  type: 'box',
  center: v((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: v(x1 - x0, y1 - y0, z1 - z0),
})
const rod = (from: Vec3, to: Vec3, radius: number): Primitive => ({ type: 'cylinder', from, to, radius })

/** Layers of a profile with their depth below the surface. */
export function depthsOf(profile: SoilProfile) {
  let top = 0
  return profile.layers.map((layer) => {
    const from = top
    top += layer.thickness
    return { ...layer, from, to: top }
  })
}

const groundOf =
  ({ model, environment }: SceneContext) =>
  (z: number) =>
    -0.3 + Math.tan((environment.site.slope * Math.PI) / 180) * (z - model.params.width / 2)

export const overlays: StageOverlays = (context) => {
  const list: Overlay[] = [
    { id: 'influence', title: 'Зона влияния фундамента', items: influence(context) },
    { id: 'boreholes', title: 'Скважины', items: boreholes(context) },
    { id: 'layers', title: 'Слои этого участка', items: layers(context) },
    { id: 'between', title: 'Отчёт и действительность', items: between(context) },
    { id: 'particles', title: 'Частицы (увеличено, не в масштабе)', items: particles(context) },
    {
      id: 'familiar',
      title: 'Привычные грунты под одинаковым грузом',
      items: columns(context, ['rock', 'gravel', 'sand', 'loam', 'clay']),
    },
    {
      id: 'difficult',
      title: 'Трудные грунты под одинаковым грузом',
      items: columns(context, ['soft-saturated', 'fill', 'organic', 'expansive-clay', 'mixed']),
    },
    { id: 'passport', title: 'Паспорт выбранного грунта', items: passport(context) },
  ]
  return list
}

function influence({ model }: SceneContext): OverlayItem[] {
  const { width: W } = model.params
  const x = CUT_X
  const items: OverlayItem[] = []
  /** Rows of arrows: the deeper, the shorter and the wider apart. */
  ;[
    { y: -0.9, length: 1.3, width: 0.15, spread: 0 },
    { y: -2.7, length: 0.95, width: 0.11, spread: 1.1 },
    { y: -4.2, length: 0.65, width: 0.08, spread: 2.2 },
    { y: -5.5, length: 0.4, width: 0.055, spread: 3.3 },
  ].forEach(({ y, length, width, spread }, row) => {
    for (let i = 0; i < 5; i++) {
      const share = i / 4 - 0.5
      const z = W / 2 + share * (W - 1 + 2 * spread)
      items.push({
        id: `push-${row}-${i}`,
        look: LOAD,
        arrow: { from: v(x, y, z), to: v(x, y - length, z + share * length * 0.7), width },
      })
    }
  })
  return [
    ...items,
    { id: 'strong', label: 'Под плитой давление наибольшее', labelAt: v(x, -1.5, W / 2) },
    { id: 'middle', label: 'Глубже оно расходится', labelAt: v(x, -3.4, W + 0.8) },
    { id: 'weak', label: 'и постепенно слабеет', labelAt: v(x, -5.7, W / 2) },
    { id: 'sides', label: 'Нагружена и земля сбоку', labelAt: v(x, -4.6, -2) },
  ]
}

function boreholes(context: SceneContext): OverlayItem[] {
  const ground = groundOf(context)
  const { length: L, width: W } = context.model.params
  const profile = depthsOf(context.environment.soil)
  const places = [
    [0.8, 0.8],
    [L - 0.8, 0.8],
    [L - 0.8, W - 0.8],
    [0.8, W - 0.8],
  ] as const
  const depth = profile.at(-1)!.to
  const items: OverlayItem[] = profile.map((layer, i) => ({
    id: `core-${i}`,
    look: soilLook(layer.soil, layer.color),
    ...(layer.thickness > 0.5
      ? { label: layer.name.ru, labelAt: v(L - 0.4, ground(0.8) - (layer.from + layer.to) / 2, 0.8) }
      : {}),
    geometry: places.map(([x, z]) =>
      rod(v(x, ground(z) - layer.to, z), v(x, ground(z) - layer.from, z), 0.4),
    ),
  }))
  const [rigX, rigZ] = places[0]
  const y = ground(rigZ)
  items.push(
    {
      id: 'rig',
      look: look('#d9a21b'),
      label: 'Буровая установка',
      labelAt: v(rigX, y + 4.2, rigZ),
      geometry: [
        rod(v(rigX - 0.8, y, rigZ - 0.8), v(rigX, y + 4, rigZ), 0.07),
        rod(v(rigX + 0.8, y, rigZ - 0.8), v(rigX, y + 4, rigZ), 0.07),
        rod(v(rigX, y, rigZ + 1), v(rigX, y + 4, rigZ), 0.07),
        rod(v(rigX, y, rigZ), v(rigX, y + 3.9, rigZ), 0.09),
      ],
    },
    {
      id: 'house',
      look: look('#1f4e79', 0.25),
      label: 'Будущий дом: точки под ним',
      labelAt: v(L / 2, ground(W / 2) + 0.2, W / 2),
      geometry: [
        {
          type: 'gridSolid',
          x0: 0,
          z0: 0,
          x1: L,
          z1: W,
          nx: 1,
          nz: 1,
          top: [0, 0, W, W].map((z) => ground(z) + 0.15),
          bottom: [0, 0, W, W].map((z) => ground(z) + 0.05),
        },
      ],
    },
    {
      id: 'depth',
      dimension: {
        from: v(0, y, 0),
        to: v(0, y - depth, 0),
        text: `${formatNumber(depth, 1)} м`,
      },
    },
  )
  return items
}

/** The model cuts the soil block at some depth: a profile can continue below the picture. */
function visibleDepth(context: SceneContext): number {
  const ground = groundOf(context)
  const depths = context.model.elements
    .filter((element) => element.id.startsWith('nature.soil.'))
    .flatMap((element) => element.geometry)
    .map((body) => (body.type === 'gridSolid' ? ground(body.z0) - body.bottom[0]! : 0))
  return Math.max(0, ...depths) || depthsOf(context.environment.soil).at(-1)!.to
}

function layers(context: SceneContext): OverlayItem[] {
  const ground = groundOf(context)
  const { site, soil } = context.environment
  const x = CUT_X
  const z = 4
  const shown = visibleDepth(context)
  /** The boreholes end here; the block of the model can go deeper. */
  const described = Math.min(shown, depthsOf(soil).at(-1)!.to)
  const items: OverlayItem[] = depthsOf(soil)
    .filter((layer) => layer.from < shown - 0.05)
    .map((layer, i) => ({
      id: `layer-${i}`,
      label: `${layer.name.ru}, ${formatNumber(layer.thickness, 2)} м`,
      labelAt: v(x, ground(z) - (layer.from + Math.min(layer.to, shown)) / 2, z),
    }))
  const wet = Math.max(0, highestGroundwater(site))
  const marker = (id: string, value: number, at: number, label: string): OverlayItem => ({
    id,
    look: WATER,
    label,
    labelAt: v(x, ground(at) - value + 0.7, at),
    arrow: { from: v(x, ground(at) - value + 0.8, at), to: v(x, ground(at) - value, at), width: 0.09 },
  })
  items.push({
    id: 'scale',
    dimension: {
      from: v(x, ground(-6), -6),
      to: v(x, ground(-6) - described, -6),
      text: `${formatNumber(described, 2)} м`,
    },
  })
  if (shown - described > 0.3)
    items.push({
      id: 'unknown',
      label: 'Ниже не исследовано',
      labelAt: v(x, ground(0) - (described + shown) / 2, 0),
    })
  if (wet > shown)
    items.push({
      id: 'deep-water',
      label: `Вода ниже этого разреза: ${formatNumber(wet, 1)} м`,
      labelAt: v(x, ground(11) - shown - 0.4, 11),
    })
  else {
    items.push(marker('wet', wet, 15.5, `Зимой: ${formatNumber(wet, 1)} м`))
    if (site.groundwaterDepth <= shown)
      items.push(
        marker('dry', site.groundwaterDepth, 11, `Вода летом: ${formatNumber(site.groundwaterDepth, 1)} м`),
      )
  }
  return items
}

/** Two vertical panels one above the other: what the report draws and what is really there. */
function between(context: SceneContext): OverlayItem[] {
  const ground = groundOf(context)
  const [x0, x1] = [0, 15]
  const [z0, z1] = [2, 3]
  const base = ground(z1) + 0.6
  const n = 48
  const panel = (y: number, real: boolean): OverlayItem[] => {
    const xs = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n)
    /** Lens of weak soil between the first two boreholes. */
    const lens = (x: number) => (real ? 1.35 * Math.max(0, 1 - ((x - 4.7) / 2.5) ** 2) : 0)
    const rock = (x: number) => 1 + 0.045 * x + (real ? 0.75 * Math.exp(-(((x - 11) / 1.1) ** 2)) : 0)
    const solid = (top: (x: number) => number, bottom: (x: number) => number): GridSolidPrimitive => ({
      type: 'gridSolid',
      x0,
      z0,
      x1,
      z1,
      nx: n,
      nz: 1,
      top: [...xs, ...xs].map((x) => y + top(x)),
      bottom: [...xs, ...xs].map((x) => y + Math.min(bottom(x), top(x) - 0.001)),
    })
    const id = real ? 'real' : 'report'
    const parts: OverlayItem[] = [
      { id: `${id}-rock`, look: soilLook('rock', '#8d8f94'), geometry: [solid(rock, () => 0)] },
      { id: `${id}-clay`, look: soilLook('clay', '#b08a5b'), geometry: [solid((x) => 3.2 - lens(x), rock)] },
      {
        id: `${id}-holes`,
        look: INK,
        geometry: [1.8, 7.5, 13.5].map((x) =>
          box(x - 0.07, y + 0.5, z0 - 0.06, x + 0.07, y + 3.5, z0 - 0.01),
        ),
      },
      {
        id: `${id}-title`,
        label: real ? 'На деле под землёй' : 'Чертёж в отчёте по трём скважинам',
        labelAt: v(7.5, y + 3.9, z0),
      },
    ]
    if (real)
      parts.push(
        {
          id: 'lens',
          look: soilLook('soft-saturated', '#4f6b78'),
          label: 'Линзу слабого грунта не заметили',
          labelAt: v(4.7, y + 2.6, z0),
          geometry: [
            solid(
              () => 3.2,
              (x) => 3.2 - lens(x),
            ),
          ],
        },
        { id: 'peak', label: 'Скала ближе, чем думали', labelAt: v(11, y + 1.9, z0) },
      )
    return parts
  }
  return [...panel(base + 4.7, false), ...panel(base, true)]
}

/** Repeatable scatter: the picture must not change between renders. */
function scatter(count: number, seed: number) {
  let state = seed
  const next = () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
  return Array.from({ length: count }, () => [next(), next(), next()] as const)
}

function particles(context: SceneContext): OverlayItem[] {
  const ground = groundOf(context)
  const [z0, z1] = [1, 3.4]
  const base = Math.max(ground(z0), ground(z1)) + 0.5
  const starts = [-0.2, 3.7, 7.6, 11.5]
  const size = 3.2
  const height = 1.7
  const fillBox = (x: number, radius: number, count: number, seed: number): Primitive[] => {
    const perRow = Math.max(1, Math.floor((size - 0.1) / (radius * 2.05)))
    const deep = Math.max(1, Math.floor((z1 - z0 - 0.1) / (radius * 2.05)))
    const jitter = scatter(count, seed)
    return jitter.map(([a, b, c], i) => {
      const level = Math.floor(i / (perRow * deep))
      return {
        type: 'sphere',
        center: v(
          x +
            0.05 +
            radius +
            (i % perRow) * radius * 2.05 +
            (a - 0.5) * radius * 0.4 +
            (level % 2) * radius * 0.4,
          base + radius + level * radius * 1.7,
          z0 + 0.05 + radius + (Math.floor(i / perRow) % deep) * radius * 2.05 + (b - 0.5) * radius * 0.3,
        ),
        radius: radius * (0.82 + c * 0.3),
      }
    })
  }
  const plates = scatter(150, 77).map(([a, b, c], i): Primitive => ({
    ...box(-0.24, -0.014, -0.17, 0.24, 0.014, 0.17),
    center: v(starts[3]! + 0.35 + a * (size - 0.7), base + 0.03 + i * 0.0105, z0 + 0.3 + b * (z1 - z0 - 0.6)),
    rotY: c * Math.PI,
  }))
  return [
    { id: 'tray', look: CONCRETE, geometry: [box(-0.6, base - 1, z0 - 0.3, 15.1, base, z1 + 0.3)] },
    {
      id: 'gravel',
      look: look('#b3a48c'),
      label: 'Гравий: крупные поры',
      labelAt: v(starts[0]! + size / 2, base + height + 0.3, z0),
      geometry: fillBox(starts[0]!, 0.38, 24, 11),
    },
    {
      id: 'sand',
      look: look('#dcc38a'),
      label: 'Песок: зёрна видны',
      labelAt: v(starts[1]! + size / 2, base + height + 0.3, z0),
      geometry: fillBox(starts[1]!, 0.17, 240, 23),
    },
    {
      id: 'silt',
      look: look('#b08a5b'),
      label: 'Пыль: как мука',
      labelAt: v(starts[2]! + size / 2, base + height + 0.3, z0),
      geometry: fillBox(starts[2]!, 0.115, 660, 31),
    },
    {
      id: 'clay',
      look: look('#a5694a'),
      label: 'Глина: пластинки',
      labelAt: v(starts[3]! + size / 2, base + height + 0.3, z0),
      geometry: plates,
    },
    {
      id: 'fast',
      look: WATER,
      label: 'Вода проходит быстро',
      labelAt: v(starts[0]! + size / 2, base - 0.55, z0 - 0.3),
      arrow: {
        from: v(starts[0]! + size / 2, base + 2.9, z0 - 0.15),
        to: v(starts[0]! + size / 2, base - 0.7, z0 - 0.45),
        width: 0.13,
        flow: true,
      },
    },
    {
      id: 'slow',
      look: WATER,
      label: 'Вода почти стоит',
      labelAt: v(starts[3]! + size / 2, base - 0.55, z0 - 0.3),
      arrow: {
        from: v(starts[3]! + size / 2, base + 2.9, z0 - 0.15),
        to: v(starts[3]! + size / 2, base + 1.75, z0 - 0.15),
        width: 0.13,
        flow: true,
      },
    },
  ]
}

/** Feminine forms for the Russian labels. */
const AMOUNT: Record<Level, string> = { none: 'почти нет', low: 'низкая', medium: 'средняя', high: 'высокая' }

const SINK: Record<Level, number> = { none: 0, low: 0.06, medium: 0.3, high: 0.75 }

/** Real profiles as columns at 1:2. The same block stands on each of them. */
function columns(context: SceneContext, soils: SoilType[]): OverlayItem[] {
  const ground = groundOf(context)
  const [z0, z1] = [1, 3]
  const width = 2.2
  const scale = 0.5
  const top = ground(z1) + 5.6
  return soils.flatMap((id, i): OverlayItem[] => {
    const profile = SOILS.find((item) => item.id === id)!
    const x = -0.2 + i * 3.2
    const sink = SINK[profile.settlement]
    const middle = x + width / 2
    const [b0, b1] = [middle - 0.55, middle + 0.55]
    const items: OverlayItem[] = depthsOf(profile).map((layer, k) => {
      const upper = top - layer.from * scale
      const lower = top - layer.to * scale
      const dent = Math.min(upper, top - sink)
      const zm = (z0 + z1) / 2
      /** The block presses its own hole into the upper layers. */
      const geometry: Primitive[] =
        dent < upper
          ? [
              box(x, lower, z0, b0, upper, z1),
              box(b1, lower, z0, x + width, upper, z1),
              box(b0, lower, zm + 0.55, b1, upper, z1),
              ...(dent > lower + 0.005 ? [box(b0, lower, z0, b1, dent, zm + 0.55)] : []),
            ]
          : [box(x, lower, z0, x + width, upper, z1)]
      return { id: `${id}-${k}`, look: soilLook(layer.soil, layer.color), geometry }
    })
    const foot = top - depthsOf(profile).at(-1)!.to * scale
    items.push({
      id: `${id}-plinth`,
      look: look('#8f9499', 1, 'concrete'),
      geometry: [box(x - 0.1, ground(z0) - 0.5, z0 - 0.1, x + width + 0.1, foot, z1 + 0.1)],
    })
    items.push(
      {
        id: `${id}-block`,
        look: CONCRETE,
        geometry: [box(b0, top - sink, z0 - 0.01, b1, top - sink + 1, (z0 + z1) / 2 + 0.55)],
      },
      {
        id: `${id}-name`,
        label: profile.name.ru.replace(' грунт', ''),
        labelAt: v(middle, top + 1.5 + (i % 2) * 1.2, z0),
      },
    )
    if (profile.heave === 'high')
      items.push({
        id: `${id}-heave`,
        look: LOAD,
        label: 'Намокнет — поднимет',
        labelAt: v(middle, top - 2.3, z0 - 0.2),
        arrow: {
          from: v(x + 0.3, top - 1.9, z0 - 0.15),
          to: v(x + 0.3, top - 0.2, z0 - 0.15),
          width: 0.13,
          flow: true,
        },
      })
    else
      items.push({
        id: `${id}-settlement`,
        label: `Осадка: ${AMOUNT[profile.settlement]}`,
        labelAt: v(middle, top - 2.1 - (i % 2) * 1.3, z0),
      })
    return items
  })
}

/** Four scales of the current profile. More blocks mean a higher level. */
function passport(context: SceneContext): OverlayItem[] {
  const ground = groundOf(context)
  const { soil } = context.environment
  const base = ground(4) + 0.2
  const rows: [string, Level, string][] = [
    ['Несущая способность', soil.bearing, '#4d7c0f'],
    ['Осадка', soil.settlement, '#c2410c'],
    ['Подъём и пучение', soil.heave, '#7e22ce'],
    ['Проницаемость для воды', soil.permeability, '#2f7fb8'],
  ]
  const items: OverlayItem[] = rows.flatMap(([name, level, color], i): OverlayItem[] => {
    const x = 0.6 + i * 3.7
    const count = LEVELS_ORDER.indexOf(level)
    const block = (k: number) => box(x, base + k * 1.25, 2, x + 2.2, base + k * 1.25 + 1.1, 3.4)
    return [
      {
        id: `empty-${i}`,
        look: look('#d6dde2', 0.35),
        geometry: [0, 1, 2].filter((k) => k >= count).map(block),
      },
      ...(count > 0
        ? [{ id: `level-${i}`, look: look(color), geometry: [0, 1, 2].filter((k) => k < count).map(block) }]
        : []),
      { id: `name-${i}`, label: name, labelAt: v(x + 1.1, base + 4.2 + (i % 2) * 0.7, 2) },
      {
        id: `value-${i}`,
        label: level === 'none' ? 'почти нет' : `уровень: ${LEVEL_LABELS[level]}`,
        labelAt: v(x + 1.1, base - 0.75, 1.6),
      },
    ]
  })
  return [
    ...items,
    { id: 'soil', label: `Участок сейчас: ${soil.name.ru.toLowerCase()}`, labelAt: v(7.2, base + 5.7, 2) },
  ]
}
