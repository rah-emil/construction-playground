import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, OverlayItem, SceneContext, StageOverlays } from '@/domain/education'
import type { BoxPrimitive, Primitive, Vec3 } from '@/domain/geometry'
import { SIZE } from '@/construction'
import { gridSolid } from '@/construction/elements/shapes'
import { formatNumber } from '@/utils/units'
import { getMaterial } from '@/catalog'
import { CUT_X, CUT_Y, CUT_Z } from './cuts'
import { dewPoint, INDOOR, temperatures, wallLayers } from './physics'

const plain = (color: string, opacity?: number): MaterialLook => ({
  color,
  pattern: 'plain',
  ...(opacity === undefined ? {} : { opacity }),
})
const LOAD = plain('#c2410c')
const REACTION = plain('#4d7c0f')
const WIND = plain('#0e7490')
const QUAKE = plain('#7e22ce')
const HEAT = plain('#d9480f')
const SUN = plain('#e0a100')
const WATER = plain('#2f7fb8')
const COLD = plain('#2563a8')
const SQUEEZED = plain('#2563a8')
const STRETCHED = plain('#c0262d')
const WEIGHT = plain('#6b5b4b')
const CONCRETE: MaterialLook = { color: '#b4b8ba', pattern: 'concrete' }
const STEEL: MaterialLook = { color: '#4b6478', pattern: 'metal' }
const REBAR: MaterialLook = { color: '#8a4b2a', pattern: 'metal' }

