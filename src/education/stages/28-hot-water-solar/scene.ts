import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { sunForHouse, sunPosition } from '@/services/sun'

const look = (color: string, opacity?: number): MaterialLook => ({ color, pattern: 'plain', opacity })
const HOT = look('#d9482b')
const COLD = look('#3b82c4')
const WARM = look('#e8a13a')
const SUN = look('#f2b705')
const POWER = look('#2f9e44')
const STEEL = look('#8b949b')
const PANEL = look('#27364a')

const RAD = Math.PI / 180
const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const note = (id: string, label: string, labelAt: Vec3): OverlayItem => ({ id, label, labelAt })
const flow = (id: string, from: Vec3, to: Vec3, colour: MaterialLook, label?: string): OverlayItem => ({
  id,
  label,
  arrow: { from, to, flow: true, width: 0.08 },
  look: colour,
})
const solid = (
  id: string,
  geometry: Primitive[],
  colour: MaterialLook,
  label?: string,
  labelAt?: Vec3,
): OverlayItem => ({ id, geometry, look: colour, label, labelAt })
const box = (x: number, y: number, z: number, w: number, h: number, d: number): Primitive => ({
  type: 'box',
  center: v(x, y, z),
  size: v(w, h, d),
})
const tube = (points: Vec3[], radius: number): Primitive => ({ type: 'tube', points, radius })

/** Free-standing schemes stand south of the house and are seen from the south. */
const Z = -4
const FRONT = Z - 0.7

const TANK: OverlayItem[] = [
  solid('hot-layer', [{ type: 'cylinder', from: v(6, 1.9, Z), to: v(6, 2.9, Z), radius: 0.75 }], HOT),
  solid('warm-layer', [{ type: 'cylinder', from: v(6, 1.2, Z), to: v(6, 1.9, Z), radius: 0.75 }], WARM),
  solid('cold-layer', [{ type: 'cylinder', from: v(6, 0.2, Z), to: v(6, 1.2, Z), radius: 0.75 }], COLD),
  note('top', 'Верх: не холоднее 60 °C', v(6, 2.6, Z - 0.75)),
  note('bottom', 'Низ: холодная вода', v(6, 0.6, Z - 0.75)),
  solid('hot-pipe', [tube([v(6, 2.9, Z), v(6, 3.2, Z), v(8.6, 3.2, Z), v(8.6, 2, Z)], 0.07)], HOT),
  solid(
    'cold-pipe',
    [tube([v(8.6, 0, Z), v(8.6, 1.5, Z)], 0.07), tube([v(8.6, 0, Z), v(6, 0, Z)], 0.07)],
    COLD,
  ),
  solid(
    'valve',
    [{ type: 'sphere', center: v(8.6, 1.75, Z), radius: 0.28 }],
    STEEL,
    'Смесительный клапан',
    v(8.6, 2.05, Z),
  ),
  flow('tap', v(8.9, 1.75, Z), v(10.1, 1.75, Z), WARM, 'К душу: не горячее 44 °C'),
  flow('supply', v(9.9, 0, Z), v(8.7, 0, Z), COLD, 'Холодный ввод'),
]

const SIPHON: OverlayItem[] = [
  solid('collector', [tube([v(5.2, 0.4, Z), v(7.6, 1.9, Z)], 0.16)], PANEL, 'Коллектор', v(6.1, 0.95, Z)),
  solid(
    'tank',
    [{ type: 'cylinder', from: v(8.7, 2.75, Z - 0.6), to: v(8.7, 2.75, Z + 0.6), radius: 0.6 }],
    STEEL,
  ),
  note('tank-label', 'Бак выше коллектора', v(8.7, 3.3, Z)),
  solid('up', [tube([v(7.6, 1.9, Z), v(7.75, 3, Z), v(8.15, 3, Z)], 0.06)], HOT),
  solid('down', [tube([v(8.6, 2.2, Z), v(8.6, 0.2, Z), v(5.2, 0.2, Z), v(5.2, 0.4, Z)], 0.06)], COLD),
  flow('rise', v(5.6, 1.15, FRONT), v(7.2, 2.15, FRONT), HOT, 'Горячая легче: вверх'),
  flow('sink', v(8.2, 1.9, FRONT), v(8.2, 0.55, FRONT), COLD, 'Холодная тяжелее: вниз'),
  flow('sun', v(4.6, 3.3, Z), v(6, 1.7, Z), SUN, 'Солнце'),
]

