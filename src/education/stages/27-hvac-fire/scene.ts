import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'

const look = (color: string, opacity?: number): MaterialLook => ({ color, pattern: 'plain', opacity })
const FRESH = look('#2f8fc4')
const STALE = look('#a8783a')
const HOT = look('#d9482b')
const COLD = look('#3b82c4')
const EXIT = look('#2f9e44')
const SMOKE = look('#4b4f55', 0.6)
const COPPER: MaterialLook = { color: '#b5652f', pattern: 'metal' }
const WALL = look('#cbb9a8')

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

/**
 * A piece of the line set, ten times larger: copper 9.5 and 6.4 mm, 10 mm of insulation on each, tape around both.
 * Cut in steps towards the east, so that every layer shows. The bare pipes differ in length to leave room for both
 * labels on a phone.
 */
function lineSet(x: number, y: number, z: number): OverlayItem[] {
  const [gas, liquid] = [0.148, 0.132]
  const pipe = (from: number, to: number, dz: number, radius: number): Primitive => ({
    type: 'cylinder',
    from: v(x + from, y, z + dz),
    to: v(x + to, y, z + dz),
    radius,
  })
  return [
    solid(
      'set-tape',
      [
        pipe(-0.8, 0, -gas, gas + 0.012),
        pipe(-0.8, 0, liquid, liquid + 0.012),
        box(x - 0.4, y, z - 0.008, 0.8, 2 * liquid + 0.024, gas + liquid),
      ],
      look('#eceae4'),
      'Общая лента',
      v(x - 0.6, y + 0.16, z),
    ),
    solid('set-insulation', [pipe(0, 0.5, -gas, gas), pipe(0, 0.5, liquid, liquid)], look('#5b6168')),
    solid('set-liquid', [pipe(0.5, 1.3, liquid, 0.032)], COPPER, 'Жидкость', v(x + 1.3, y, z + liquid)),
    solid('set-gas', [pipe(0.5, 2.2, -gas, 0.0475)], COPPER, 'Газ', v(x + 2.2, y, z - gas)),
    note('set-insulation-label', 'Изоляция', v(x + 0.08, y + gas, z - gas)),
  ]
}

/** Free-standing schemes stand south of the house and are seen from the south. */
const Z = -4
const FRONT = Z - 0.55

const COOLING: OverlayItem[] = [
  solid('wall', [box(7.5, 1.2, Z, 0.3, 3.4, 1)], WALL, 'Стена', v(7.5, 2.95, Z)),
  solid('indoor', [box(5.9, 2.1, Z, 1.4, 0.5, 0.4)], look('#e8edf0'), 'Внутренний блок', v(5.9, 2.4, Z)),
  solid('outdoor', [box(9.2, 0.7, Z, 1.3, 1.1, 0.5)], look('#dfe4e7'), 'Наружный блок', v(9.2, 1.28, Z)),
  solid(
    'gas',
    [{ type: 'tube', points: [v(6.6, 2.2, Z), v(8.9, 2.2, Z), v(8.9, 1.25, Z)], radius: 0.06 }],
    COPPER,
  ),
  solid(
    'liquid',
    [
      {
        type: 'tube',
        points: [v(8.55, 0.6, Z), v(8.2, 0.6, Z), v(8.2, 1.95, Z), v(6.6, 1.95, Z)],
        radius: 0.04,
      },
    ],
    COPPER,
  ),
  flow('heat-in', v(5.4, 0.5, FRONT), v(5.8, 1.75, FRONT), HOT, 'Тепло комнаты'),
  flow('heat-out', v(9.6, 0.7, FRONT), v(10.9, 0.7, FRONT), HOT, 'Тепло на улицу'),
  flow('drain', v(6.45, 1.8, FRONT), v(6.95, -0.4, FRONT), COLD, 'Конденсат'),
  note('gas-label', 'Газ', v(8.9, 2.26, Z)),
  note('liquid-label', 'Жидкость', v(8.2, 0.7, Z)),
]

