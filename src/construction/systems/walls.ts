import type { BoxPrimitive, Primitive } from '@/domain/geometry'
import type { MaterialId } from '@/catalog/ids'
import type { TakeoffLine } from '@/domain/estimate'
import { BLOCK_FORMATS, CONSUMPTION } from '@/catalog/units'
import { formatNumber as n } from '@/utils/units'
import type { BuildContext } from '../context'
import { grow, rect, rectArea, subtract, type Rect } from '../elements/rects'
import { box, cyl, v3 } from '../elements/shapes'
import { byRate, equipment, material, pair, work, type Inputs } from '../elements/takeoff'
import { SIZE } from '../params'
import {
  externalOpenings,
  facingBox,
  facingPoint,
  type Opening,
  type PartitionWall,
  type Side,
} from '../plan'

export const WALL_BLOCK = {
  'hollow-clay': { id: 'hollow-clay-block', course: 0.21, ru: 'керамический блок' },
  aac: { id: 'aac-block', course: 0.252, ru: 'газобетон' },
  'concrete-block': { id: 'concrete-block', course: 0.2, ru: 'бетонный блок' },
} as const

const DPC = 0.004

/** Blocks, mortar and masonry work for a net wall area. */
export function masonry(
  ctx: BuildContext,
  area: number,
  thickness: number,
  formula: string,
  inputs: Inputs,
): TakeoffLine[] {
  const block = WALL_BLOCK[ctx.params.wallBlock]
  const format = BLOCK_FORMATS[block.id]
  const share = thickness / format.thickness
  const aac = block.id === 'aac-block'
  const binder: MaterialId = aac ? 'thin-bed-adhesive' : 'masonry-mortar'
  return [
    material(block.id, area * format.perM2 * share, `${formula} × блоков на 1 м² × толщина ÷ толщина блока`, {
      ...inputs,
      'Блоков на 1 м²': [format.perM2, 'шт'],
      'Доля толщины': [share, ''],
    }),
    byRate(
      binder,
      area,
      (aac ? CONSUMPTION.thinBedAdhesivePerM2 : CONSUMPTION.masonryMortarPerM2) * share,
      'Площадь',
    ),
    work('work-masonry', area, formula, inputs),
  ]
}

/** Where a lintel rests: 0.2 m on each side, less beside a column. */
function lintelSpan(o: Opening, spans: [number, number][]): [number, number] {
  const span = spans.find(([a, b]) => o.u0 > a - 1e-6 && o.u1 < b + 1e-6) ?? [o.u0, o.u1]
  return [Math.max(span[0], o.u0 - 0.2), Math.min(span[1], o.u1 + 0.2)]
}

export function buildWalls(ctx: BuildContext): void {
  buildDpc(ctx)
  buildExternalWalls(ctx)
  buildScaffold(ctx)
  buildPartitions(ctx)
  buildJunctions(ctx)
}

function partitionBox(p: PartitionWall, u0: number, u1: number, y0: number, y1: number): BoxPrimitive {
  return p.axis === 'x' ? box(u0, y0, p.v0, u1, y1, p.v1) : box(p.v0, y0, u0, p.v1, y1, u1)
}

/** Openings that start on the floor cut the strip under the wall. */
const floorHoles = (openings: Opening[]): Rect[] =>
  openings.filter((o) => o.y0 === 0).map((o) => rect(o.u0, 0, o.u1, 1))

