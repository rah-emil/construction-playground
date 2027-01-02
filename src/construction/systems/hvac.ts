import type { Primitive, Vec3 } from '@/domain/geometry'
import type { Room } from '@/domain/building'
import { formatNumber as n } from '@/utils/units'
import type { BuildContext } from '../context'
import { box, cyl, planArea, runLength, slab, tube, v3 } from '../elements/shapes'
import { equipment, material, pair, work } from '../elements/takeoff'
import { SIZE } from '../params'
import { facingBox, facingPoint, roomById, type RoomId } from '../plan'
import { besideColumns, type HouseLayout } from './layout'
import type { RoofSurfaces } from './roof'
import { floorParts } from './room-faces'

export function buildHvac(ctx: BuildContext, layout: HouseLayout, roof: RoofSurfaces): void {
  buildVentilation(ctx, layout, roof)
  buildCooling(ctx, layout, roof)
  buildFloorHeating(ctx)
}

function buildVentilation(ctx: BuildContext, layout: HouseLayout, roof: RoofSurfaces): void {
  const { add, levels, plan } = ctx
  const [main, guest] = layout.baths
  const depth = main.room.z1 - main.room.z0
  const points = [
    {
      id: 'bathroom-1',
      ru: 'главный санузел',
      en: 'main bathroom',
      x: main.room.x1 - 0.4,
      z: main.room.z0 + depth * 0.62,
      kitchen: false,
    },
    {
      id: 'bathroom-2',
      ru: 'гостевой санузел',
      en: 'guest bathroom',
      x: guest.room.x1 - 0.3,
      z: guest.room.z0 + depth * 0.62,
      kitchen: false,
    },
    {
      id: 'kitchen',
      ru: 'кухня',
      en: 'kitchen',
      x: layout.kitchen.hobX,
      z: plan.axesZ[1]! - SIZE.beamWidth / 2 - 0.1,
      kitchen: true,
    },
  ]
  for (const p of points) {
    const r = p.kitchen ? 0.075 : 0.0625
    const bottom = p.kitchen ? 2.35 : levels.ceiling - 0.005
    const top = roof.top(p.x, p.z) + 0.45
    const length = top - bottom
    add({
      id: `duct.${p.id}`,
      kind: 'duct',
      layer: 'ventilation',
      ru: `Вытяжной канал: ${p.ru}`,
      en: `Exhaust duct: ${p.en}`,
      material: 'ventilation-duct',
      description: p.kitchen
        ? 'Уводит пар и жир от плиты над крышу. Если вытяжка только гоняет воздух через фильтр, влага остаётся в доме.'
        : 'Уводит влажный воздух над крышу. Без вытяжки на стенах санузла появляется плесень.',
      geometry: [
        cyl(v3(p.x, bottom, p.z), v3(p.x, top, p.z), r),
        cyl(v3(p.x, top, p.z), v3(p.x, top + 0.05, p.z), r + 0.06),
        cyl(v3(p.x, top + 0.05, p.z), v3(p.x, top + 0.13, p.z), r + 0.06, 0.02),
      ],
      addedBy: 'mep.ventilation',
      takeoff: pair('ventilation-duct', 'work-ventilation', length, 'от потолка до верха над крышей', {
        Длина: [length, 'м'],
      }),
      facts: {
        Диаметр: `${n(r * 2000, 0)} мм (учебное значение)`,
        Приток: 'через щели под дверями и клапаны окон',
      },
    })
    if (p.kitchen) continue
    add({
      id: `fan.${p.id}`,
      kind: 'device',
      layer: 'ventilation',
      ru: `Вентилятор: ${p.ru}`,
      en: `Fan: ${p.en}`,
      material: 'ventilation-fan',
      description:
        'Включается вместе со светом или от датчика влажности. Естественная тяга летом почти не работает.',
      geometry: [
        box(p.x - 0.09, levels.ceiling - 0.035, p.z - 0.09, p.x + 0.09, levels.ceiling - 0.005, p.z + 0.09),
      ],
      addedBy: 'mep.ventilation',
      takeoff: pair('ventilation-fan', 'work-device', 1, 'количество', { Количество: [1, 'шт'] }),
    })
  }
}

