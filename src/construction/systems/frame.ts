import type { Primitive } from '@/domain/geometry'
import { formatNumber as n } from '@/utils/units'
import type { BuildContext } from '../context'
import { cage, hoopPoints, mesh, RebarSet, type CageLine } from '../elements/rebar'
import { grow, rect, rectArea, subtract } from '../elements/rects'
import { box, cyl, railLoop, slab, v3, volumeOf } from '../elements/shapes'
import { concrete, equipment, formwork, pair } from '../elements/takeoff'
import { SIZE } from '../params'

const TEACHING = 'учебное допущение, не расчёт'

/**
 * Hoops of a column, m. The order of magnitude follows the detailing rules of EN 1998-1 for medium ductility
 * (5.4.3.2.2, 5.6.3) for this section; the column itself is not designed. The frame is shown on its own: masonry
 * that touches a column asks for close hoops along its whole height (5.9).
 */
export const HOOPS = {
  /** Along the lap with the starter bars. */
  lap: { length: 0.8, spacing: 0.075 },
  middle: 0.2,
  /** Below the beam and inside the joint. The length is a minimum: see `columnEndZone`. */
  end: { length: 0.5, spacing: 0.1 },
} as const

/** Stirrups of a beam near its supports and in the middle, m. */
export const STIRRUPS = { first: 0.05, end: { length: 0.5, spacing: 0.1 }, middle: 0.2 } as const

/** Shortest zone of close hoops at the end of a column of this clear height, m: EN 1998-1, 5.4.3.2.2(4). */
export const criticalLength = (clearHeight: number) => Math.max(SIZE.column, 0.45, clearHeight / 6)

/** Zone of close hoops below the beam in the model, m. */
export const columnEndZone = (clearHeight: number) => Math.max(HOOPS.end.length, criticalLength(clearHeight))

/** Hoops on a zone with one at each boundary, not further apart than `spacing`. */
export const hoopCount = (length: number, spacing: number) =>
  Math.max(1, Math.ceil(length / spacing - 1e-6)) + 1

/** Points from `from` to `to`, both included, not further apart than `spacing`. */
function spread(from: number, to: number, spacing: number): number[] {
  const steps = hoopCount(to - from, spacing) - 1
  return Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps)
}

const mm = (metres: number) => n(metres * 1000, 0)

const distinct = (values: number[]) => values.filter((v, i) => i === 0 || v - values[i - 1]! > 1e-6)

/** Heights of the column hoops: the lap, the middle, the upper end and the joint. */
export function columnHoops(beamBottom: number, beamTop: number): number[] {
  const zone = beamBottom - columnEndZone(beamBottom)
  return distinct([
    ...spread(0.05, HOOPS.lap.length, HOOPS.lap.spacing),
    ...spread(HOOPS.lap.length, zone, HOOPS.middle),
    ...spread(zone, beamBottom - 0.01, HOOPS.end.spacing),
    // Between the lower and the upper bars of the beams.
    ...spread(beamBottom + 0.09, beamTop - 0.11, HOOPS.end.spacing),
  ])
}

/** Positions of the stirrups in one clear span. */
export function beamStirrups(u0: number, u1: number): number[] {
  const { first, end, middle } = STIRRUPS
  return distinct([
    ...spread(u0 + first, u0 + end.length, end.spacing),
    ...spread(u0 + end.length, u1 - end.length, middle),
    ...spread(u1 - end.length, u1 - first, end.spacing),
  ])
}

/** Beam lines of the roof: 1..3 along x, A..D along z between them. */
interface Beam {
  id: string
  /** Line of the reinforcement, through all columns. */
  line: CageLine
  /** Concrete below the slab, without overlaps with crossing beams. */
  parts: { u0: number; u1: number }[]
  /** Clear spans between columns: formwork. */
  spans: [number, number][]
}

