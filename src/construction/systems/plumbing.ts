import type { Primitive, Vec3 } from '@/domain/geometry'
import { formatNumber as n } from '@/utils/units'
import type { BuildContext } from '../context'
import { rect, type Rect } from '../elements/rects'
import { box, cyl, runLength, slab, sphere, tube, v3 } from '../elements/shapes'
import { equipment, material, pair, work } from '../elements/takeoff'
import type { Terrain } from '../elements/terrain'
import { PLOT } from '../params'
import { roomById } from '../plan'
import type { HouseLayout } from './layout'
import type { RoofSurfaces } from './roof'

const FALL = 0.02
/** Top of the short pipes that stick out of the slab, inside the floor build-up. */
const STUB = 0.1

/** Apexes of the two 45° bends at the foot of a drop lie this far apart, m. */
const BEND_SPACING = 0.25
/** The same distance along each of the two directions, m. */
const BEND_STEP = BEND_SPACING * Math.SQRT1_2

/** The kitchen drain goes down here: under the sink, clear of the middle foundation rib. */
const kitchenDropZ = (layout: HouseLayout) => layout.kitchen.z - 0.5

/** Level of the sewer trunk under the slab: falls to the north, to the chamber. */
function trunkLevel(ctx: BuildContext, layout: HouseLayout) {
  const z0 = kitchenDropZ(layout)
  return { z0, y: (z: number) => -0.8 - FALL * (z - z0), end: ctx.plan.width + 0.6 }
}

/**
 * Drain from the floor to `end`: straight down, two 45° bends with a straight piece between them, then along the
 * plan points with an even fall. One tight 90° bend at the foot of the drop is rougher on the flow and more likely to
 * block. The first leg of the route must be longer than BEND_STEP.
 */
function drain(route: [x: number, z: number][], endLevel: number): Primitive {
  const [[x, z], [nextX, nextZ]] = route as [[number, number], [number, number]]
  const first = Math.hypot(nextX - x, nextZ - z)
  const foot: [number, number] = [
    x + ((nextX - x) / first) * BEND_STEP,
    z + ((nextZ - z) / first) * BEND_STEP,
  ]
  let level = endLevel
  const run = [foot, ...route.slice(1)]
    .reverse()
    .map(([px, pz], i, all) => {
      const after = all[i - 1]
      if (after) level += FALL * Math.hypot(px - after[0], pz - after[1])
      return v3(px, level, pz)
    })
    .reverse()
  return tube([v3(x, STUB, z), v3(x, level + BEND_STEP, z), ...run], 0.055)
}