/** Outer radii of the insulated pipes, m: copper 9.5 and 6.4 mm with about 10 mm of insulation around it. */
const GAS_PIPE = 0.016
const LIQUID_PIPE = 0.0135
/** Between the axes of the two pipes. Real ones touch; the gap lets the eye see two. */
const PAIR_SPACING = 0.04
/** Between the lines of neighbouring units. */
const LINE_PITCH = 0.085

/** Parallel to a route of level and vertical runs, moved sideways in plan: the two pipes never cross. */
function besideRoute(route: Vec3[], offset: number): Vec3[] {
  let sign = 1
  let last: Vec3 | undefined
  const sides = route.slice(1).map((to, i) => {
    const from = route[i]!
    const run = Math.hypot(to.x - from.x, to.z - from.z)
    // A vertical run has no side of its own and keeps the one of the run before it.
    if (run < 1e-4) return last
    let side = v3((sign * (to.z - from.z)) / run, 0, (sign * (from.x - to.x)) / run)
    if (last && side.x * last.x + side.z * last.z < -0.5) {
      // After a riser the route turns back: stay on the same side of the house, not of the travel.
      sign = -sign
      side = v3(-side.x, 0, -side.z)
    }
    last = side
    return side
  })
  const first = sides.find(Boolean)!
  return route.map((p, i) => {
    const a = sides[i - 1] ?? first
    const b = sides[i] ?? sides[i - 1] ?? first
    const k = offset / (1 + a.x * b.x + a.z * b.z)
    return v3(p.x + (a.x + b.x) * k, p.y, p.z + (a.z + b.z) * k)
  })
}