function buildDpc(ctx: BuildContext): void {
  const geometry: Primitive[] = []
  let area = 0
  let length = 0
  const strip = (
    spans: [number, number][],
    openings: Opening[],
    thickness: number,
    make: (u0: number, u1: number) => BoxPrimitive,
  ) => {
    for (const [a, b] of spans) {
      for (const r of subtract(rect(a, 0, b, 1), floorHoles(openings))) {
        geometry.push(make(r.u0, r.u1))
        length += r.u1 - r.u0
        area += (r.u1 - r.u0) * thickness
      }
    }
  }
  for (const w of ctx.plan.walls)
    strip(w.spans, w.openings, SIZE.wall, (a, b) => facingBox(w, a, b, 0, DPC, 0, SIZE.wall))
  for (const p of ctx.plan.partitions)
    strip(p.spans, p.openings, SIZE.partition, (a, b) => partitionBox(p, a, b, 0, DPC))
  ctx.add({
    id: 'walls.dpc',
    kind: 'membrane',
    layer: 'waterproofing',
    ru: 'Отсечная гидроизоляция',
    en: 'Damp-proof course',
    material: 'bitumen-membrane',
    description:
      'Полоса под первым рядом не даёт влаге подниматься из бетона в кладку. Без неё внизу стен темнеет и отстаёт штукатурка.',
    geometry,
    addedBy: 'walls.dpc',
    takeoff: pair(
      'bitumen-membrane',
      'work-waterproofing',
      area,
      'Σ длина стен без проёмов × толщина стены',
      { 'Длина полос': [length, 'м'], Площадь: [area, 'м²'] },
    ),
    facts: { Длина: `${n(length, 1)} м` },
  })
}

function buildExternalWalls(ctx: BuildContext): void {
  const { add, plan, levels, params } = ctx
  const block = WALL_BLOCK[params.wallBlock]
  const top = levels.beamBottom - SIZE.topJoint
  const bands = [
    {
      id: 'first',
      ru: 'первый ряд',
      en: 'first course',
      y0: DPC,
      y1: DPC + block.course,
      op: 'walls.first-course',
      text: 'Первый ряд задаёт ровность всей стены: его ставят по шнуру и уровню на раствор.',
    },
    {
      id: 'sill',
      ru: 'до подоконников',
      en: 'up to the sills',
      y0: DPC + block.course,
      y1: levels.sill,
      op: 'walls.to-sill',
      text: 'Кладка под окнами. Вертикальные швы соседних рядов смещают, иначе трещина пойдёт по прямой.',
    },
    {
      id: 'lintel',
      ru: 'до верха проёмов',
      en: 'up to the lintels',
      y0: levels.sill,
      y1: levels.lintel,
      op: 'walls.to-lintel',
      text: 'Простенки между проёмами. Размер проёма проверяют до заказа окон.',
    },
    {
      id: 'beam',
      ru: 'до балок',
      en: 'up to the beams',
      y0: levels.lintel,
      y1: top,
      op: 'walls.to-beam',
      text: 'Последние ряды. Под балкой оставляют шов: каркас прогибается и не должен давить на блоки.',
    },
  ] as const
  for (const wall of plan.walls) {
    const lintels = wall.openings.map((o) => {
      const [u0, u1] = lintelSpan(o, wall.spans)
      return rect(u0, levels.lintel, u1, levels.lintelTop)
    })
    const holes = [...wall.openings.map((o) => rect(o.u0, o.y0, o.u1, o.y1)), ...lintels]
    for (const band of bands) {
      const rects = wall.spans.flatMap(([a, b]) => subtract(rect(a, band.y0, b, band.y1), holes))
      const area = rects.reduce((s, r) => s + rectArea(r), 0)
      const gross = wall.spans.reduce((s, [a, b]) => s + b - a, 0) * (band.y1 - band.y0)
      add({
        id: `wall.${wall.id}.${band.id}`,
        kind: 'wall',
        layer: 'walls',
        ru: `${wall.name.ru}: ${band.ru}`,
        en: `${wall.name.en}: ${band.en}`,
        material: block.id,
        description: band.text,
        geometry: rects.map((r) => facingBox(wall, r.u0, r.u1, r.v0, r.v1, 0, SIZE.wall)),
        addedBy: band.op,
        takeoff: masonry(ctx, area, SIZE.wall, 'площадь между колоннами − проёмы и перемычки', {
          'Площадь пояса': [gross, 'м²'],
          'Проёмы и перемычки': [gross - area, 'м²'],
        }),
        facts: { Материал: block.ru, Толщина: `${n(SIZE.wall)} м`, 'Площадь без проёмов': `${n(area)} м²` },
      })
    }
  }
  for (const { wall, opening: o } of externalOpenings(plan)) {
    const [u0, u1] = lintelSpan(o, wall.spans)
    add({
      id: `lintel.${o.id}`,
      kind: 'lintel',
      layer: 'walls',
      ru: 'Перемычка над проёмом',
      en: 'Lintel',
      material: 'precast-lintel',
      description: 'Держит кладку над проёмом и опирается на простенки. Без неё блоки лягут на раму окна.',
      geometry: [facingBox(wall, u0, u1, levels.lintel, levels.lintelTop, 0, SIZE.wall)],
      addedBy: 'walls.lintels',
      takeoff: pair('precast-lintel', 'work-lintel', u1 - u0, 'ширина проёма + опирание с двух сторон', {
        'Ширина проёма': [o.u1 - o.u0, 'м'],
        Опирание: [u1 - u0 - (o.u1 - o.u0), 'м'],
      }),
      facts: { Длина: `${n(u1 - u0)} м`, Опирание: 'до 0,20 м с каждой стороны, учебное значение' },
    })
  }
}