const FLOOR: OverlayItem[] = [
  solid('slab', [box(7.5, 0.2, Z, 5, 0.6, 1.6)], look('#a7abad'), 'Бетонная плита', v(9.2, 0.2, Z - 0.8)),
  solid('insulation', [box(7.5, 0.75, Z, 5, 0.5, 1.6)], look('#e8b04b'), 'Утеплитель', v(9.2, 0.75, Z - 0.8)),
  solid('screed', [box(7.5, 1.3, Z + 0.05, 5, 0.6, 1.5)], look('#c9c5bb'), 'Стяжка', v(9.2, 1.4, Z - 0.8)),
  solid(
    'pipes',
    [5.7, 6.6, 7.5, 8.4, 9.3].map((x) => ({
      type: 'cylinder' as const,
      from: v(x, 1.2, Z - 0.85),
      to: v(x, 1.2, Z + 0.7),
      radius: 0.12,
    })),
    HOT,
    'Труба с тёплой водой',
    v(5.7, 1.2, Z - 0.85),
  ),
  solid('tile', [box(7.5, 1.67, Z, 5, 0.14, 1.6)], look('#e6dcc8'), 'Плитка', v(9.2, 1.67, Z - 0.8)),
  ...[5.7, 6.6, 7.5, 8.4].map((x, i) =>
    flow(`up-${i}`, v(x, 1.85, Z), v(x, 3, Z), HOT, i === 2 ? 'Почти всё тепло вверх' : undefined),
  ),
  flow('down', v(7, 0.4, Z - 0.9), v(7, -0.4, Z - 0.9), HOT, 'Малая часть вниз'),
]

const smokeRooms = (closed: boolean): OverlayItem[] => [
  solid(
    'shell',
    [
      box(7.5, 0, Z, 6.2, 0.12, 1.4),
      box(7.5, 2.7, Z, 6.2, 0.12, 1.4),
      box(4.45, 1.35, Z, 0.12, 2.7, 1.4),
      box(10.55, 1.35, Z, 0.12, 2.7, 1.4),
      box(7.5, 2.35, Z, 0.12, 0.6, 1.4),
    ],
    WALL,
  ),
  solid(
    'fire',
    [{ type: 'cylinder', from: v(5.3, 0.06, Z), to: v(5.3, 0.9, Z), radius: 0.3, radiusTo: 0.02 }],
    look('#f97316'),
    'Очаг',
    v(5.3, 0.5, Z),
  ),
  flow('rise', v(5.3, 1, FRONT), v(5.3, 2.3, FRONT), HOT, 'Дым поднимается'),
  solid('smoke', [box(5.97, 2.1, Z, 2.9, 1.05, 1.3)], SMOKE),
  solid('bed', [box(9.6, 0.35, Z, 1.5, 0.45, 1)], look('#7c93ab'), 'Спальня', v(9.6, 0.6, Z)),
  ...(closed
    ? [
        solid(
          'door',
          [box(7.5, 1.05, Z, 0.08, 1.98, 1.2)],
          look('#8a5a34'),
          'Дверь закрыта',
          v(7.5, 1.05, Z - 0.6),
        ),
        note('time', 'Здесь ещё можно дышать', v(9.1, 1.7, Z)),
      ]
    : [
        solid('smoke-in', [box(9.03, 2.05, Z, 2.9, 1.15, 1.3)], SMOKE),
        flow('pass', v(6.7, 1.75, FRONT), v(8.6, 1.75, FRONT), STALE, 'Дым идёт в спальню'),
      ]),
]