export function buildUnderSlabPipes(ctx: BuildContext, layout: HouseLayout): void {
  const { add, plan } = ctx
  const x = plan.shaftX
  const W = plan.width
  const trunk = trunkLevel(ctx, layout)
  const { stack, technical: tech } = layout
  /** Joins the trunk at 45° to it, with the flow. */
  const branch = (bx: number, bz: number): Primitive => {
    const join = bz + Math.abs(bx - x)
    return drain(
      [
        [bx, bz],
        [x, join],
      ],
      trunk.y(join),
    )
  }
  const drains: Primitive[] = [
    drain(
      [
        [x, trunk.z0],
        [x, trunk.end],
      ],
      trunk.y(trunk.end),
    ),
    ...layout.baths.map((b) => branch(b.wallX + b.dir * 0.3, b.toiletZ)),
    branch(stack.x, stack.z),
    drain(
      [
        [tech.drain.x, tech.drain.z],
        [x - 0.3, tech.drain.z],
        [x, tech.drain.z + 0.3],
      ],
      trunk.y(tech.drain.z + 0.3),
    ),
  ]
  const length = runLength(drains)
  add({
    id: 'sewer.under-slab',
    kind: 'pipe',
    layer: 'sewer',
    ru: 'Канализация под плитой',
    en: 'Under-slab drains',
    material: 'pvc-sewer-pipe',
    description:
      'Трубы от санузлов и кухни лежат под плитой с уклоном к колодцу. Внизу каждого спуска поворот собран из двух отводов по 45°: так вода и бумага проходят плавно. После бетона ошибку в их месте исправить почти невозможно.',
    geometry: drains,
    addedBy: 'ug.sleeves',
    takeoff: pair('pvc-sewer-pipe', 'work-sewer', length, 'Σ длина труб по оси', { Длина: [length, 'м'] }),
    facts: {
      Диаметр: '110 мм',
      Уклон: '2 % (учебное значение)',
      'Поворот вниз и вбок': 'два отвода по 45°',
      Длина: `${n(length, 1)} м`,
    },
  })
  const y = trunk.y(W)
  // The middle sleeve starts at the face of the rib: the kitchen bend fits through its mouth.
  const middle = { before: 0.25, after: 0.3 }
  const middleLength = middle.before + middle.after
  add({
    id: 'sewer.sleeves',
    kind: 'pipe',
    layer: 'sewer',
    ru: 'Гильзы в рёбрах фундамента',
    en: 'Pipe sleeves',
    material: 'pvc-sewer-pipe',
    description:
      'Отрезок трубы большего диаметра там, где канализация проходит край фундамента. Дом даст осадку, а труба внутри гильзы не сломается.',
    geometry: [
      cyl(v3(x, y, W - 0.55), v3(x, y, W + 0.08), 0.08),
      cyl(v3(x, trunk.y(W / 2), W / 2 - middle.before), v3(x, trunk.y(W / 2), W / 2 + middle.after), 0.08),
    ],
    addedBy: 'ug.sleeves',
    takeoff: [
      material('pvc-sewer-pipe', 0.63 + middleLength, 'Σ длина гильз', {
        'Крайнее ребро': [0.63, 'м'],
        'Среднее ребро': [middleLength, 'м'],
      }),
    ],
    facts: { Диаметр: '160 мм' },
  })
  const entries = [tech.waterX, tech.spareX].map((ex) =>
    tube([v3(ex, -0.95, W + 0.6), v3(ex, -0.95, tech.entryZ), v3(ex, 0.4, tech.entryZ)], 0.032),
  )
  add({
    id: 'water.sleeve',
    kind: 'pipe',
    layer: 'plumbing',
    ru: 'Гильзы: для воды и запасная',
    en: 'Water sleeve and a spare one',
    material: 'conduit',
    description:
      'Пустые трубы сквозь край фундамента. Через одну позже затянут воду, вторая запасная, например для интернета. Для подземного ввода электричества она мала и проходит слишком близко к воде. Их закладывают заранее, чтобы не сверлить готовый бетон.',
    geometry: entries,
    addedBy: 'ug.sleeves',
    takeoff: [material('conduit', runLength(entries), 'Σ длина гильз', { Длина: [runLength(entries), 'м'] })],
    facts: { Диаметр: '63 мм', Количество: '2' },
  })
}

export function buildPlumbing(
  ctx: BuildContext,
  layout: HouseLayout,
  roof: RoofSurfaces,
  terrain: Terrain,
): void {
  buildSewer(ctx, layout, roof)
  buildWater(ctx, layout)
  buildRain(ctx, roof, terrain)
  buildPressureTest(ctx, layout)
}

function buildSewer(ctx: BuildContext, layout: HouseLayout, roof: RoofSurfaces): void {
  const { add, plan } = ctx
  const x = plan.shaftX
  const y = 0.08
  const zk = kitchenDropZ(layout)
  const { stack, technical: tech } = layout
  const pipes: Primitive[] = [tube([v3(x, STUB, zk), v3(x, 0.55, zk)], 0.025)]
  for (const b of layout.baths) {
    const wx = b.wallX + b.dir * 0.16
    const wc = v3(b.wallX + b.dir * 0.3, y, b.toiletZ)
    pipes.push(
      cyl(v3(wc.x, STUB, wc.z), v3(wc.x, 0.17, wc.z), 0.05),
      tube([v3(wx, 0.55, b.basinZ), v3(wx, y, b.basinZ), v3(wx, y, b.toiletZ - 0.12), wc], 0.025),
      tube(
        [
          v3((b.tray.x0 + b.tray.x1) / 2, y, b.showerZ),
          v3(wx + b.dir * 0.12, y, b.showerZ),
          v3(wc.x, y, b.showerZ - 0.12),
          wc,
        ],
        0.025,
      ),
    )
  }
  pipes.push(
    cyl(v3(tech.drain.x, STUB, tech.drain.z), v3(tech.drain.x, 0.15, tech.drain.z), 0.05),
    box(tech.drain.x - 0.07, 0.15, tech.drain.z - 0.07, tech.drain.x + 0.07, 0.156, tech.drain.z + 0.07),
  )
  const length = runLength(pipes)
  add({
    id: 'sewer.branches',
    kind: 'pipe',
    layer: 'sewer',
    ru: 'Отводы от приборов',
    en: 'Drain branches',
    material: 'pvc-sewer-pipe',
    description:
      'Собирают воду от раковин, душа и унитазов. Вода течёт сама, поэтому уклон важнее красоты: слишком ровная труба засоряется.',
    geometry: pipes,
    addedBy: 'mep.sewer',
    takeoff: pair('pvc-sewer-pipe', 'work-sewer', length, 'Σ длина труб по оси', { Длина: [length, 'м'] }),
    facts: { Диаметры: '50 и 110 мм', Длина: `${n(length, 1)} м` },
  })
  const top = roof.top(stack.x, stack.z) + 0.5
  add({
    id: 'sewer.vent',
    kind: 'pipe',
    layer: 'sewer',
    ru: 'Вентиляционный стояк канализации',
    en: 'Drain vent stack',
    material: 'pvc-sewer-pipe',
    description:
      'Впускает воздух в трубы и выводит запах над крышей. Без него слив высасывает воду из сифонов, и в дом идёт запах.',
    geometry: [
      cyl(v3(stack.x, STUB, stack.z), v3(stack.x, top, stack.z), 0.055),
      cyl(v3(stack.x, top, stack.z), v3(stack.x, top + 0.08, stack.z), 0.08, 0.05),
    ],
    addedBy: 'mep.sewer',
    takeoff: pair('pvc-sewer-pipe', 'work-sewer', top - STUB, 'от плиты до верха над крышей', {
      Длина: [top - STUB, 'м'],
    }),
    facts: { 'Выше кровли': '0,50 м, учебное значение' },
  })
}