function buildScaffold(ctx: BuildContext): void {
  const { plan, levels } = ctx
  const { length: L, width: W } = plan
  const inner = grow(rect(0, 0, L, W), 0.35)
  const outer = grow(inner, 0.9)
  const base = levels.platform
  const decks = [1.45, 3.1]
  const top = levels.parapetTop + 1
  const frame: Primitive[] = []
  const stops = (a: number, b: number) => {
    const count = Math.ceil((b - a) / 2.5)
    return Array.from({ length: count + 1 }, (_, i) => a + ((b - a) * i) / count)
  }
  const post = (x: number, z: number, h: number) => frame.push(cyl(v3(x, base, z), v3(x, h, z), 0.025))
  for (const x of stops(outer.u0, outer.u1)) for (const z of [outer.v0, outer.v1]) post(x, z, top)
  for (const x of stops(inner.u0, inner.u1)) for (const z of [inner.v0, inner.v1]) post(x, z, decks[1]!)
  for (const z of stops(outer.v0, outer.v1).slice(1, -1))
    for (const x of [outer.u0, outer.u1]) post(x, z, top)
  for (const z of stops(inner.v0, inner.v1).slice(1, -1))
    for (const x of [inner.u0, inner.u1]) post(x, z, decks[1]!)
  for (const y of decks) {
    for (const r of subtract(outer, [inner])) frame.push(box(r.u0, y, r.v0, r.u1, y + 0.05, r.v1))
  }
  const loop = (y: number) => [
    cyl(v3(outer.u0, y, outer.v0), v3(outer.u1, y, outer.v0), 0.022),
    cyl(v3(outer.u0, y, outer.v1), v3(outer.u1, y, outer.v1), 0.022),
    cyl(v3(outer.u0, y, outer.v0), v3(outer.u0, y, outer.v1), 0.022),
    cyl(v3(outer.u1, y, outer.v0), v3(outer.u1, y, outer.v1), 0.022),
  ]
  frame.push(...loop(decks[0]! + 1))
  const perimeter = 2 * (L + W)
  const height = levels.parapetTop - levels.ground
  ctx.add({
    id: 'scaffold.frame',
    kind: 'site-object',
    layer: 'site',
    ru: 'Строительные леса',
    en: 'Scaffold',
    description:
      'Рабочее место на высоте для кладки, крыши и фасада. С приставной лестницы нельзя безопасно работать двумя руками.',
    geometry: frame,
    addedBy: 'walls.scaffold',
    removedBy: 'fac.scaffold-down',
    takeoff: [
      equipment('eq-scaffold', perimeter * height, 'периметр дома × высота от земли до верха парапета', {
        Периметр: [perimeter, 'м'],
        Высота: [height, 'м'],
      }),
    ],
    facts: { 'Ширина настила': '0,90 м', Ярусы: '2' },
  })
  ctx.add({
    id: 'scaffold.guard-rail',
    kind: 'site-object',
    layer: 'site',
    ru: 'Ограждение края кровли',
    en: 'Roof edge guard rail',
    description: 'Перила стоят раньше работ на крыше. Падение с края — главный риск на плоской кровле.',
    geometry: [...loop(levels.parapetTop + 0.2), ...loop(levels.parapetTop + 0.6), ...loop(top - 0.02)],
    addedBy: 'walls.scaffold',
    removedBy: 'fac.scaffold-down',
    facts: { 'Верх перил': `${n(top - levels.roofSlabTop)} м над плитой`, Стоимость: 'входит в леса' },
  })
}