/** Side view: south on the left. The noon sun of June and December falls on a tilted and on a flat panel. */
function tiltScheme(): OverlayItem[] {
  const ray = (id: string, x: number, y: number, month: number, colour: MaterialLook, label?: string) => {
    const altitude = sunPosition(month, 12).altitude * RAD
    const from = v(x - 2.3 * Math.cos(altitude), y + 2.3 * Math.sin(altitude), Z)
    const to = v(x - 0.12 * Math.cos(altitude), y + 0.12 * Math.sin(altitude), Z)
    return flow(id, from, to, colour, label)
  }
  const panel = (id: string, x: number, tilt: number, label: string) => {
    const dx = 0.75 * Math.cos(tilt * RAD)
    const dy = 0.75 * Math.sin(tilt * RAD)
    return solid(
      id,
      [tube([v(x - dx, 1 - dy, Z), v(x + dx, 1 + dy, Z)], 0.07)],
      PANEL,
      label,
      v(x + 0.3, 0.75, Z),
    )
  }
  return [
    solid('roof', [box(7.5, 0.1, Z, 6, 0.15, 1.2)], look('#b9b4aa')),
    panel('steep', 6.3, 35, 'Наклон 35°'),
    panel('low', 9.3, 5, 'Почти плоско'),
    ray('winter-1', 6.3, 1, 12, COLD, 'Зимний полдень'),
    ray('summer-1', 6.3, 1, 6, SUN, 'Летний полдень'),
    ray('winter-2', 9.3, 1, 12, COLD),
    ray('summer-2', 9.3, 1, 6, SUN),
    note('glance', 'Зимой луч скользит', v(8.7, 1.1, Z)),
    note('south', 'Юг', v(4.7, 0.2, Z)),
  ]
}

/** Hour by hour, relative heights. Production follows the height of the sun, consumption is a teaching assumption. */
function dayScheme(): OverlayItem[] {
  const load = [0.35, 0.5, 0.45, 0.35, 0.4, 0.5, 0.6, 0.6, 0.55, 0.6, 0.8, 1.15, 1.5, 1.6, 1.3]
  const produced = load.map((_, i) => 2.4 * Math.max(0, Math.sin(sunPosition(6, 6 + i).altitude * RAD)))
  const x = (i: number) => 5 + i * 0.36
  const bar = (i: number, height: number, z: number) =>
    box(x(i), height / 2, z, 0.26, Math.max(height, 0.02), 0.25)
  return [
    solid(
      'produced',
      produced.map((h, i) => bar(i, h, Z + 0.35)),
      SUN,
      'Дают панели',
      v(x(5), 2.45, Z),
    ),
    solid(
      'used',
      load.map((h, i) => bar(i, h, Z)),
      look('#3b6ea8'),
      'Берёт дом',
      v(x(12.6), 1.65, Z),
    ),
    note('surplus', 'Лишнее уходит в сеть', v(x(6), 1.3, Z)),
    note('evening', 'Вечером берём из сети', v(x(13), 0.5, Z - 0.2)),
    note('morning', '6 часов', v(x(0), -0.1, Z)),
    note('night', '20 часов', v(x(14), -0.1, Z)),
  ]
}