/** Cold (d = 0) or hot (d = 1) routes from the manifold. Pipes lie in the floor insulation. */
function waterRoutes(ctx: BuildContext, layout: HouseLayout, hot: boolean): Vec3[][] {
  const { plan } = ctx
  const tech = roomById(plan, 'technical')
  const corridor = roomById(plan, 'corridor')
  const y = hot ? 0.042 : 0.016
  const mx = tech.x0 + (hot ? 0.2 : 0.12)
  const mz = layout.technical.manifoldZ + (hot ? 0.12 : -0.12)
  const zc = corridor.z0 + (hot ? 0.7 : 0.55)
  const chase = 0.006 // risers sit in a chase, under the plaster
  const start = [v3(mx, 0.6, mz), v3(mx, y, mz), v3(mx, y, zc)]
  const routes: Vec3[][] = []
  for (const b of layout.baths) {
    const wx = b.wallX + b.dir * (hot ? 0.1 : 0.05)
    const face = b.wallX + b.dir * chase
    const z = (offset: number) => (hot ? offset + 0.07 : offset - 0.07)
    const shower = z(b.showerZ)
    routes.push([...start, v3(wx, y, zc), v3(wx, y, shower), v3(face, y, shower), v3(face, 1.25, shower)])
    routes.push([v3(wx, y, z(b.basinZ)), v3(face, y, z(b.basinZ)), v3(face, 0.65, z(b.basinZ))])
    if (!hot)
      routes.push([
        v3(wx, y, b.toiletZ - 0.15),
        v3(face, y, b.toiletZ - 0.15),
        v3(face, 0.4, b.toiletZ - 0.15),
      ])
  }
  const { sinkX, z } = layout.kitchen
  const kx = sinkX + (hot ? 0.17 : 0.1)
  routes.push([...start, v3(kx, y, zc), v3(kx, y, z - 0.06), v3(kx, 0.6, z - 0.06)])
  if (!hot)
    routes.push([
      v3(mx, 0.6, mz),
      v3(mx, y, mz),
      v3(mx, y, tech.z0 + 0.75),
      v3(tech.x0 + chase, y, tech.z0 + 0.75),
      v3(tech.x0 + chase, 0.7, tech.z0 + 0.75),
    ])
  return routes
}