function buildCooling(ctx: BuildContext, layout: HouseLayout, roof: RoofSurfaces): void {
  const { add, levels, plan } = ctx
  const lines: Primitive[] = []
  const routes: Primitive[] = []
  const outdoor: Primitive[] = []
  const { x: rx, z: rz } = layout.acRiser
  const oz = plan.width - 1.25
  const y = levels.beamBottom - 0.028
  const count = layout.acUnits.length
  layout.acUnits.forEach((unit, i) => {
    const room = roomById(plan, unit.roomId)
    const top = levels.ceiling - 0.12
    const area = room.area
    add({
      id: `ac.indoor.${room.id}`,
      kind: 'appliance',
      layer: 'hvac',
      ru: `Кондиционер: ${room.name.ru.toLowerCase()}`,
      en: `AC unit: ${room.name.en}`,
      material: 'split-ac',
      description:
        'Внутренний блок забирает тепло комнаты, наружный выбрасывает его над крышей. Зимой цикл обращается, и блок греет.',
      geometry: [
        facingBox(unit.side, unit.u - 0.42, unit.u + 0.42, top - 0.28, top, 0.018, 0.22),
        facingBox(unit.side, unit.u - 0.38, unit.u + 0.38, top - 0.3, top - 0.28, 0.1, 0.2),
      ],
      addedBy: 'mep.cooling',
      takeoff: pair('split-ac', 'work-ac', 1, 'количество комплектов', { Комплект: [1, 'компл.'] }),
      facts: { 'Площадь помещения': `${n(area, 1)} м²`, Мощность: 'подбирают расчётом теплопритоков' },
    })
    const start = facingPoint(unit.side, unit.u, top, 0.06)
    const cx = rx + (i - (count - 1) / 2) * LINE_PITCH
    const ox = rx + (i - (count - 1) / 2) * 1
    const z = plan.axesZ[1]! + 0.45 + i * 0.05
    // Of two units on the north side the far one turns first: its line passes the near one without touching.
    const northZ = start.z - (i === count - 1 ? LINE_PITCH : 0)
    // On the roof the outer lines turn first, so no line crosses another.
    const roofZ = rz + 0.3 + Math.min(i, count - 1 - i) * LINE_PITCH
    const roofY = Math.max(roof.top(cx, rz), roof.top(ox, oz)) + 0.12
    const route: Vec3[] = [
      start,
      v3(start.x, y, start.z),
      ...(start.z > z
        ? [v3(start.x, y, northZ), v3(cx, y, northZ)]
        : [v3(besideColumns(ctx, start.x), y, start.z), v3(besideColumns(ctx, start.x), y, z), v3(cx, y, z)]),
      v3(cx, y, rz),
      v3(cx, roofY, rz),
      v3(cx, roofY, roofZ),
      v3(ox, roofY, roofZ),
      v3(ox, roofY, oz - 0.18),
    ]
    routes.push(tube(route, GAS_PIPE))
    lines.push(
      tube(besideRoute(route, -PAIR_SPACING / 2), GAS_PIPE),
      tube(besideRoute(route, PAIR_SPACING / 2), LIQUID_PIPE),
    )
    const base = roof.top(ox, oz)
    outdoor.push(
      box(ox - 0.35, base, oz - 0.12, ox - 0.27, base + 0.08, oz + 0.2),
      box(ox + 0.27, base, oz - 0.12, ox + 0.35, base + 0.08, oz + 0.2),
      box(ox - 0.4, base + 0.08, oz - 0.18, ox + 0.4, base + 0.64, oz + 0.16),
      cyl(v3(ox - 0.1, base + 0.36, oz + 0.16), v3(ox - 0.1, base + 0.36, oz + 0.175), 0.22),
    )
  })
  add({
    id: 'ac.outdoor',
    kind: 'appliance',
    layer: 'hvac',
    ru: 'Наружные блоки',
    en: 'Outdoor units',
    material: 'split-ac',
    description:
      'Отдают тепло наружному воздуху. Стоят на крыше с северной стороны: шум дальше от террасы, а вокруг есть место для воздуха.',
    geometry: outdoor,
    addedBy: 'mep.cooling',
    takeoff: [equipment('eq-crane', 1, 'подъём блоков на крышу', { Время: [1, 'ч'] })],
    facts: { Количество: String(count), Стоимость: 'входит в комплект кондиционера' },
  })
  // The catalogue sells an insulated pair by the metre: measure the route, not both pipes.
  const length = runLength(routes)
  add({
    id: 'ac.lines',
    kind: 'pipe',
    layer: 'hvac',
    ru: 'Трассы хладагента',
    en: 'Refrigerant lines',
    material: 'refrigerant-pipe',
    description:
      'Две медные трубы рядом, каждая в своей изоляции. По толстой идёт газ, по тонкой жидкость. На стройке пару обматывают общей лентой, и издалека она похожа на одну трубу. Если изоляция порвана, на трубе летом собирается вода и капает с потолка.',
    geometry: lines,
    addedBy: 'mep.cooling',
    takeoff: [
      material('refrigerant-pipe', length, 'Σ длина трасс (пара труб)', {
        Трасс: [count, 'шт'],
        Длина: [length, 'м'],
      }),
    ],
    facts: {
      Длина: `${n(length, 1)} м пары труб`,
      Вид: 'медный цвет и зазор между трубами условные: на деле видна изоляция или лента',
      Монтаж: 'работа учтена в комплекте',
      Конденсат: 'отвод воды условно не показан',
    },
  })
}

const LOOP_SPACING = 0.15
const PIPE_Y = SIZE.floorInsulation + 0.009

/** Snake of a room: starts at the corridor side, bars run along the longer side. */
function loopPoints(room: Room, fromNorth: boolean): Vec3[] {
  const e = 0.14
  const [x0, x1] = [room.x0 + e, room.x1 - e]
  // Columns B2 and C2 stand in the north side of the southern rooms.
  const [z0, z1] = [room.z0 + e, room.z1 - (fromNorth ? 0.32 : e)]
  const points: Vec3[] = []
  const alongX = x1 - x0 >= z1 - z0
  const width = alongX ? z1 - z0 : x1 - x0
  const count = Math.floor(width / LOOP_SPACING) + 1
  for (let i = 0; i < count; i++) {
    const s = i * LOOP_SPACING
    if (alongX) {
      const z = fromNorth ? z1 - s : z0 + s
      const pair = [v3(x0, PIPE_Y, z), v3(x1, PIPE_Y, z)]
      points.push(...(i % 2 ? pair.reverse() : pair))
    } else {
      const x = x0 + s
      const pair = fromNorth ? [v3(x, PIPE_Y, z1), v3(x, PIPE_Y, z0)] : [v3(x, PIPE_Y, z0), v3(x, PIPE_Y, z1)]
      points.push(...(i % 2 ? pair.reverse() : pair))
    }
  }
  return points
}