export const overlays: StageOverlays = ({ model }) => {
  const { length: L, width: W, orientation } = model.params
  const parts = (id: string) => model.elements.find((element) => element.id === id)?.geometry ?? []
  const boxes = (id: string) => parts(id).flatMap((part) => (part.type === 'box' ? [part.center] : []))
  const roofY = model.params.storeyHeight + 0.6
  const middle = v(L / 2, roofY, W / 2)

  const sunPoint = (month: number, hour: number, radius: number) => {
    const { azimuth, altitude } = sunForHouse(month, hour, orientation)
    const flat = radius * Math.cos(altitude * RAD)
    return {
      altitude,
      point: v(
        middle.x + flat * Math.sin(azimuth * RAD),
        middle.y + radius * Math.sin(altitude * RAD),
        middle.z + flat * Math.cos(azimuth * RAD),
      ),
    }
  }
  const path = (month: number, colour: MaterialLook, label: string): OverlayItem[] => {
    const points: Vec3[] = []
    for (let hour = 4.5; hour <= 19.5; hour += 0.5) {
      const { altitude, point } = sunPoint(month, hour, 11)
      if (altitude > 0) points.push(point)
    }
    const noon = sunPoint(month, 12, 11).point
    return [
      solid(`path-${month}`, [tube(points, 0.05)], colour),
      solid(`sun-${month}`, [{ type: 'sphere', center: noon, radius: 0.45 }], colour, label, noon),
    ]
  }

  const supports = boxes('solar.supports')[0] ?? v(1.2, roofY, 7)
  const inverter = boxes('solar.inverter')[0]
  const panel = boxes('electrical.panel')[0] ?? v(2.2, 1.6, 8.6)
  // The cable of the inverter ends at the box beside the meter, outside on the north wall.
  const joint =
    parts('solar.ac-cable')
      .flatMap((part) => (part.type === 'tube' ? part.points : []))
      .at(-1) ?? v(1.1, 0.9, W + 0.3)
  // Labels stand beside the boxes, each on a line of its own: on the boxes they would hide them.
  // They are short, because a phone shows them next to each other.
  function cutOff(): OverlayItem[] {
    const [receiver] = boxes('solar.receiver')
    const [contactor] = boxes('solar.contactor')
    const breaker = boxes('power.breaker')[1]
    if (!receiver || !contactor || !breaker || !inverter)
      return [note('no-pv', 'В доме без панелей приёмника и контактора нет', v(1, 1.8, W + 0.3))]
    const near = Math.max(receiver.z, contactor.z, breaker.z) + 0.04
    const aside = (id: string, label: string, from: Vec3, x: number, y: number): OverlayItem => {
      const to = v(from.x + x, from.y + y, near)
      return solid(id, [tube([from, to], 0.004)], STEEL, label, to)
    }
    return [
      {
        id: 'command',
        arrow: {
          from: v(receiver.x + 0.1, receiver.y + 0.5, near),
          to: v(receiver.x + 0.02, receiver.y + 0.09, near),
          flow: true,
          width: 0.025,
        },
        look: HOT,
      },
      note('command-label', '1. Команда', v(receiver.x + 0.1, receiver.y + 0.53, near)),
      aside('receiver', '2. Приёмник', receiver, 0.18, -0.46),
      aside('contactor', '3. Контактор: выкл.', contactor, 0.3, -0.34),
      note('inverter', 'Инвертор', v(inverter.x + 0.34, inverter.y + 0.12, near)),
      aside('house', 'Дом: вкл.', breaker, -0.32, -0.24),
    ]
  }
  const lines = (id: string) => parts(id).flatMap((part) => (part.type === 'tube' ? [part.points] : []))
  /** A label above a device, joined to it by a thin line. */
  const tag = (id: string, label: string, at: Vec3, up: number): OverlayItem => {
    const to = v(at.x, at.y + up, at.z)
    return solid(id, [tube([at, to], 0.006)], STEEL, label, to)
  }
  function waterWay(): OverlayItem[] {
    const [fill, , back] = lines('water.roof-pipes')
    const pump = boxes('water.pump-cover')[0]
    const inlet = fill?.at(-1)
    if (!fill || !inlet || !back || !pump) return []
    // The run along the parapet, then the place where the way back drops into the house.
    const start = fill[1]!
    const drop = back.at(-2)!
    return [
      flow(
        'fill',
        v(start.x + 0.3, start.y + 0.12, start.z),
        v(start.x + 1.5, start.y + 0.12, start.z),
        COLD,
      ),
      note('fill-label', '1. Вода с улицы', v(start.x + 1.6, start.y + 0.25, start.z)),
      tag('tank', '2. Бак: запас', inlet, 0.45),
      tag('pump', '3. Насос: напор', pump, 0.6),
      flow('home', v(drop.x, drop.y + 0.95, drop.z), v(drop.x, drop.y + 0.1, drop.z), POWER, '4. В дом'),
    ]
  }
  function heaterLine(): OverlayItem[] {
    const line = lines('cable.water-heater')[0]
    const device = boxes('device.water-heater')[0]
    const end = lines('cable.water-roof')[0]?.at(-1)
    if (!line?.[0] || !device || !end) return []
    return [
      note('breaker', '1. Свой автомат в щите', line[0]),
      note('switch', '2. Выключатель с лампочкой', device),
      tag('heater', '3. Нагреватель внутри бака', end, 0.9),
    ]
  }
  function energy(): OverlayItem[] {
    const board = [
      note('board', 'Щит', v(panel.x, panel.y - 0.25, panel.z)),
      flow('house', v(panel.x + 0.3, 1.5, panel.z - 0.4), v(8, 1.5, 5.5), POWER, 'Сначала в дом'),
    ]
    const [street, meter] = [v(joint.x, 0.9, joint.z + 4), v(joint.x, 0.9, joint.z + 0.3)]
    const grid = look('#2f6fb0')
    if (!inverter) return [...board, flow('grid', street, meter, grid, 'Панелей нет: весь ток из сети')]
    // Over the parapet and down the wall, as the cable goes.
    const edge = Math.max(
      ...parts('solar.pv-cable').flatMap((p) => (p.type === 'tube' ? p.points.map((q) => q.y) : [])),
    )
    const front = inverter.z + 0.15
    return [
      flow('dc', v(2.9, edge + 0.2, 1.6), v(inverter.x, edge + 0.2, front), SUN, 'Постоянный ток'),
      flow('dc-down', v(inverter.x, edge + 0.1, front), v(inverter.x, inverter.y + 0.5, front), SUN),
      note('inverter', 'Инвертор', inverter),
      note('joint', 'Здесь солнце встречает сеть', joint),
      ...board,
      flow('grid', meter, street, grid, 'Излишек в сеть'),
    ]
  }
  const rows = parts('solar.pv')
    .flatMap((part) => (part.type === 'prism' ? [] : part.type === 'box' ? [part.center] : []))
    .map((point) => point.z)
  const firstRow = rows.length ? Math.min(...rows) : 1.3

  const list: Overlay[] = [
    { id: 'tank', title: 'Бак и смесительный клапан', items: TANK },
    {
      id: 'sun-path',
      title: 'Путь солнца над домом',
      items: [
        ...path(12, COLD, 'Декабрь, полдень'),
        ...path(3, WARM, 'Март, полдень'),
        ...path(6, HOT, 'Июнь, полдень'),
        note('east', 'Восток', v(L + 3, 0.2, W / 2)),
        note('west', 'Запад', v(-3, 0.2, W / 2)),
      ],
    },
    { id: 'tilt', title: 'Угол и лучи', items: tiltScheme() },
    {
      id: 'supports',
      title: 'Опоры до ковра',
      items: [
        note('base', 'Опора стоит на плите', supports),
        flow('uplift', v(L * 0.4, roofY - 0.2, 1.6), v(L * 0.4, roofY + 1.3, 1.6), COLD, 'Ветер тянет вверх'),
        flow('load', v(2.1, roofY + 1.9, 8.3), v(2.1, roofY + 0.3, 8.3), HOT, 'Бак давит вниз'),
      ],
    },
    { id: 'water-way', title: 'Путь холодной воды', items: waterWay() },
    { id: 'heater-line', title: 'Линия нагревателя', items: heaterLine() },
    { id: 'siphon', title: 'Круг без насоса', items: SIPHON },
    {
      id: 'pv-rows',
      title: 'Ряды, тень и воздух',
      items: [
        flow(
          'wind',
          v(12.6, roofY - 0.1, firstRow + 0.4),
          v(9.6, roofY - 0.1, firstRow + 0.4),
          COLD,
          'Воздух под панелью',
        ),
        note('gap', 'Промежуток от тени', v(L * 0.45, roofY - 0.1, firstRow + 1.45)),
        flow(
          'sun',
          v(L * 0.5, roofY + 3, -1.6),
          v(L * 0.5, roofY + 0.35, firstRow + 0.3),
          SUN,
          'Солнце с юга',
        ),
      ],
    },
    {
      id: 'energy',
      title: 'Путь электричества',
      items: energy(),
    },
    { id: 'cut-off', title: 'EAC отключила панели', items: cutOff() },
    { id: 'day', title: 'Один июньский день', items: dayScheme() },
  ]
  return list
}