function buildWater(ctx: BuildContext, layout: HouseLayout): void {
  const { add, plan } = ctx
  const tech = roomById(plan, 'technical')
  const { manifoldZ: mz, waterX, entryZ } = layout.technical
  const entry = tube(
    [
      v3(waterX, 0.4, entryZ),
      v3(waterX, 0.75, entryZ),
      v3(tech.x0 + 0.16, 0.75, entryZ),
      v3(tech.x0 + 0.16, 0.75, mz + 0.3),
    ],
    0.016,
  )
  const entryLength = runLength([entry])
  add({
    id: 'water.meter',
    kind: 'device',
    layer: 'plumbing',
    ru: 'Ввод воды и фильтр',
    en: 'Water entry and filter',
    material: 'pex-pipe',
    description:
      'Главный кран, фильтр и регулятор давления. Этим краном перекрывают воду с улицы. Когда на крыше появится бак с запасом, у его воды будет свой кран, рядом с коллектором.',
    geometry: [
      entry,
      cyl(v3(waterX - 0.35, 0.55, entryZ), v3(waterX - 0.35, 0.73, entryZ), 0.05),
      box(waterX - 0.75, 0.7, entryZ - 0.05, waterX - 0.6, 0.8, entryZ + 0.05),
    ],
    addedBy: 'mep.water',
    takeoff: pair('pex-pipe', 'work-water-pipe', entryLength, 'длина трубы от ввода до коллектора', {
      Длина: [entryLength, 'м'],
    }),
  })
  add({
    id: 'water.manifold',
    kind: 'device',
    layer: 'plumbing',
    ru: 'Водяной коллектор',
    en: 'Water manifold',
    description:
      'Раздаёт воду отдельной трубой каждой группе приборов. Можно перекрыть один санузел, а не весь дом.',
    geometry: [box(tech.x0 + 0.02, 0.6, mz - 0.3, tech.x0 + 0.24, 0.92, mz + 0.3)],
    addedBy: 'mep.water',
    facts: { Стоимость: 'входит в монтаж труб' },
  })
  const cold = waterRoutes(ctx, layout, false).map((r) => tube(r, 0.01))
  const hot = waterRoutes(ctx, layout, true).map((r) => tube(r, 0.01))
  const pipe = (id: string, ru: string, en: string, text: string, tubes: Primitive[]) =>
    add({
      id,
      kind: 'pipe',
      layer: 'plumbing',
      ru,
      en,
      material: 'pex-pipe',
      description: text,
      geometry: tubes,
      addedBy: 'mep.water',
      takeoff: pair('pex-pipe', 'work-water-pipe', runLength(tubes), 'Σ длина труб по оси', {
        Длина: [runLength(tubes), 'м'],
      }),
      facts: { Диаметр: '20 мм', Длина: `${n(runLength(tubes), 1)} м` },
    })
  pipe(
    'water.cold',
    'Холодная вода',
    'Cold water pipes',
    'Трубы из сшитого полиэтилена идут от коллектора без соединений в полу. Соединения — слабые места, их оставляют доступными.',
    cold,
  )
  pipe(
    'water.hot',
    'Горячая вода',
    'Hot water pipes',
    'Горячая вода к душам, раковинам и кухне. Чем длиннее труба, тем больше остывшей воды сливают перед душем.',
    hot,
  )
  const flat = waterRoutes(ctx, layout, true).map((r) =>
    tube(
      r.filter((p) => p.y < 0.1),
      0.016,
    ),
  )
  add({
    id: 'water.insulation',
    kind: 'insulation',
    layer: 'plumbing',
    ru: 'Теплоизоляция труб',
    en: 'Pipe insulation',
    material: 'pipe-insulation',
    description:
      'Чехол на горячей трубе в полу. Без него тепло уходит в пол, а вода до крана доходит еле тёплой.',
    geometry: flat,
    addedBy: 'mep.water',
    takeoff: [
      material('pipe-insulation', runLength(flat), 'длина горячих труб в полу', {
        Длина: [runLength(flat), 'м'],
      }),
    ],
    facts: { Монтаж: 'работа учтена в прокладке труб' },
  })
}

/** Soakaways stay this far from the walls: water in the ground must not reach the foundation, m. */
const SOAKAWAY_DISTANCE = 5
const SOAKAWAY = { x: 0.8, z: 1.2, height: 0.7 } as const

/** Places of the two soakaways: beside the house between the trees, or south-east of it when a long house leaves no room. */
export function soakawayRects(length: number, wall: number): [west: Rect, east: Rect] {
  const { x, z } = SOAKAWAY
  const west = -wall - SOAKAWAY_DISTANCE
  // 0.5 m stays free along the fence.
  const east = Math.min(length + wall + SOAKAWAY_DISTANCE, PLOT.x1 - 0.5 - x)
  const aside = east - length - wall
  const north =
    aside > SOAKAWAY_DISTANCE - 1e-6 ? 2.7 : -wall - Math.sqrt(SOAKAWAY_DISTANCE ** 2 - aside ** 2)
  return [rect(west - x, 3.6, west, 3.6 + z), rect(east, north - z, east + x, north)]
}

