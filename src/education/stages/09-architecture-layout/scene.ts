import type { Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import type { MaterialLook } from '@/domain/catalog'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { sunAt, towardsSun } from './sun'

const look = (color: string, opacity?: number): MaterialLook => ({ color, pattern: 'plain', opacity })
const DAY = look('#f2b134')
const NIGHT = look('#5b7db1')
const SERVICE = look('#6aa79b')
const ROUTE = look('#c2410c')
const SUMMER = look('#e2562b')
const WINTER = look('#2f7fb8')
const EQUINOX = look('#d9a400')

const p = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const tube = (radius: number, ...points: Vec3[]): Primitive => ({ type: 'tube', radius, points })
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Primitive => ({
  type: 'box',
  center: p((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: p(x1 - x0, y1 - y0, z1 - z0),
})
const along = (from: Vec3, v: Vec3, t: number): Vec3 =>
  p(from.x + v.x * t, from.y + v.y * t, from.z + v.z * t)
/** Height of labels and marks on a plan cut 1.3 m above the slab. */
const FLOOR = 0.2

export const overlays: StageOverlays = ({ model }) => {
  const { length, width, orientation } = model.params
  const room = (id: string) => model.rooms.find((r) => r.id === id)
  const centre = (id: string, y = FLOOR + 0.25): Vec3 => {
    const r = room(id)
    return r ? p((r.x0 + r.x1) / 2, y, (r.z0 + r.z1) / 2) : p(length / 2, y, width / 2)
  }
  const tiles = (ids: string[]): Primitive[] =>
    model.rooms
      .filter((r) => ids.includes(r.id))
      .map((r) => box(r.x0 + 0.05, FLOOR, r.z0 + 0.05, r.x1 - 0.05, FLOOR + 0.06, r.z1 - 0.05))

  // 144 m2 each: 12 x 12, 6 x 24 and an L.
  const massing: Overlay = {
    id: 'massing',
    title: 'Одна площадь, три формы',
    items: [
      {
        id: 'compact',
        label: 'Компактный: меньше стен',
        labelAt: p(6, 3.3, 6),
        geometry: [box(0, 0, 0, 12, 3.3, 12)],
        look: look('#8fb573'),
      },
      {
        id: 'long',
        label: 'Вытянутый: свет в каждой комнате',
        labelAt: p(6, 3.3, -9),
        geometry: [box(-6, 0, -12, 18, 3.3, -6)],
        look: look('#e0b25a'),
      },
      {
        id: 'angle',
        label: 'Г-образный: защищённый двор',
        labelAt: p(20.5, 3.3, 12.5),
        geometry: [box(16, 0, 9, 28, 3.3, 15), box(16, 0, -3, 22, 3.3, 9)],
        look: look('#8aa9d6'),
      },
      {
        id: 'yard',
        label: 'Двор',
        labelAt: p(25, 0.1, 4),
        geometry: [box(22.2, 0, -2, 28, 0.1, 8.8)],
        look: look('#9ac47c', 0.7),
      },
    ],
  }

  const zones: Overlay = {
    id: 'zones',
    title: 'Зоны дома',
    items: [
      {
        id: 'day',
        label: 'День: гостиная и кухня',
        labelAt: centre('living'),
        geometry: tiles(['living']),
        look: DAY,
      },
      {
        id: 'night',
        label: 'Ночь: спальни',
        labelAt: centre('bedroom-1'),
        geometry: tiles(['bedroom-1', 'bedroom-2', 'bedroom-3']),
        look: NIGHT,
      },
      {
        id: 'service',
        label: 'Вода и техника',
        labelAt: centre('bathroom-1'),
        geometry: tiles(['bathroom-1', 'bathroom-2', 'technical']),
        look: SERVICE,
      },
      {
        id: 'link',
        label: 'Связи',
        labelAt: centre('corridor'),
        geometry: tiles(['corridor', 'hall']),
        look: look('#d6d3c9'),
      },
    ],
  }

  const hall = centre('hall')
  const corridor = centre('corridor')
  const living = centre('living')
  const frame = model.elements.find((e) => e.id === 'window.dining-terrace')?.geometry ?? []
  const frameX = frame.flatMap((part) => (part.type === 'box' ? [part.center.x] : []))
  const southWindow = frameX.length ? (Math.min(...frameX) + Math.max(...frameX)) / 2 : length / 2
  const y = FLOOR + 0.35
  const turn = p(hall.x, y, corridor.z)
  const routes: Overlay = {
    id: 'routes',
    title: 'Маршруты',
    items: [
      {
        id: 'in',
        label: 'Вход с покупками',
        labelAt: p(hall.x, y, width + 1),
        arrow: { from: p(hall.x, y, width + 1.8), to: p(hall.x, y, corridor.z + 0.1), width: 0.16 },
        look: ROUTE,
      },
      {
        id: 'kitchen',
        label: 'К кухне и столу',
        labelAt: p(5.6, y, living.z + 0.9),
        arrow: { from: turn, to: p(5.6, y, living.z + 0.9), width: 0.2 },
        look: ROUTE,
      },
      {
        id: 'night',
        label: 'Ночной путь',
        labelAt: p(7.4, y, corridor.z),
        arrow: {
          from: p(centre('bedroom-3').x, 1.2, corridor.z),
          to: p(centre('bathroom-1').x, 1.2, corridor.z),
          width: 0.2,
        },
        look: NIGHT,
      },
      {
        id: 'to-bath',
        arrow: {
          from: p(centre('bathroom-1').x, 1.2, corridor.z),
          to: p(centre('bathroom-1').x, 1.2, centre('bathroom-1').z),
          width: 0.2,
        },
        look: NIGHT,
      },
      {
        id: 'garden',
        label: 'На террасу',
        labelAt: p(6.5, y, -1.6),
        arrow: { from: p(6.5, y, living.z - 0.4), to: p(6.5, y, -2), width: 0.16 },
        look: DAY,
      },
    ],
  }

  // Compass: the house keeps its place on the screen, true north turns.
  const rad = (orientation * Math.PI) / 180
  const north = p(-Math.sin(rad), 0, Math.cos(rad))
  const hub = p(length + 4, 0.4, width + 2)
  const atHour = (month: number, hour: number, distance: number, height: number): Vec3 => {
    const { azimuth } = sunAt(month, hour, orientation)
    const a = (azimuth * Math.PI) / 180
    return p(length / 2 + Math.sin(a) * distance, height, width / 2 + Math.cos(a) * distance)
  }
  const sides: Overlay = {
    id: 'sides',
    title: 'Что приходит с каждой стороны',
    items: [
      {
        id: 'north',
        label: 'Север',
        labelAt: along(hub, north, 3.4),
        arrow: { from: hub, to: along(hub, north, 3.2), width: 0.24 },
        look: look('#1f2937'),
      },
      {
        id: 'morning',
        label: 'Утреннее солнце',
        labelAt: atHour(3, 8, 14, 3.2),
        arrow: { from: atHour(3, 8, 14.5, 4), to: atHour(3, 8, 9.5, 1.6), width: 0.3 },
        look: EQUINOX,
      },
      {
        id: 'noon',
        label: 'Полдень',
        labelAt: atHour(3, 12, 11, 6.5),
        arrow: { from: atHour(3, 12, 11, 6.5), to: atHour(3, 12, 6, 2), width: 0.3 },
        look: SUMMER,
      },
      {
        id: 'evening',
        label: 'Низкое вечернее солнце',
        labelAt: atHour(6, 17, 14, 3),
        arrow: { from: atHour(6, 17, 14.5, 3.6), to: atHour(6, 17, 9, 1.4), width: 0.3 },
        look: SUMMER,
      },
      {
        id: 'street',
        label: 'Шум с улицы',
        labelAt: p(11, 1.2, width + 7),
        arrow: { from: p(11, 1.2, width + 8), to: p(11, 1.2, width + 2), flow: true, width: 0.26 },
        look: look('#6b7280'),
      },
    ],
  }

  const middle = p(length / 2, 0, width / 2)
  const R = 15
  const arc = (month: number): Vec3[] =>
    Array.from({ length: 57 }, (_, i) => 5 + i * 0.25)
      .filter((hour) => sunAt(month, hour).altitude > 0)
      .map((hour) => along(middle, towardsSun(month, hour, orientation), R))
  const day = (id: string, month: number, name: string, material: MaterialLook): OverlayItem[] => {
    const noon = along(middle, towardsSun(month, 12, orientation), R)
    return [
      { id: `${id}-path`, geometry: [tube(0.09, ...arc(month))], look: material },
      {
        id: `${id}-noon`,
        label: `${name}: ${Math.round(sunAt(month, 12).altitude)}°`,
        labelAt: p(noon.x, noon.y + 0.6, noon.z),
        geometry: [{ type: 'sphere', center: noon, radius: 0.6 }],
        look: material,
      },
    ]
  }
  const sunPath: Overlay = {
    id: 'sun-path',
    title: 'Путь солнца: 21 июня, марта и декабря',
    items: [
      ...day('summer', 6, 'Полдень июня', SUMMER),
      ...day('spring', 3, 'Полдень марта', EQUINOX),
      ...day('winter', 12, 'Полдень декабря', WINTER),
      {
        id: 'north',
        label: 'Север',
        labelAt: along(p(middle.x, 0.4, middle.z), north, 16.2),
        arrow: {
          from: along(p(middle.x, 0.4, middle.z), north, 11),
          to: along(p(middle.x, 0.4, middle.z), north, 16),
          width: 0.24,
        },
        look: look('#1f2937'),
      },
    ],
  }

  // Rays in the cut through the dining window (x = 7.5); the south wall faces -z.
  const X = length / 2
  const eave = 1.1
  const summer = Math.tan((sunAt(6, 12).altitude * Math.PI) / 180)
  const winter = Math.tan((sunAt(12, 12).altitude * Math.PI) / 180)
  const ray = (tan: number, z: number, atY: number, back: number): OverlayItem['arrow'] => ({
    from: p(X, atY + back * tan, z - back),
    to: p(X, atY, z),
    width: 0.09,
  })
  const shade: Overlay = {
    id: 'shade',
    title: 'Полдень на разрезе южного окна',
    items: [
      {
        id: 'eave',
        label: 'Козырёк для сравнения',
        labelAt: p(X, 2.95, -0.3),
        geometry: [box(X - 2, 2.8, -eave, X, 2.95, 0)],
        look: look('#7c4a1e'),
      },
      {
        id: 'summer',
        label: 'Июнь: луч падает перед окном',
        labelAt: p(X, 0.3, -eave - 0.05),
        arrow: ray(summer, -eave - 0.05, 0.2, 0.9),
        look: SUMMER,
      },
      { id: 'summer-2', arrow: ray(summer, -0.7, 2.98, 0.35), look: SUMMER },
      {
        id: 'winter',
        label: 'Декабрь: луч проходит в комнату',
        labelAt: p(X, 0.2 + 1.2 * winter, 2.2),
        arrow: ray(winter, 3.4, 0.2, 5.6),
        look: WINTER,
      },
      { id: 'winter-2', arrow: ray(winter, 1.4, 0.2, 3.6), look: WINTER },
    ],
  }

  const privacy: Overlay = {
    id: 'privacy',
    title: 'Тихо, закрыто, проветривается',
    items: [
      {
        id: 'public',
        label: 'Сюда приходят гости',
        labelAt: centre('living'),
        geometry: tiles(['living', 'hall']),
        look: look('#f59e0b', 0.55),
      },
      {
        id: 'private',
        label: 'Только семья',
        labelAt: centre('bedroom-1'),
        geometry: tiles(['bedroom-1', 'bedroom-2']),
        look: look('#5b7db1', 0.8),
      },
      {
        id: 'buffer',
        label: 'Санузлы гасят шум входа',
        labelAt: centre('bathroom-1'),
        geometry: tiles(['bathroom-1', 'bathroom-2']),
        look: SERVICE,
      },
      {
        id: 'breeze',
        label: 'Сквозное проветривание',
        labelAt: p(-1.2, 1.3, living.z),
        arrow: { from: p(-1.6, 1.3, living.z), to: p(southWindow, 1.3, living.z), flow: true, width: 0.2 },
        look: WINTER,
      },
      {
        id: 'breeze-out',
        arrow: { from: p(southWindow, 1.3, living.z), to: p(southWindow, 1.3, -1.8), flow: true, width: 0.2 },
        look: WINTER,
      },
    ],
  }

  return [massing, zones, routes, sides, sunPath, shade, privacy]
}