const PARTITION_NAMES: Record<string, [string, string]> = {
  'corridor-south': ['Перегородка коридора, южная', 'Corridor partition, south'],
  'corridor-north': ['Перегородка коридора, северная', 'Corridor partition, north'],
  'living-bedroom': ['Перегородка гостиной и спальни', 'Living-bedroom partition'],
  'technical-hall': ['Перегородка техпомещения', 'Technical room partition'],
  'hall-bathroom': ['Перегородка прихожей и санузла', 'Hall-bathroom partition'],
  bathrooms: ['Перегородка между санузлами', 'Partition between bathrooms'],
  'bathroom-bedroom': ['Перегородка санузла и спальни 3', 'Bathroom-bedroom partition'],
  'bedroom-2': ['Перегородка спальни 2', 'Bedroom 2 partition'],
}

function buildPartitions(ctx: BuildContext): void {
  const { add, plan, levels, params } = ctx
  const block = WALL_BLOCK[params.wallBlock]
  const top = levels.beamBottom - SIZE.topJoint
  for (const p of plan.partitions) {
    const doors = p.openings.filter((o) => o.kind !== 'gap')
    const lintels = doors.map((o) => {
      const [u0, u1] = lintelSpan(o, p.spans)
      return rect(u0, o.y1, u1, o.y1 + 0.1)
    })
    const holes = [...p.openings.map((o) => rect(o.u0, o.y0, o.u1, Math.min(o.y1, top))), ...lintels]
    const rects = p.spans.flatMap(([a, b]) => subtract(rect(a, DPC, b, top), holes))
    const area = rects.reduce((s, r) => s + rectArea(r), 0)
    const gross = p.spans.reduce((s, [a, b]) => s + b - a, 0) * (top - DPC)
    const [ru, en] = PARTITION_NAMES[p.id]!
    add({
      id: `partition.${p.id}`,
      kind: 'partition',
      layer: 'partitions',
      ru,
      en,
      material: block.id,
      description:
        'Делит дом на комнаты, крышу не держит. Поэтому её ставят после снятия стоек, а сверху оставляют шов.',
      geometry: rects.map((r) => partitionBox(p, r.u0, r.u1, r.v0, r.v1)),
      addedBy: 'walls.partitions',
      takeoff: masonry(ctx, area, SIZE.partition, 'длина × высота − проёмы и перемычки', {
        'Площадь без вычетов': [gross, 'м²'],
        'Проёмы и перемычки': [gross - area, 'м²'],
      }),
      facts: {
        Материал: block.ru,
        Толщина: `${n(SIZE.partition)} м`,
        'Площадь без проёмов': `${n(area)} м²`,
        Верх: 'чуть выше потолка, под балкой',
      },
    })
    if (lintels.length) {
      const length = lintels.reduce((s, r) => s + r.u1 - r.u0, 0)
      add({
        id: `lintel.partition.${p.id}`,
        kind: 'lintel',
        layer: 'partitions',
        ru: 'Перемычки дверей',
        en: 'Internal lintels',
        material: 'precast-lintel',
        description: 'Держат блоки над дверью. Опираются на перегородку с двух сторон.',
        geometry: lintels.map((r) => partitionBox(p, r.u0, r.u1, r.v0, r.v1)),
        addedBy: 'walls.partitions',
        takeoff: pair('precast-lintel', 'work-lintel', length, 'Σ ширина проёма + опирание', {
          Количество: [lintels.length, 'шт'],
          'Общая длина': [length, 'м'],
        }),
      })
    }
  }
}