export const overlays: StageOverlays = ({ model }) => {
  const { length: L, width: W } = model.params
  const room = (id: string) => model.rooms.find((item) => item.id === id) ?? model.rooms[0]!
  const at = (id: string, y: number, dx = 0, dz = 0) => {
    const r = room(id)
    return v((r.x0 + r.x1) / 2 + dx, y, (r.z0 + r.z1) / 2 + dz)
  }
  const parts = (id: string) => model.elements.find((element) => element.id === id)?.geometry ?? []
  const boxes = (id: string) => parts(id).flatMap((part) => (part.type === 'box' ? [part.center] : []))
  const corridorZ = at('corridor', 0).z
  const Y = 1.2
  const living = room('living')
  const manifold = boxes('heating.manifold')[0] ?? v(0.32, 0.73, 5.3)
  const indoor = boxes('ac.indoor.bedroom-2')[0] ?? v(11.6, 2.4, 8.2)
  const outdoor = boxes('ac.outdoor')[0] ?? v(10.8, 3.7, 8.4)
  const alarms = model.elements
    .filter((element) => element.id === 'detector.smoke')
    .flatMap((element) => element.geometry)
    .flatMap((part) => (part.type === 'cylinder' ? [part.from] : []))

  const list: Overlay[] = [
    {
      id: 'air-path',
      title: 'Путь воздуха через дом',
      items: [
        flow('in-1', v(L + 1.1, Y, 2.5), at('bedroom-1', Y), FRESH, 'Приток в спальню'),
        flow('in-2', v(L + 1.1, Y, 7.4), at('bedroom-2', Y), FRESH),
        flow('in-living', v(living.x0 + 3, Y, -1.1), at('living', Y, -1), FRESH, 'Приток в гостиную'),
        flow('under-1', at('bedroom-1', Y, -1.2, 0.8), v(10.7, Y, corridorZ), FRESH),
        flow('under-2', at('bedroom-2', Y, -0.8), v(10.9, Y, corridorZ + 0.15), FRESH),
        flow('corridor', v(10.4, Y, corridorZ), v(7.9, Y, corridorZ), STALE, 'Под дверями и по коридору'),
        flow('out-1', v(7.4, Y, corridorZ), at('bathroom-1', Y, 0.2, 0.6), STALE, 'Вытяжка в санузлах'),
        flow('out-2', v(5.2, Y, corridorZ), at('bathroom-2', Y, 0, 0.6), STALE),
      ],
    },
    {
      id: 'extract',
      title: 'Вытяжка сквозь крышу',
      items: [
        flow('bath', v(7.6, 1.2, 8.17), v(7.6, 2.6, 8.17), STALE, 'Влажный воздух'),
        flow('bath-out', v(7.6, 4.3, 8.17), v(7.6, 5.1, 8.17), STALE),
        flow('hob', v(7.85, 1.2, 4.55), v(7.85, 2.3, 4.55), STALE, 'Пар и жир от плиты'),
        flow('hob-out', v(7.85, 4.3, 4.55), v(7.85, 5.1, 4.55), STALE, 'Наружу, не под крышу'),
      ],
    },
    { id: 'heat-pump', title: 'Как переносят тепло', items: COOLING },
    {
      id: 'ac-lines',
      title: 'Блоки и трассы',
      items: [
        note('indoor', 'Внутренний блок', indoor),
        note('outdoor', 'Наружные блоки на крыше', v(outdoor.x + 1, outdoor.y + 0.4, outdoor.z)),
        flow('blow', v(indoor.x + 0.2, 2.2, indoor.z), v(indoor.x + 2, 1.3, indoor.z), COLD, 'Не на кровать'),
        // Hangs in front of the camera of this step, whatever the size of the house.
        ...lineSet(15.8, 3.3, 2.1),
      ],
    },
    {
      id: 'loops',
      title: 'Свой контур в каждой комнате',
      items: [
        note('manifold', 'Коллектор пола', manifold),
        note('living', 'Контур гостиной', at('living', 0.1)),
        note('bed', 'Контур спальни', at('bedroom-1', 0.1)),
      ],
    },
    { id: 'floor-heat', title: 'Куда идёт тепло пола', items: FLOOR },
    { id: 'smoke-open', title: 'Дверь открыта', items: smokeRooms(false) },
    { id: 'smoke-closed', title: 'Дверь закрыта', items: smokeRooms(true) },
    {
      id: 'escape',
      title: 'Датчики и пути выхода',
      items: [
        ...alarms.map((point, i) =>
          solid(
            `alarm-${i}`,
            [
              {
                type: 'cylinder',
                from: v(point.x, 1.4, point.z),
                to: v(point.x, 1.5, point.z),
                radius: 0.22,
              },
            ],
            HOT,
            i === 0 ? 'Датчик дыма' : undefined,
          ),
        ),
        flow('way-1', at('bedroom-1', Y, -1.4, 0.6), v(10.7, Y, corridorZ), EXIT),
        flow('way-2', v(10.5, Y, corridorZ), v(3.7, Y, corridorZ), EXIT, 'Путь 1: через коридор'),
        flow('way-3', v(3.4, Y, corridorZ + 0.3), v(3.4, Y, W + 1.2), EXIT, 'Входная дверь'),
        flow(
          'way-4',
          at('bedroom-1', Y, 0.8, -0.4),
          v(L + 1.3, Y, at('bedroom-1', 0).z - 0.4),
          EXIT,
          'Путь 2: окно',
        ),
        flow('way-5', at('living', Y, 0, -1), v(at('living', 0).x, Y, -1.3), EXIT, 'Терраса'),
      ],
    },
  ]
  return list
}