function beams(ctx: BuildContext): Beam[] {
  const { length: L, width: W, axesX, axesZ } = ctx.plan
  const h = SIZE.beamWidth / 2
  const spans = (axes: number[]) => axes.slice(1).map((a, i): [number, number] => [axes[i]! + h, a - h])
  return [
    ...axesZ.map((z, i): Beam => ({
      id: String(i + 1),
      line: { axis: 'x', u0: 0, u1: L, v0: z - h, v1: z + h },
      parts: [{ u0: 0, u1: L }],
      spans: spans(axesX),
    })),
    ...axesX.map((x, i): Beam => ({
      id: 'ABCD'[i]!,
      line: { axis: 'z', u0: 0, u1: W, v0: x - h, v1: x + h },
      parts: spans(axesZ).map(([u0, u1]) => ({ u0, u1 })),
      spans: spans(axesZ),
    })),
  ]
}

const beamBox = (
  line: CageLine,
  u0: number,
  u1: number,
  y0: number,
  y1: number,
  v0 = line.v0,
  v1 = line.v1,
) => (line.axis === 'x' ? box(u0, y0, v0, u1, y1, v1) : box(v0, y0, u0, v1, y1, u1))

export function buildFrame(ctx: BuildContext): void {
  buildColumns(ctx)
  const list = beams(ctx)
  buildBeams(ctx, list)
  buildRoofSlab(ctx, list)
}

function buildColumns(ctx: BuildContext): void {
  const { add, plan, levels } = ctx
  const top = levels.beamBottom
  const s = SIZE.column
  const t = 0.02
  const forms: Primitive[] = []
  for (const c of plan.columns) {
    const set = new RebarSet()
    for (const [dx, dz] of [
      [-1, -1],
      [0, -1],
      [1, -1],
      [1, 0],
      [1, 1],
      [0, 1],
      [-1, 1],
      [-1, 0],
    ] as const) {
      set.bar(
        16,
        v3(c.x + dx * 0.1, 0, c.z + dz * 0.1),
        v3(c.x + dx * 0.1, levels.roofSlabTop - 0.06, c.z + dz * 0.1),
      )
    }
    const r = grow(c.rect, -0.038)
    columnHoops(top, levels.roofSlabTop).forEach((y, i) => {
      // The hooks go round the corners from hoop to hoop.
      const at = (a: number, b: number, up: number) =>
        v3(i % 2 ? r.u1 - a : r.u0 + a, y + up, i % 4 > 1 ? r.v1 - b : r.v0 + b)
      set.bar(8, ...hoopPoints(at, r.u1 - r.u0, r.v1 - r.v0, 0.008))
    })
    add({
      id: `rebar.column.${c.id}`,
      kind: 'rebar',
      layer: 'rebar',
      ru: `Каркас колонны ${c.id}`,
      en: `Column cage ${c.id}`,
      material: 'rebar-b500',
      description:
        'Продольные стержни держат изгиб от ветра и землетрясения, хомуты не дают им выпучиться. Редкие хомуты — частая причина хрупкого разрушения.',
      geometry: set.primitives,
      addedBy: 'frame.column-rebar',
      takeoff: set.takeoff(4 * s * top),
      facts: {
        ...set.facts(),
        Стержни: `8 Ø16 (${TEACHING})`,
        'Хомуты Ø8': `шаг у выпусков ${mm(HOOPS.lap.spacing)}, в середине ${mm(HOOPS.middle)}, вверху и в узле ${mm(HOOPS.end.spacing)} мм (${TEACHING})`,
      },
    })
    add({
      id: `column.${c.id}`,
      kind: 'column',
      layer: 'frame',
      ru: `Колонна ${c.id}`,
      en: `Column ${c.id}`,
      material: 'ready-mix-concrete',
      description:
        'Передаёт вес крыши на фундамент. Стены между колоннами только заполняют каркас и крышу не держат.',
      geometry: [slab(c.rect, 0, top)],
      addedBy: 'frame.column-pour',
      takeoff: concrete(s * s * top, 'сторона × сторона × высота до балки', {
        Сторона: [s, 'м'],
        Высота: [top, 'м'],
      }),
      facts: {
        Сечение: `${n(s)} × ${n(s)} м (${TEACHING})`,
        Высота: `${n(top)} м`,
        Объём: `${n(s * s * top, 3)} м³`,
      },
    })
    const o = grow(c.rect, t)
    forms.push(
      box(o.u0, 0, o.v0, o.u1, top, c.rect.v0),
      box(o.u0, 0, c.rect.v1, o.u1, top, o.v1),
      box(o.u0, 0, c.rect.v0, c.rect.u0, top, c.rect.v1),
      box(c.rect.u1, 0, c.rect.v0, o.u1, top, c.rect.v1),
    )
    const w = grow(o, 0.05)
    for (const y of [0.35, 1.1, 1.85, top - 0.25]) {
      forms.push(
        box(w.u0, y, w.v0, w.u1, y + 0.08, o.v0),
        box(w.u0, y, o.v1, w.u1, y + 0.08, w.v1),
        box(w.u0, y, o.v0, o.u0, y + 0.08, o.v1),
        box(o.u1, y, o.v0, w.u1, y + 0.08, o.v1),
      )
    }
  }
  const count = plan.columns.length
  add({
    id: 'formwork.columns',
    kind: 'formwork',
    layer: 'formwork',
    ru: 'Опалубка колонн',
    en: 'Column formwork',
    material: 'formwork-plywood',
    description:
      'Щиты с хомутами держат форму колонны. Внизу давление бетона самое большое, там хомуты ставят чаще.',
    geometry: forms,
    addedBy: 'frame.column-formwork',
    removedBy: 'frame.column-strip',
    takeoff: formwork(count * 4 * s * top, 'количество × 4 стороны × ширина × высота', {
      Количество: [count, 'шт'],
      Ширина: [s, 'м'],
      Высота: [top, 'м'],
    }),
  })
}

