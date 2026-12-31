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

function buildCooling(ctx: BuildContext, layout: HouseLayout, roof: RoofSurfaces): void {
  const { add, levels, plan } = ctx
  const lines: Primitive[] = []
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
    const cx = rx + (i - (count - 1) / 2) * 0.07
    const ox = rx + (i - (count - 1) / 2) * 1
    const z = plan.axesZ[1]! + 0.45 + i * 0.05
    const roofY = Math.max(roof.top(cx, rz), roof.top(ox, oz)) + 0.12
    const route: Vec3[] = [
      start,
      v3(start.x, y, start.z),
      ...(start.z > z
        ? [v3(cx, y, start.z)]
        : [v3(besideColumns(ctx, start.x), y, start.z), v3(besideColumns(ctx, start.x), y, z), v3(cx, y, z)]),
      v3(cx, y, rz),
      v3(cx, roofY, rz),
      v3(cx, roofY, rz + 0.3 + i * 0.05),
      v3(ox, roofY, rz + 0.3 + i * 0.05),
      v3(ox, roofY, oz - 0.2),
    ]
    lines.push(tube(route, 0.02))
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
  const length = runLength(lines)
  add({
    id: 'ac.lines',
    kind: 'pipe',
    layer: 'hvac',
    ru: 'Трассы хладагента',
    en: 'Refrigerant lines',
    material: 'refrigerant-pipe',
    description:
      'Две медные трубы в изоляции между блоками. Если изоляция порвана, на трубе летом собирается вода и капает с потолка.',
    geometry: lines,
    addedBy: 'mep.cooling',
    takeoff: [
      material('refrigerant-pipe', length, 'Σ длина трасс', { Трасс: [count, 'шт'], Длина: [length, 'м'] }),
    ],
    facts: {
      Длина: `${n(length, 1)} м`,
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
      work('work-insulation', area, 'площадь полов', { Площадь: [area, 'м²'] }),
    ],
    facts: { Толщина: `${n(SIZE.floorInsulation)} м`, Упрощение: 'трубы воды показаны внутри плит' },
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