function buildJunctions(ctx: BuildContext): void {
  const { add, plan, levels } = ctx
  const y1 = levels.beamBottom
  const y0 = y1 - SIZE.topJoint
  const strips: Primitive[] = []
  let length = 0
  for (const w of plan.walls) {
    for (const [a, b] of w.spans) {
      strips.push(facingBox(w, a, b, y0, y1, 0, SIZE.wall))
      length += b - a
    }
  }
  for (const p of plan.partitions) {
    const gaps = p.openings.filter((o) => o.kind === 'gap').map((o) => rect(o.u0, 0, o.u1, 1))
    for (const [a, b] of p.spans) {
      for (const r of subtract(rect(a, 0, b, 1), gaps)) {
        strips.push(partitionBox(p, r.u0, r.u1, y0, y1))
        length += r.u1 - r.u0
      }
    }
  }
  add({
    id: 'joint.top',
    kind: 'membrane',
    layer: 'walls',
    ru: 'Мягкий шов под балками',
    en: 'Soft top joint',
    material: 'pu-foam',
    description:
      'Упругий шов даёт балке прогнуться, не раздавив кладку. Жёсткий раствор здесь приводит к трещинам.',
    geometry: strips,
    addedBy: 'walls.junctions',
    takeoff: pair('pu-foam', 'work-joints', length, 'Σ длина стен и перегородок', { Длина: [length, 'м'] }),
    facts: { Толщина: `${n(SIZE.topJoint * 1000, 0)} мм` },
  })
  const ties: Primitive[] = []
  let joint = 0
  for (const w of plan.walls) {
    for (const [a, b] of w.spans) {
      for (const [u, d] of [
        [a, 1],
        [b, -1],
      ] as const) {
        const blocked = (y: number) =>
          w.openings.some((o) => u + d * 0.25 > o.u0 && u + d * 0.25 < o.u1 && y > o.y0 && y < o.y1)
        joint += y0
        for (let y = 0.45; y < y0; y += 0.5) {
          if (!blocked(y))
            ties.push(
              cyl(
                facingPoint(w, u - d * 0.04, y, SIZE.wall + 0.004),
                facingPoint(w, u + d * 0.25, y, SIZE.wall + 0.004),
                0.004,
              ),
            )
        }
      }
    }
  }
  add({
    id: 'joint.ties',
    kind: 'rebar',
    layer: 'walls',
    ru: 'Связи кладки с колоннами',
    en: 'Wall ties',
    material: 'wall-tie',
    description:
      'Гибкие связи держат стену, чтобы при толчке она не выпала из каркаса. Для наглядности показаны на внутренней грани.',
    geometry: ties,
    addedBy: 'walls.junctions',
    takeoff: [
      byRate('wall-tie', joint, CONSUMPTION.wallTiesPerMetre, 'Длина примыканий', 'м'),
      work('work-joints', joint, 'Σ высота примыканий к колоннам', { 'Длина примыканий': [joint, 'м'] }),
    ],
    facts: { Шаг: '0,5 м по высоте, учебное значение' },
  })
}

export const sideOf = (ctx: BuildContext, id: Side) => ctx.plan.walls.find((w) => w.id === id)!