function buildBeams(ctx: BuildContext, list: Beam[]): void {
  const { add, levels } = ctx
  const y0 = levels.beamBottom
  const y1 = levels.roofSlabBottom
  const drop = y1 - y0
  const t = 0.02
  const forms: Primitive[] = []
  const props: Primitive[] = []
  let sideArea = 0
  let bottomArea = 0
  for (const b of list) {
    const { line } = b
    const length = b.parts.reduce((s, p) => s + p.u1 - p.u0, 0)
    const long = b.line.axis === 'x'
    const set = new RebarSet()
    // Bars run inside the corner bars of the columns. From the top down: the slab mesh, beams 1-3, beams A-D.
    cage(set, { ...line, v0: line.v0 + 0.02, v1: line.v1 - 0.02 }, y0, levels.roofSlabTop, {
      main: 16,
      perFace: 3,
      across: [-0.083, 0.027, 0.083],
      coverTop: long ? 0.055 : 0.073,
      coverBottom: long ? 0.035 : 0.053,
      stirrup: 8,
      spacing: STIRRUPS.middle,
      stirrupsAt: b.spans.flatMap(([u0, u1]) => beamStirrups(u0, u1)),
      hooks: true,
      cover: 0.035,
    })
    add({
      id: `rebar.beam.${b.id}`,
      kind: 'rebar',
      layer: 'rebar',
      ru: `Каркас балки ${b.id}`,
      en: `Beam cage ${b.id}`,
      material: 'rebar-b500',
      description:
        'Внизу пролёта и вверху над колонной балка растянута, поэтому стержни стоят и снизу, и сверху.',
      geometry: set.primitives,
      addedBy: 'frame.beam-rebar',
      takeoff: set.takeoff((line.u1 - line.u0) * SIZE.beamWidth),
      facts: {
        ...set.facts(),
        Стержни: `3 + 3 Ø16 (${TEACHING})`,
        'Хомуты Ø8': `шаг у колонн ${mm(STIRRUPS.end.spacing)}, в середине пролёта ${mm(STIRRUPS.middle)} мм (${TEACHING})`,
      },
    })
    add({
      id: `beam.${b.id}`,
      kind: 'beam',
      layer: 'frame',
      ru: `Балка по оси ${b.id}`,
      en: `Beam on axis ${b.id}`,
      material: 'ready-mix-concrete',
      description: 'Собирает вес плиты и передаёт его колоннам. Балку и плиту бетонируют вместе, без шва.',
      geometry: b.parts.map((p) => beamBox(line, p.u0, p.u1, y0, y1)),
      addedBy: 'slab.pour',
      takeoff: concrete(length * SIZE.beamWidth * drop, 'длина × ширина × высота ниже плиты', {
        Длина: [length, 'м'],
        Ширина: [SIZE.beamWidth, 'м'],
        'Высота ниже плиты': [drop, 'м'],
      }),
      facts: {
        Сечение: `${n(SIZE.beamWidth)} × ${n(SIZE.beamHeight)} м вместе с плитой (${TEACHING})`,
        'Длина в объёме': `${n(length)} м${long ? '' : ', без пересечений с балками 1–3'}`,
      },
    })
    for (const [u0, u1] of b.spans) {
      const m0 = u0 + 0.02
      const m1 = u1 - 0.02
      forms.push(
        beamBox(line, m0, m1, y0 - t, y0),
        beamBox(line, m0, m1, y0 - t, y1 - t, line.v0 - t, line.v0),
        beamBox(line, m0, m1, y0 - t, y1 - t, line.v1, line.v1 + t),
      )
      bottomArea += (u1 - u0) * SIZE.beamWidth
      sideArea += 2 * (u1 - u0) * drop
      const count = Math.ceil((u1 - u0) / 1.1)
      for (let i = 0; i < count; i++) {
        const u = u0 + ((i + 0.5) * (u1 - u0)) / count
        const v = (line.v0 + line.v1) / 2
        const at = (y: number) => (long ? v3(u, y, v) : v3(v, y, u))
        props.push(
          cyl(at(0.012), at(y0 - t - 0.08), 0.03),
          beamBox(line, u - 0.05, u + 0.05, y0 - t - 0.08, y0 - t, line.v0 - 0.12, line.v1 + 0.12),
        )
      }
    }
  }
  add({
    id: 'formwork.beams',
    kind: 'formwork',
    layer: 'formwork',
    ru: 'Опалубка балок',
    en: 'Beam formwork',
    material: 'formwork-plywood',
    description:
      'Короб из дна и двух боковин. Дно снимают последним: оно держит балку, пока бетон не набрал прочность.',
    geometry: forms,
    addedBy: 'frame.beam-formwork',
    removedBy: 'slab.strip',
    takeoff: formwork(bottomArea + sideArea, 'дно + 2 боковины', {
      'Площадь дна': [bottomArea, 'м²'],
      'Площадь боковин': [sideArea, 'м²'],
    }),
  })
  add({
    id: 'props.beams',
    kind: 'formwork',
    layer: 'formwork',
    ru: 'Стойки под балками',
    en: 'Beam props',
    description:
      'Телескопические стойки несут весь вес жидкого бетона. Снять их раньше времени — значит нагрузить слабый бетон.',
    geometry: props,
    addedBy: 'frame.beam-formwork',
    removedBy: 'slab.strip',
    takeoff: [equipment('eq-props', bottomArea, 'площадь дна балок', { Площадь: [bottomArea, 'м²'] })],
    facts: { Стоек: String(props.length / 2), Шаг: 'не больше 1,1 м, учебное значение' },
  })
}