function buildRain(ctx: BuildContext, roof: RoofSurfaces, terrain: Terrain): void {
  const { add, plan, facade } = ctx
  const L = plan.length
  const pipes: Primitive[] = []
  const pits: Primitive[] = []
  const off = facade.offset + 0.07
  const places = soakawayRects(L, facade.offset)
  for (const [i, d] of roof.drains.entries()) {
    const pit = places[i]!
    const top = roof.membrane(d.x, d.z) + 0.05
    const x = i === 0 ? -off : L + off
    const turn = i === 0 ? x - 1.2 : x + 1.2
    const z = (pit.v0 + pit.v1) / 2
    const end = i === 0 ? pit.u1 - 0.2 : pit.u0 + 0.2
    const ground = Math.min(
      ...[pit.u0, pit.u1].flatMap((u) => [pit.v0, pit.v1].map((v) => terrain.finished(u, v))),
    )
    // Falls all the way and stays under the garden, also on a slope.
    const start = -0.85
    const bend = Math.min(start - 0.01 * (1.2 + Math.abs(z - d.z)), terrain.finished(turn, z) - 0.5)
    const inlet = Math.min(bend - 0.01 * Math.abs(end - turn), ground - 0.5)
    pipes.push(
      tube(
        [
          v3(d.x, top, d.z),
          v3(x, top, d.z),
          v3(x, start, d.z),
          v3(turn, start - 0.012, d.z),
          v3(turn, bend, z),
          v3(end, inlet, z),
        ],
        0.045,
      ),
    )
    pits.push(slab(pit, inlet + 0.1 - SOAKAWAY.height, inlet + 0.1))
  }
  const length = runLength(pipes)
  add({
    id: 'rain.downpipes',
    kind: 'pipe',
    layer: 'sewer',
    ru: 'Водосточные трубы',
    en: 'Rain downpipes',
    material: 'pvc-sewer-pipe',
    description:
      'Отводят дождь с крыши через парапет вниз и дальше от дома. Вода у стены размывает засыпку и мочит цоколь.',
    geometry: pipes,
    addedBy: 'mep.rain',
    takeoff: pair('pvc-sewer-pipe', 'work-sewer', length, 'Σ длина труб по оси', { Длина: [length, 'м'] }),
    facts: { Диаметр: '90 мм', Длина: `${n(length, 1)} м` },
  })
  const volume = 2 * SOAKAWAY.x * SOAKAWAY.height * SOAKAWAY.z
  add({
    id: 'rain.soakaways',
    kind: 'foundation',
    layer: 'sewer',
    ru: 'Дренажные колодцы для дождя',
    en: 'Rainwater soakaways',
    material: 'crushed-stone',
    description:
      'Ямы с щебнем, где дождевая вода уходит в грунт. Их держат не ближе 5 м от дома, чтобы не размочить основание. В плотной глине так делать нельзя: воду отводят или собирают в бак.',
    geometry: pits,
    addedBy: 'mep.rain',
    takeoff: [
      material('crushed-stone', volume, 'количество × длина × ширина × высота', {
        Количество: [2, 'шт'],
        Длина: [SOAKAWAY.z, 'м'],
        Ширина: [SOAKAWAY.x, 'м'],
        Высота: [SOAKAWAY.height, 'м'],
      }),
      work('work-drainage', 2.4, 'Σ длина колодцев', { Количество: [2, 'шт'], Длина: [1.2, 'м'] }),
    ],
    facts: { Размер: '0,8 × 1,2 × 0,7 м, условно', 'До стен дома': `не меньше ${n(SOAKAWAY_DISTANCE, 1)} м` },
  })
}

function buildPressureTest(ctx: BuildContext, layout: HouseLayout): void {
  const tech = roomById(ctx.plan, 'technical')
  const { manifoldZ: mz } = layout.technical
  const caps: Primitive[] = []
  for (const hot of [false, true]) {
    for (const route of waterRoutes(ctx, layout, hot)) {
      const end = route[route.length - 1]!
      caps.push(cyl(end, v3(end.x, end.y + 0.05, end.z), 0.016))
    }
  }
  const x = tech.x0 + 0.13
  ctx.add({
    id: 'test.gauges',
    kind: 'device',
    layer: 'plumbing',
    ru: 'Манометр и заглушки',
    en: 'Pressure gauge and caps',
    description:
      'Трубы закрывают заглушками и держат под давлением. Утечку находят до штукатурки и стяжки, пока её легко исправить.',
    geometry: [
      ...caps,
      cyl(v3(x, 0.92, mz), v3(x, 1.04, mz), 0.01),
      cyl(v3(x - 0.02, 1.1, mz), v3(x + 0.02, 1.1, mz), 0.06),
      sphere(x, 1.04, mz, 0.018),
    ],
    addedBy: 'mep.pressure-test',
    removedBy: 'fin.plaster',
    takeoff: [work('work-testing', 1, 'один комплект испытаний труб', { Комплект: [1, 'компл.'] })],
    facts: { Проверяют: 'давление воды и проливку канализации' },
  })
}