const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): BoxPrimitive => ({
  type: 'box',
  center: v((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: v(x1 - x0, y1 - y0, z1 - z0),
})
const arrow = (
  id: string,
  look: MaterialLook,
  from: Vec3,
  to: Vec3,
  width: number,
  label?: string,
  labelAt?: Vec3,
  flow = true,
): OverlayItem => ({
  id,
  look,
  arrow: { from, to, width, flow },
  ...(label ? { label } : {}),
  ...(labelAt ? { labelAt } : {}),
})
const degrees = (value: number) => `${formatNumber(value, 1).replace('-', '−')} °C`

export const overlays: StageOverlays = (context) => {
  const { model, environment } = context
  const tan = Math.tan((environment.site.slope * Math.PI) / 180)
  const ground = (z: number) => -0.3 + tan * (z - model.params.width / 2)
  const list: Overlay[] = [
    { id: 'loads', title: 'Нагрузки на дом', items: loads(context) },
    { id: 'specimens', title: 'Четыре способа нагрузить деталь', items: specimens(ground(1)) },
    { id: 'bending', title: 'Изгиб балки (прогиб увеличен)', items: bending(ground) },
    { id: 'heat', title: 'Пути тепла', items: heat(context) },
    { id: 'wall-profile', title: 'Температура внутри стены', items: wallProfile(context) },
    { id: 'water', title: 'Четыре дороги воды', items: water(context) },
    { id: 'layers', title: 'Слои пола и крыши (раздвинуты)', items: layers(context, ground(0)) },
    { id: 'air', title: 'Движение воздуха', items: air(context) },
    { id: 'dew-point', title: 'Где выпадет конденсат', items: condensation(context) },
  ]
  return list
}

function loads({ model, environment }: SceneContext): OverlayItem[] {
  const { width: W, storeyHeight: H } = model.params
  const x = CUT_X
  const items = [1.6, W / 2, W - 1.6].map((z, i) =>
    arrow(`weight-${i}`, LOAD, v(x, H + 2, z), v(x, H + 0.5, z), 0.13, i === 0 ? 'Вес крыши' : undefined),
  )
  items.push(
    arrow('people', LOAD, v(x, 1.7, 2.6), v(x, 0.25, 2.6), 0.09, 'Люди и мебель'),
    arrow('wind', WIND, v(x, 2, -4.2), v(x, 2, -0.35), 0.16, 'Ветер давит', v(x, 2, -3.2)),
    arrow('suction', WIND, v(x, 2, W + 0.35), v(x, 2, W + 2.6), 0.12, 'и тянет', v(x, 2, W + 1.8)),
    arrow('quake-a', QUAKE, v(x, -1.9, 1), v(x, -1.9, -1.6), 0.13),
    arrow(
      'quake-b',
      QUAKE,
      v(x, -1.9, 1.2),
      v(x, -1.9, 3.8),
      0.13,
      'Толчок: грунт уходит вбок',
      v(x, -1.9, 1.1),
    ),
    ...[W * 0.55, W * 0.75, W * 0.95].map((z, i) =>
      arrow(
        `reaction-${i}`,
        REACTION,
        v(x, -2.1, z),
        v(x, -0.75, z),
        0.1,
        i === 1 ? 'Отпор грунта' : undefined,
        undefined,
        false,
      ),
    ),
  )
  if (environment.climate.snow !== 'none')
    items.push(arrow('snow', COLD, v(x, H + 2, W * 0.33), v(x, H + 0.5, W * 0.33), 0.1, 'Снег'))
  return items
}

/** Column, rod, sliding blocks and a slender post on the empty plot. */
function specimens(ground: number): OverlayItem[] {
  const y = ground + 1
  const h = 2.4
  const z = 1
  const bent = Array.from({ length: 13 }, (_, i) =>
    v(11 + 0.45 * Math.sin((Math.PI * i) / 12), y + (h * i) / 12, z),
  )
  return [
    { id: 'base', geometry: [box(0.6, ground - 0.4, 0.2, 12.4, ground + 0.35, 1.8)], look: CONCRETE },
    { id: 'pressed', geometry: [box(1.65, y, z - 0.35, 2.35, y + h, z + 0.35)], look: CONCRETE },
    arrow(
      'pressed-top',
      SQUEEZED,
      v(2, y + h + 1.1, z),
      v(2, y + h + 0.05, z),
      0.16,
      'Сжатие',
      v(2, y + h + 1.1, z),
    ),
    arrow(
      'pressed-bottom',
      SQUEEZED,
      v(2, ground + 0.36, z),
      v(2, y - 0.02, z),
      0.16,
      undefined,
      undefined,
      false,
    ),
    {
      id: 'pulled',
      geometry: [{ type: 'cylinder', from: v(5, y, z), to: v(5, y + h, z), radius: 0.08 }],
      look: STEEL,
    },
    arrow(
      'pulled-top',
      STRETCHED,
      v(5, y + h, z),
      v(5, y + h + 1.1, z),
      0.16,
      'Растяжение',
      v(5, y + h + 1.1, z),
    ),
    arrow('pulled-bottom', STRETCHED, v(5, y, z), v(5, ground + 0.36, z), 0.16, undefined, undefined, false),
    {
      id: 'sheared',
      label: 'Сдвиг',
      labelAt: v(8, y + 2.15, z),
      geometry: [
        box(7.35, y - 0.35, z - 0.4, 8.35, y + 0.6, z + 0.4),
        box(7.65, y + 0.62, z - 0.4, 8.65, y + 1.6, z + 0.4),
      ],
      look: CONCRETE,
    },
    arrow('shear-top', LOAD, v(6.5, y + 1.1, z - 0.5), v(7.6, y + 1.1, z - 0.5), 0.14),
    arrow('shear-bottom', LOAD, v(9.5, y + 0.1, z - 0.5), v(8.4, y + 0.1, z - 0.5), 0.14),
    { id: 'slender', geometry: [{ type: 'tube', points: bent, radius: 0.05 }], look: STEEL },
    arrow(
      'slender-top',
      SQUEEZED,
      v(11, y + h + 1.1, z),
      v(11, y + h + 0.05, z),
      0.12,
      'Тонкую стойку выгибает',
      v(11, y + h + 1.1, z),
    ),
    arrow(
      'slender-bottom',
      SQUEEZED,
      v(11, ground + 0.36, z),
      v(11, y - 0.02, z),
      0.12,
      undefined,
      undefined,
      false,
    ),
  ]
}

/** Crack line: sideways steps as parts of its height, so that it looks torn and not drawn with a ruler. */
const JAGGED = [0, 0.05, -0.04, 0.04, -0.03, 0.03, 0]

/**
 * Two equal beams on columns under equal weights, sagging exaggerated. Near: plain concrete at the moment it breaks.
 * Far: reinforced, with thin bending cracks; part of its front is left out to show the cage.
 */
function bending(ground: (z: number) => number): OverlayItem[] {
  const [x0, x1, middle] = [4.3, 9.7, 7]
  const [height, depth, column] = [0.64, 0.5, 0.45]
  const inner = x0 + column
  const half = middle - inner

  /** Columns, weight and arrows. `line` = underside of the beam. */
  const around = (
    id: string,
    z0: number,
    base: number,
    line: (x: number) => number,
    labels: boolean,
  ): OverlayItem[] => {
    const z = z0 + depth / 2
    const top = line(middle - 0.35) + height
    const face = z0 - 0.07
    const along = (from: number, to: number, level: number) =>
      [
        v(middle + from, line(middle + from) + level, face),
        v(middle + to, line(middle + to) + level, face),
      ] as const
    const pair = (
      name: string,
      look: MaterialLook,
      from: number,
      to: number,
      level: number,
      rise: number,
      label: string,
    ) =>
      [-1, 1].map((side) => {
        const [a, b] = along(side * from, side * to, level)
        const named = labels && side > 0
        return {
          ...arrow(`${id}-${name}-${side}`, look, a, b, 0.07),
          ...(named ? { label, labelAt: v(a.x + 0.3, a.y + rise, a.z), pointTo: a } : {}),
        }
      })
    return [
      {
        id: `${id}-columns`,
        look: CONCRETE,
        part: {
          name: { ru: 'Колонна', en: 'Column' },
          description:
            'Держит конец балки и передаёт вес вниз. Сама колонна от этого груза в основном сжата.',
          material: { id: 'ready-mix-concrete' },
        },
        geometry: [x0, x1 - column].map((x) => box(x, ground(z0) - 0.4, z0, x + column, base, z0 + depth)),
      },
      {
        id: `${id}-weight`,
        look: WEIGHT,
        part: {
          name: { ru: 'Груз', en: 'Load' },
          description:
            'Одинаковый на обеих балках. Он давит на середину, поэтому там балку гнёт сильнее всего.',
          material: { text: 'Условный груз, вес не задан.' },
        },
        geometry: [box(middle - 0.35, top, z0 + 0.03, middle + 0.35, top + 0.5, z0 + depth - 0.03)],
      },
      arrow(`${id}-load`, LOAD, v(middle, top + 1.15, z), v(middle, top + 0.55, z), 0.12),
      ...pair('squeezed', SQUEEZED, 1.5, 0.5, height - 0.07, 0.55, 'Верх сжат'),
      ...pair('stretched', STRETCHED, 0.6, 1.6, -0.1, -0.4, 'Низ растянут'),
    ]
  }

  const plainBeam = (z0: number): OverlayItem[] => {
    const base = ground(z0) + 1.2
    const sag = 0.3
    const line = (x: number) => base - sag * (1 - Math.abs(x - middle) / half)
    const top = (x: number) => line(x) + height
    // Two straight halves still touch at the top. Turned by sag / half, they part at the bottom by this much each.
    const gap = (height * sag) / half
    // The two edges step at different heights: the crack wanders instead of being a neat wedge.
    const torn = (steps: number[]) => (x: number) =>
      line(x) + height * steps[Math.round((1 - Math.abs(x - middle) / gap) * (steps.length - 1))]!
    return [
      {
        id: 'plain-beam',
        look: CONCRETE,
        part: {
          name: { ru: 'Балка без арматуры', en: 'Plain concrete beam' },
          description:
            'Показана в момент разрушения. Низ не выдержал растяжения, трещина пошла вверх, и держать половины вместе нечему.',
          material: { id: 'ready-mix-concrete' },
          facts: { Арматура: 'нет' },
        },
        label: 'Без арматуры',
        labelAt: v(x0 + 0.5, top(x0 + 0.5) + 0.45, z0),
        pointTo: v(x0 + 0.5, top(x0 + 0.5), z0),
        geometry: [
          gridSolid({ u0: x0, u1: middle - gap, v0: z0, v1: z0 + depth }, 1, 1, top, line),
          gridSolid(
            { u0: middle - gap, u1: middle, v0: z0, v1: z0 + depth },
            7,
            1,
            top,
            torn([0, 0.05, 0.3, 0.36, 0.42, 0.7, 0.76, 0.96]),
          ),
          gridSolid(
            { u0: middle, u1: middle + gap, v0: z0, v1: z0 + depth },
            7,
            1,
            top,
            torn([0, 0.18, 0.22, 0.27, 0.55, 0.6, 0.86, 0.96]),
          ),
          gridSolid({ u0: middle + gap, u1: x1, v0: z0, v1: z0 + depth }, 1, 1, top, line),
        ],
      },
      ...around('plain', z0, base, line, true),
    ]
  }

  const reinforcedBeam = (z0: number): OverlayItem[] => {
    const base = ground(z0) + 1.2
    const sag = 0.16
    const line = (x: number) => base - sag * (1 - ((x - middle) / half) ** 2)
    const top = (x: number) => line(x) + height
    const cut = { from: middle + 0.3, to: x1 - column - 0.25, depth: 0.16 }
    const slab = (u0: number, u1: number, v0: number, v1: number) =>
      gridSolid({ u0, u1, v0, v1 }, Math.ceil((u1 - u0) / 0.3), 1, top, line)
    const bar = (level: number, z: number, radius: number): Primitive => ({
      type: 'tube',
      radius,
      points: Array.from({ length: 25 }, (_, i) => {
        const x = x0 + 0.05 + ((x1 - x0 - 0.1) * i) / 24
        return v(x, line(x) + level, z)
      }),
    })
    const [front, back] = [z0 + 0.08, z0 + depth - 0.08]
    const stirrup = (x: number): Primitive => {
      const [low, high] = [line(x) + 0.039, top(x) - 0.044]
      const [near, far] = [front - 0.046, back + 0.046]
      return {
        type: 'tube',
        radius: 0.011,
        points: [v(x, low, near), v(x, high, near), v(x, high, far), v(x, low, far), v(x, low, near)],
      }
    }
    /** Starts at the bottom edge, is widest there, closes below the squeezed top and leans towards the weight. */
    const crack = (offset: number, tall: number): Primitive[] => {
      const x = middle + offset
      const z = x > cut.from && x < cut.to ? z0 + cut.depth : z0
      const lean = -Math.sign(offset) * Math.max(0, Math.abs(offset) - 0.8) * 0.12
      const last = JAGGED.length - 1
      const point = (i: number) => {
        const t = i / last
        return v(x + lean * t * t + JAGGED[i]! * tall, line(x) + tall * t, z)
      }
      const radius = (i: number) => 0.003 + 0.013 * (1 - i / last)
      return [
        { type: 'cylinder', from: v(x, line(x), z), to: v(x, line(x), z0 + depth), radius: radius(0) },
        ...JAGGED.slice(1).map((_, i): Primitive => ({
          type: 'cylinder',
          from: point(i),
          to: point(i + 1),
          radius: radius(i),
          radiusTo: radius(i + 1),
        })),
      ]
    }
    return [
      {
        id: 'reinforced-beam',
        look: CONCRETE,
        part: {
          name: { ru: 'Балка с арматурой', en: 'Reinforced concrete beam' },
          description:
            'Низ тоже растянут и трескается, но стержни проходят сквозь трещины и не дают им широко раскрыться. Балка прогнулась и держит груз.',
          material: { id: 'ready-mix-concrete' },
          facts: { 'На образце': 'справа спереди бетон не нарисован, чтобы была видна сталь' },
        },
        label: 'С арматурой',
        labelAt: v(x1 - 0.5, top(x1 - 0.5) + 0.45, z0),
        pointTo: v(x1 - 0.5, top(x1 - 0.5), z0),
        geometry: [
          slab(x0, x1, z0 + cut.depth, z0 + depth),
          slab(x0, cut.from, z0, z0 + cut.depth),
          slab(cut.to, x1, z0, z0 + cut.depth),
        ],
      },
      {
        id: 'reinforced-bars',
        look: REBAR,
        part: {
          name: { ru: 'Рабочая арматура', en: 'Main reinforcement' },
          description:
            'Стальные стержни у нижней грани, там, где балка растянута. В месте трещины растяжение несут они, а не бетон.',
          material: { id: 'rebar-b500' },
        },
        label: 'Сталь внизу',
        labelAt: v(x1 + 0.35, line(cut.to) - 0.55, front),
        pointTo: v(cut.to - 0.08, line(cut.to - 0.08) + 0.085, front),
        geometry: [front, z0 + depth / 2, back].map((z) => bar(0.085, z, 0.034)),
      },
      {
        id: 'reinforced-cage',
        look: REBAR,
        part: {
          name: { ru: 'Хомуты и верхние стержни', en: 'Stirrups and top bars' },
          description:
            'Хомуты охватывают стержни и сдерживают косые трещины у опор. Тонкие стержни сверху — часть того же каркаса.',
          material: { id: 'rebar-b500' },
        },
        geometry: [
          ...[front, back].map((z) => bar(height - 0.07, z, 0.014)),
          ...Array.from({ length: 18 }, (_, i) => stirrup(x0 + 0.15 + i * 0.3)),
        ],
      },
      {
        id: 'reinforced-cracks',
        look: plain('#1f2428'),
        label: 'Тонкие трещины',
        labelAt: v(middle - 1.75, top(middle - 1.75) + 0.45, z0),
        pointTo: v(middle - 1.11, line(middle - 1.11) + 0.32, z0),
        geometry: [
          [-1.75, 0.2],
          [-1.15, 0.31],
          [-0.6, 0.4],
          [0.02, 0.43],
          [0.62, 0.39],
          [1.2, 0.32],
          [1.78, 0.2],
        ].flatMap(([offset, tall]) => crack(offset!, tall!)),
      },
      ...around('reinforced', z0, base, line, false),
    ]
  }
  return [...plainBeam(-1.4), ...reinforcedBeam(3)]
}

function heat({ model, environment }: SceneContext): OverlayItem[] {
  const { width: W, storeyHeight: H } = model.params
  const x = CUT_X
  const winter = environment.climate.minTemperature < INDOOR.temperature - 2
  const look = winter ? HEAT : SUN
  /** `a` is indoors, `b` outdoors. */
  const pass = (id: string, a: Vec3, b: Vec3, width: number, label: string, labelAt: Vec3) =>
    winter ? arrow(id, look, a, b, width, label, labelAt) : arrow(id, look, b, a, width, label, labelAt)
  return [
    pass('roof', v(x, 2.3, 4), v(x, H + 1.8, 4), 0.16, 'Через крышу', v(x, H + 1.6, 4)),
    pass('wall', v(x, 1.1, W - 0.9), v(x, 1.1, W + 1.5), 0.11, 'Через стену', v(x, 1.1, W + 1.2)),
    pass(
      'bridge',
      v(x, H - 0.25, W - 0.9),
      v(x, H - 0.25, W + 1.7),
      0.2,
      'Через балку: мостик холода',
      v(x, H - 0.25, W + 1),
    ),
    pass('floor', v(x, 0.5, 6.8), v(x, -1.3, 6.8), 0.09, 'В грунт', v(x, -1.1, 6.8)),
    arrow('sun', SUN, v(x, 4.4, -4.2), v(x, 0.35, 1.7), 0.16, 'Солнце сквозь стекло', v(x, 3.5, -2.9)),
    {
      id: 'season',
      label: winter ? 'Зимой тепло уходит наружу' : 'Снаружи теплее: тепло идёт внутрь',
      labelAt: v(x, 1.5, 4.2),
    },
  ]
}

const columnAxis = (length: number) => SIZE.column / 2 + (length - SIZE.column) / 3

/** Chain of arrows from the room to the street: the further to the right, the warmer. */
function wallProfile({ model, environment }: SceneContext): OverlayItem[] {
  const { params } = model
  const layers = wallLayers(params, 'masonry')
  const inside = INDOOR.temperature
  const outside = environment.climate.minTemperature
  const { borders } = temperatures(layers, inside, outside)
  const left = columnAxis(params.length) + 0.28
  const y = CUT_Y + 0.015
  const place = (temperature: number, z: number) =>
    v(left + (0.62 * (temperature - outside)) / (inside - outside || 1), y, z)
  let z = SIZE.wall
  const depths = [z, ...layers.map((layer) => (z -= layer.thickness))]
  const points = [
    place(inside, SIZE.wall + 0.3),
    ...borders.map((temperature, i) => place(temperature, depths[i]!)),
    place(outside, z - 0.22),
  ]
  const items: OverlayItem[] = points
    .slice(1)
    .map((point, i) => arrow(`step-${i}`, HEAT, points[i]!, point, 0.012, undefined, undefined, false))
  items.push(
    { id: 'inside', label: `Комната ${degrees(inside)}`, labelAt: points[0]! },
    { id: 'inner-face', label: `Поверхность ${degrees(borders[0]!)}`, labelAt: points[1]! },
    { id: 'outside', label: `Улица ${degrees(outside)}`, labelAt: points.at(-1)! },
  )
  if (layers.length > 1)
    items.push({ id: 'behind', label: `За утеплителем ${degrees(borders[1]!)}`, labelAt: points[2]! })
  layers.forEach((layer, i) =>
    items.push({
      id: `size-${i}`,
      dimension: {
        from: v(left + 0.78, y, depths[i]!),
        to: v(left + 0.78, y, depths[i + 1]!),
        text: `${layer.name} ${Math.round(layer.thickness * 1000)} мм`,
      },
    }),
  )
  return items
}

function condensation({ model, environment }: SceneContext): OverlayItem[] {
  const { params } = model
  const outside = environment.climate.minTemperature
  const surface = (core: 'masonry' | 'column') =>
    temperatures(wallLayers(params, core), INDOOR.temperature, outside)
  const wall = surface('masonry')
  const column = surface('column')
  const dew = dewPoint(INDOOR.temperature, INDOOR.humidity)
  const axis = columnAxis(params.length)
  const y = CUT_Y + 0.02
  const items: OverlayItem[] = [
    arrow(
      'column-flow',
      HEAT,
      v(axis, y, 0.62),
      v(axis, y, -0.3),
      0.045,
      `Колонна: ${degrees(column.borders[0]!)}`,
      v(axis, y - 0.1, 0.33),
    ),
    arrow(
      'wall-flow',
      HEAT,
      v(axis + 0.5, y, 0.6),
      v(axis + 0.5, y, -0.3),
      0.045 * Math.max(0.3, wall.u / column.u),
      `Кладка: ${degrees(wall.borders[0]!)}`,
      v(axis + 0.5, y - 0.1, 0.28),
    ),
    {
      id: 'dew',
      label: `Точка росы: ${degrees(dew)}`,
      labelAt: v(axis + 0.25, 1, 0.75),
    },
  ]
  const drops = (from: number, to: number, face: number): Primitive[] => {
    const list: Primitive[] = []
    const columns = Math.round((to - from) / 0.05)
    for (let i = 0; i < columns; i++)
      for (let j = 0; j < 9; j++)
        list.push({
          type: 'sphere',
          center: v(from + 0.025 + i * 0.05 + (j % 2) * 0.02, CUT_Y - 0.05 - j * 0.07, face),
          radius: 0.009 + ((i + j) % 3) * 0.003,
        })
    return list
  }
  const wet = [
    ...(column.borders[0]! < dew ? drops(axis - 0.14, axis + 0.16, SIZE.column + 0.02) : []),
    ...(wall.borders[0]! < dew ? drops(axis + 0.2, axis + 0.8, SIZE.wall + 0.02) : []),
  ]
  items.push(
    wet.length
      ? {
          id: 'drops',
          look: WATER,
          geometry: wet,
          label: 'Здесь осядет вода',
          labelAt: v(axis - 0.1, CUT_Y - 0.35, 0.34),
        }
      : {
          id: 'dry',
          label: 'Обе поверхности теплее точки росы: сухо',
          labelAt: v(axis - 0.1, CUT_Y - 0.35, 0.34),
        },
  )
  return items
}

function water({ model }: SceneContext): OverlayItem[] {
  const { storeyHeight: H } = model.params
  const x = CUT_X
  return [
    arrow(
      'rain-roof',
      WATER,
      v(x, H + 2.6, 1.6),
      v(x, H + 0.4, 1.6),
      0.1,
      '1. Дождь на крышу',
      v(x, H + 2.2, 1.6),
    ),
    arrow(
      'rain-wall',
      WATER,
      v(x, H + 1, -3),
      v(x, 2.5, -0.3),
      0.1,
      '2. Дождь с ветром бьёт в стык',
      v(x, 3.5, -1.6),
    ),
    ...[0.6, 1.6, 2.6].map((z, i) =>
      arrow(
        `capillary-${i}`,
        WATER,
        v(x, -2, z),
        v(x, -0.75, z),
        0.07,
        i === 2 ? '3. Капилляры снизу' : undefined,
        v(x, -1.8, 2.6),
      ),
    ),
    arrow(
      'vapour',
      plain('#7aa7c7'),
      v(x, 1.4, 3.6),
      v(x, 2.75, 3.6),
      0.07,
      '4. Пар из комнаты',
      v(x, 1.6, 3.6),
    ),
    arrow('vapour-leak', plain('#7aa7c7'), v(x, 1.9, 1.2), v(x, 2.5, -0.5), 0.05),
  ]
}

interface StackLayer {
  id: string
  label: string
  /** Real thickness, m. Absent: only the name is shown. */
  thickness?: number
  varies?: boolean
  level: number
  description: string
  material: string
}

/** Floor of a bathroom and the roof pulled apart. Order and thickness come from the house, drawn sizes do not. */
function layers({ model }: SceneContext, ground: number): OverlayItem[] {
  const pitch = 0.56
  const width = 2.1
  const [front, back] = [0, 1.5]
  const base = ground + 1.15

  /** A layer of the house: lowest point of its first body and its thickness. */
  const read = (id: string, label: string): StackLayer[] => {
    const element = model.elements.find((item) => item.id === id)
    const body = element?.geometry[0]
    if (!element?.materialId || !body) return []
    const common = { id, label, description: element.description, material: element.materialId }
    if (body.type === 'box')
      return [{ ...common, level: body.center.y - body.size.y / 2, thickness: body.size.y }]
    if (body.type !== 'gridSolid') return []
    const sizes = body.top.map((top, i) => top - body.bottom[i]!)
    const thickness = Math.min(...sizes)
    return [
      {
        ...common,
        level: Math.min(...body.bottom),
        thickness,
        varies: Math.max(...sizes) - thickness > 0.001,
      },
    ]
  }

  const draw = (stack: string, x: number, list: StackLayer[]) => {
    const sorted = [...list].sort((a, b) => a.level - b.level)
    const x1 = x + width
    const bottomOf = (id: string) => base + pitch * sorted.findIndex((layer) => layer.id === id)
    const heightOf = (layer: StackLayer) => Math.min(0.3, Math.max(0.07, (layer.thickness ?? 0) * 2.4))
    const items = sorted.map((layer, i): OverlayItem => {
      const y = base + pitch * i
      const h = heightOf(layer)
      const size =
        layer.varies || layer.thickness === undefined || layer.thickness < 0.0095
          ? ''
          : `, ${formatNumber(layer.thickness * 1000, 0)} мм`
      // The screed stops short of the edge, so that the pipes come out of it.
      const end = layer.id.startsWith('screed.') ? x1 - 0.7 : x1
      return {
        id: `${stack}-${layer.id}`,
        label: `${i + 1}. ${layer.label}${size}`,
        labelAt: v(x1 + 1.3, y + h / 2, front),
        pointTo: v(end, y + h / 2, front),
        geometry: [box(x, y, front, end, y + h, back)],
        look: getMaterial(layer.material)?.look ?? CONCRETE,
        part: {
          name: getMaterial(layer.material)?.name ?? { ru: layer.label, en: layer.label },
          description: layer.description,
          material: { id: layer.material },
          ...(size ? { facts: { 'Толщина в доме': size.slice(2) } } : {}),
          ...(layer.varies ? { facts: { 'Толщина в доме': 'разная, растёт от воронки' } } : {}),
          copyOfHouse: true,
        },
      }
    })
    return { items, bottomOf, x1 }
  }

  const insulation = read('heating.insulation', 'Утеплитель EPS')
  const film: StackLayer[] = insulation.map((layer) => ({
    id: 'film',
    label: 'Плёнка',
    level: layer.level + (layer.thickness ?? 0) - 0.0005,
    description:
      'Не пускает воду свежей стяжки в плиты и их стыки. В доме она тоньше миллиметра, поэтому отдельно не нарисована.',
    material: 'pe-membrane',
  }))
  const floor = draw('floor', 3.9, [
    ...read('foundation.gravel', 'Щебень'),
    ...read('foundation.blinding', 'Подготовка'),
    ...read('foundation.membrane', 'Мембрана'),
    ...read('foundation.slab', 'Плита'),
    ...insulation,
    ...film,
    ...read('screed.bathroom-1', 'Стяжка с трубами'),
    ...read('wet-seal.bathroom-1', 'Гидроизоляция санузла'),
    ...read('floor.bathroom-1', 'Плитка'),
  ])
  const roof = draw('roof', 9.2, [
    ...read('roof-slab', 'Плита'),
    ...read('roof.falls', 'Стяжка с уклоном'),
    ...read('roof.vapour', 'Пароизоляция'),
    ...read('roof.insulation', 'Утеплитель XPS'),
    ...read('roof.membrane', 'Ковёр'),
    ...read('roof.gravel', 'Гравий'),
  ])
  const pipeY = floor.bottomOf('screed.bathroom-1') + 0.05
  const near = front - 0.14
  const top = base + pitch * 6
  return [
    ...floor.items,
    ...roof.items,
    {
      id: 'pipes',
      look: getMaterial('underfloor-pipe')?.look ?? STEEL,
      geometry: [0.25, 0.6, 0.95, 1.3].map((z): Primitive => ({
        type: 'cylinder',
        from: v(floor.x1 - 0.75, pipeY, z),
        to: v(floor.x1, pipeY, z),
        radius: 0.045,
      })),
      part: {
        name: { ru: 'Труба тёплого пола', en: 'Underfloor heating pipe' },
        description:
          'По ней идёт вода 30–40 °C. Это не электрический кабель. Труба лежит в стяжке, а не в плите.',
        material: { id: 'underfloor-pipe' },
        copyOfHouse: true,
      },
    },
    arrow(
      'damp',
      WATER,
      v(4.2, base - 0.85, near),
      v(4.2, floor.bottomOf('foundation.membrane') - 0.03, near),
      0.07,
      'Влага из грунта',
      v(4.2, base - 0.6, near),
    ),
    arrow(
      'rain',
      WATER,
      v(9.5, top + 1, near),
      v(9.5, roof.bottomOf('roof.membrane') + 0.1, near),
      0.07,
      'Дождь',
      v(9.5, top + 0.8, near),
    ),
    arrow(
      'steam',
      plain('#7aa7c7'),
      v(9.5, base - 0.85, near),
      v(9.5, roof.bottomOf('roof.vapour') - 0.03, near),
      0.06,
      'Пар из комнат',
      v(9.5, base - 0.6, near),
    ),
    { id: 'floor-title', label: 'ПОЛ', labelAt: v(4.9, base + pitch * 8 + 0.45, front) },
    { id: 'roof-title', label: 'КРЫША', labelAt: v(10.6, base + pitch * 5 + 0.5, front) },
  ]
}

function air({ model }: SceneContext): OverlayItem[] {
  const { length: L, storeyHeight: H } = model.params
  const z = CUT_Z
  return [
    arrow('wind', WIND, v(-5.5, 1.6, z), v(-0.4, 1.6, z), 0.2, 'Ветер давит', v(-1.6, 2.3, z)),
    arrow(
      'lee',
      WIND,
      v(L + 0.4, 1.6, z),
      v(L + 3.6, 1.6, z),
      0.16,
      'С другой стороны тянет',
      v(L + 2, 1.6, z),
    ),
    ...[2.5, 7.5, 12.5].map((x, i) =>
      arrow(
        `lift-${i}`,
        WIND,
        v(x, H + 0.6, z),
        v(x, H + 2.6, z),
        0.14,
        i === 1 ? 'Крышу отрывает вверх' : undefined,
        v(x, H + 2.4, z),
      ),
    ),
    arrow('in', COLD, v(-1.6, 0.35, z), v(2.2, 0.35, z), 0.1, 'Холодный входит внизу', v(1.4, 0.35, z)),
    arrow('up', HEAT, v(6, 0.5, z), v(6, 2.5, z), 0.1, 'Тёплый поднимается', v(6, 1.5, z)),
    arrow(
      'out',
      HEAT,
      v(L - 2.5, 2.45, z),
      v(L + 1.2, 2.45, z),
      0.1,
      'и выходит вверху',
      v(L - 1.8, 2.45, z),
    ),
  ]
}