/** Guard of the slab edge from the first step on the deck until the scaffold with its own rail stands. */
function buildEdgeGuard(ctx: BuildContext): void {
  const { add, plan, levels } = ctx
  const { length: L, width: W } = plan
  const y0 = levels.roofSlabBottom
  const y1 = levels.roofSlabTop
  const line = grow(rect(0, 0, L, W), 0.08)
  const parts: Primitive[] = [0.15, 0.6, 1.1].flatMap((h) => railLoop(line, y1 + h))
  const post = (x: number, z: number) => parts.push(cyl(v3(x, y0 - 0.05, z), v3(x, y1 + 1.12, z), 0.025))
  const stops = (a: number, b: number) => {
    const count = Math.ceil((b - a) / 2)
    return Array.from({ length: count + 1 }, (_, i) => a + ((b - a) * i) / count)
  }
  for (const x of stops(line.u0, line.u1)) for (const z of [line.v0, line.v1]) post(x, z)
  for (const z of stops(line.v0, line.v1).slice(1, -1)) for (const x of [line.u0, line.u1]) post(x, z)
  add({
    id: 'slab.edge-guard',
    kind: 'site-object',
    layer: 'formwork',
    ru: 'Временное ограждение края перекрытия',
    en: 'Temporary slab edge guard',
    description:
      'Перила ставят до того, как люди выйдут на настил. Их снимают, когда рядом уже стоят леса со своими перилами.',
    geometry: parts,
    addedBy: 'slab.formwork',
    removedBy: 'walls.scaffold',
    facts: { 'Верх перил': '1,10 м над плитой', Стоимость: 'входит в опалубку перекрытия' },
  })
}