/** Buried lines between the house and the north border, where the street is. The power: power-supply.ts. */
export function buildConnections(ctx: BuildContext, layout: HouseLayout, terrain: Terrain): void {
  const { add, plan } = ctx
  const W = plan.width
  const x = plan.shaftX
  const trunk = trunkLevel(ctx, layout)
  const zc = W + 1.7
  const border = PLOT.z1 - 0.05
  const op = 'ug.connections' as const
  const yc = trunk.y(zc)
  const sewer = [
    cyl(v3(x, trunk.y(trunk.end), trunk.end), v3(x, yc, zc - 0.31), 0.055),
    cyl(v3(x, yc - 0.01, zc + 0.31), v3(x, trunk.y(border), border), 0.055),
  ]
  const digs = (length: number) =>
    equipment('eq-excavator', length / 15, 'длина траншеи ÷ производительность', {
      Длина: [length, 'м'],
      Производительность: [15, 'м/ч'],
    })
  const sewerLength = runLength(sewer)
  add({
    id: 'sewer.connection',
    kind: 'pipe',
    layer: 'sewer',
    ru: 'Наружная канализация',
    en: 'Sewer connection',
    material: 'pvc-sewer-pipe',
    description:
      'Соединяет дом с сетью у границы участка. Если сети нет, здесь ставят септик или очистную установку.',
    geometry: sewer,
    addedBy: op,
    takeoff: [
      ...pair('pvc-sewer-pipe', 'work-sewer', sewerLength, 'длина от дома до границы участка', {
        Длина: [sewerLength, 'м'],
      }),
      digs(sewerLength),
    ],
    facts: { Диаметр: '110 мм', Длина: `${n(sewerLength, 1)} м`, Уклон: '2 % (учебное значение)' },
  })
  const top = Math.max(terrain.finished(x, zc) + 0.03, yc + 0.5)
  add({
    id: 'sewer.chamber',
    kind: 'device',
    layer: 'sewer',
    ru: 'Смотровой колодец',
    en: 'Inspection chamber',
    material: 'inspection-chamber',
    description: 'Через него проверяют и прочищают трубу. Без колодца засор ищут раскопками.',
    geometry: [
      cyl(v3(x, yc - 0.12, zc), v3(x, top, zc), 0.3),
      cyl(v3(x, top, zc), v3(x, top + 0.03, zc), 0.34),
    ],
    addedBy: op,
    takeoff: [material('inspection-chamber', 1, 'количество', { Количество: [1, 'шт'] })],
    facts: { Глубина: `${n(top - yc, 1)} м` },
  })
  const line = (lx: number): Vec3[] => {
    const under = (z: number) => Math.min(terrain.finished(lx, z) - 0.65, -0.95 + Math.max(0, z - W - 2) * 10)
    return [
      v3(lx, -0.95, W + 0.6),
      v3(lx, under(W + 2), W + 2),
      v3(lx, under(W + 4), W + 4),
      v3(lx, terrain.finished(lx, border) - 0.65, border),
    ]
  }
  const water = tube(
    [
      v3(layout.technical.waterX, 0.4, layout.technical.entryZ),
      v3(layout.technical.waterX, -0.95, layout.technical.entryZ),
      ...line(layout.technical.waterX),
    ],
    0.016,
  )
  const waterLength = runLength([water])
  add({
    id: 'water.connection',
    kind: 'pipe',
    layer: 'plumbing',
    ru: 'Ввод воды',
    en: 'Water connection',
    material: 'pex-pipe',
    description: 'Труба от уличной сети до дома. Её кладут глубже промерзания и отдельно от канализации.',
    geometry: [water],
    addedBy: op,
    takeoff: [
      ...pair('pex-pipe', 'work-water-pipe', waterLength, 'длина от крана в доме до границы участка', {
        Длина: [waterLength, 'м'],
      }),
      digs(waterLength),
    ],
    facts: { Длина: `${n(waterLength, 1)} м` },
  })
}