function buildFloorHeating(ctx: BuildContext): void {
  const { add, plan } = ctx
  const boards = plan.rooms.flatMap((r) => floorParts(ctx, r).map((p) => slab(p, 0, SIZE.floorInsulation)))
  const area = planArea(boards)
  add({
    id: 'heating.insulation',
    kind: 'insulation',
    layer: 'insulation',
    ru: 'Утеплитель пола',
    en: 'Floor insulation',
    material: 'eps',
    description:
      'Плиты под тёплым полом направляют тепло вверх. В этом слое лежат и трубы воды; без него греется фундамент.',
    geometry: boards,
    addedBy: 'fin.heating',
    takeoff: [
      material('eps', area * SIZE.floorInsulation, 'площадь полов × толщина', {
        Площадь: [area, 'м²'],
        Толщина: [SIZE.floorInsulation, 'м'],
      }),
      material('pe-membrane', area, 'площадь полов, разделитель под стяжкой', { Площадь: [area, 'м²'] }),
      work('work-insulation', area, 'площадь полов', { Площадь: [area, 'м²'] }),
    ],
    facts: {
      Толщина: `${n(SIZE.floorInsulation)} м`,
      'Плёнка сверху': 'учтена в смете, в сцене не показана: она тоньше миллиметра',
      Упрощение: 'трубы воды показаны внутри плит',
    },
  })
  const corridor = roomById(plan, 'corridor')
  const heated: RoomId[] = [
    'living',
    'bedroom-1',
    'bedroom-2',
    'bedroom-3',
    'bathroom-1',
    'bathroom-2',
    'hall',
  ]
  const mx = corridor.x0 + 0.09
  heated.forEach((id, i) => {
    const room = roomById(plan, id)
    const fromNorth = id === 'living' || id === 'bedroom-1'
    const loop = loopPoints(room, fromNorth)
    const z = corridor.z0 + 0.2 + i * 0.05
    const first = loop[0]!
    const feed = [v3(mx, 0.5, z), v3(mx, PIPE_Y, z), v3(first.x, PIPE_Y, z)]
    const pipe = tube([...feed, ...loop], 0.008)
    const length = runLength([pipe])
    add({
      id: `heating.${id}`,
      kind: 'pipe',
      layer: 'hvac',
      ru: `Контур тёплого пола: ${room.name.ru.toLowerCase()}`,
      en: `Floor heating loop: ${room.name.en}`,
      material: 'underfloor-pipe',
      description:
        'По трубе идёт вода 30–40 °C, и греется весь пол. Соединений в стяжке быть не должно: их не починить.',
      geometry: [pipe],
      addedBy: 'fin.heating',
      takeoff: [
        material('underfloor-pipe', length, 'длина змейки + подводка', { 'Длина трубы': [length, 'м'] }),
        work('work-underfloor', room.area, 'площадь помещения', { Площадь: [room.area, 'м²'] }),
      ],
      facts: {
        Шаг: '150 мм (учебное значение)',
        Длина: `${n(length, 0)} м`,
        Контуров: length > 100 ? 'на деле делят на несколько: контур обычно короче 100 м' : '1',
      },
    })
  })
  const west = { axis: 'z', face: corridor.x0, dir: 1 } as const
  add({
    id: 'heating.manifold',
    kind: 'device',
    layer: 'hvac',
    ru: 'Коллектор тёплого пола',
    en: 'Heating manifold',
    description:
      'Раздаёт воду по контурам и даёт настроить каждую комнату. Коридор отдельно не греют: по нему идут все подводки.',
    geometry: [facingBox(west, corridor.z0 + 0.12, corridor.z0 + 0.62, 0.5, 0.95, 0.018, 0.13)],
    addedBy: 'fin.heating',
    takeoff: [work('work-device', 1, 'количество', { Количество: [1, 'шт'] })],
    facts: { 'Источник тепла': 'тепловой насос, условно не показан' },
  })
}