function buildRoofSlab(ctx: BuildContext, list: Beam[]): void {
  const { add, plan, levels } = ctx
  const { length: L, width: W } = plan
  const y0 = levels.roofSlabBottom
  const y1 = levels.roofSlabTop
  const t = 0.02
  const whole = rect(0, 0, L, W)
  const beamRects = list.map(({ line: b }) =>
    b.axis === 'x' ? rect(b.u0, b.v0, b.u1, b.v1) : rect(b.v0, b.u0, b.v1, b.u1),
  )
  const bays = subtract(whole, beamRects)
  const area = bays.reduce((s, r) => s + rectArea(r), 0)
  const forms: Primitive[] = bays.map((r) => slab(r, y0 - t, y0))
  const props: Primitive[] = []
  for (const bay of bays) {
    const r = grow(bay, -0.05)
    const joists = Math.ceil((r.u1 - r.u0) / 0.6)
    for (let i = 0; i <= joists; i++) {
      const x = r.u0 + ((r.u1 - r.u0 - 0.06) * i) / joists
      forms.push(box(x, y0 - t - 0.12, r.v0, x + 0.06, y0 - t, r.v1))
    }
    const nx = Math.ceil((r.u1 - r.u0) / 1.3)
    const nz = Math.ceil((r.v1 - r.v0) / 1.3)
    const under = y0 - t - 0.12
    for (let j = 0; j < nz; j++) {
      const z = r.v0 + ((j + 0.5) * (r.v1 - r.v0)) / nz
      forms.push(box(r.u0, under - 0.12, z - 0.04, r.u1, under, z + 0.04))
      for (let i = 0; i < nx; i++) {
        const x = r.u0 + ((i + 0.5) * (r.u1 - r.u0)) / nx
        props.push(cyl(v3(x, 0.012, z), v3(x, under - 0.12, z), 0.03))
      }
    }
  }
  const edge = 2 * (L + W)
  const rim = y1 + 0.05
  forms.push(
    box(-t, y0 - t, -t, L + t, rim, 0),
    box(-t, y0 - t, W, L + t, rim, W + t),
    box(-t, y0 - t, 0, 0, rim, W),
    box(L, y0 - t, 0, L + t, rim, W),
  )
  const edgeHeight = y1 - y0
  add({
    id: 'formwork.roof-slab',
    kind: 'formwork',
    layer: 'formwork',
    ru: 'Опалубка перекрытия',
    en: 'Roof slab formwork',
    material: 'formwork-plywood',
    description:
      'Настил из фанеры на балках повторяет будущий потолок. Прогиб настила останется в бетоне навсегда.',
    geometry: forms,
    addedBy: 'slab.formwork',
    removedBy: 'slab.strip',
    takeoff: formwork(area + edge * edgeHeight, 'площадь между балками + борт по периметру', {
      'Между балками': [area, 'м²'],
      Периметр: [edge, 'м'],
      'Высота борта': [edgeHeight, 'м'],
    }),
  })
  buildEdgeGuard(ctx)
  add({
    id: 'props.roof-slab',
    kind: 'formwork',
    layer: 'formwork',
    ru: 'Стойки перекрытия',
    en: 'Slab props',
    description:
      'Лес стоек держит плиту до набора прочности. Срок и порядок снятия задаёт инженер по прочности бетона.',
    geometry: props,
    addedBy: 'slab.formwork',
    removedBy: 'slab.strip',
    takeoff: [equipment('eq-props', area, 'площадь между балками', { Площадь: [area, 'м²'] })],
    facts: { Стоек: String(props.length), Шаг: 'не больше 1,3 м, учебное значение' },
  })
  const set = new RebarSet()
  mesh(set, whole, y0 + 0.03, 12, 0.2, 0.05)
  mesh(set, whole, y1 - 0.045, 10, 0.2, 0.05)
  add({
    id: 'rebar.roof-slab',
    kind: 'rebar',
    layer: 'rebar',
    ru: 'Сетки перекрытия',
    en: 'Roof slab meshes',
    material: 'rebar-b500',
    description:
      'Нижняя сетка работает в пролёте, верхняя — над балками. Если верхнюю затоптать при бетонировании, у балок пойдут трещины.',
    geometry: set.primitives,
    addedBy: 'slab.rebar',
    takeoff: set.takeoff(L * W),
    facts: { ...set.facts(), Сетки: `низ Ø12, верх Ø10, шаг 200 мм (${TEACHING})` },
  })
  const volume = L * W * SIZE.roofSlab
  add({
    id: 'roof-slab',
    kind: 'concrete-slab',
    layer: 'slab',
    ru: 'Плита покрытия',
    en: 'Roof slab',
    material: 'ready-mix-concrete',
    description:
      'Потолок дома и основание плоской крыши. Она связывает колонны в одно целое и держит их при землетрясении.',
    geometry: [box(0, y0, 0, L, y1, W)],
    addedBy: 'slab.pour',
    takeoff: concrete(volume, 'длина × ширина × толщина', {
      Длина: [L, 'м'],
      Ширина: [W, 'м'],
      Толщина: [SIZE.roofSlab, 'м'],
    }),
    facts: {
      Толщина: `${n(SIZE.roofSlab)} м (${TEACHING})`,
      Объём: `${n(volume, 1)} м³`,
      'Собственный вес': `около ${n((volume * 2500) / 1000, 0)} т`,
    },
  })
  const cover = [slab(whole, y1 + 0.002, y1 + 0.012)]
  add({
    id: 'roof-slab.curing',
    kind: 'membrane',
    layer: 'slab',
    ru: 'Влажное укрытие перекрытия',
    en: 'Roof slab curing cover',
    material: 'pe-membrane',
    description:
      'Плиту на солнце и ветру поливают и укрывают плёнкой. Без ухода верхний слой высыхает и остаётся слабым.',
    geometry: cover,
    addedBy: 'slab.cure',
    removedBy: 'slab.strip',
    takeoff: pair('pe-membrane', 'work-curing', volumeOf(cover) / 0.01, 'длина × ширина', {
      Длина: [L, 'м'],
      Ширина: [W, 'м'],
    }),
    facts: { Срок: 'около 7 дней, учебное значение' },
  })
}
