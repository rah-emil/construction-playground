import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'

const look = (color: string, opacity?: number): MaterialLook => ({ color, pattern: 'plain', opacity })
const GOOD = look('#2f9e44')
const BAD = look('#d9482b')
const COLD = look('#3b82c4')
const HOT = look('#e0713f')
const DRAIN = look('#8a6a3f')
const POWER = look('#e0a100')
const AIR = look('#6f8fa8')

const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const note = (id: string, label: string, labelAt: Vec3): OverlayItem => ({ id, label, labelAt })
const flow = (id: string, from: Vec3, to: Vec3, colour: MaterialLook, label?: string): OverlayItem => ({
  id,
  label,
  arrow: { from, to, flow: true, width: 0.06 },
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

/** Height of the finished floor and of the flat zones drawn on it. */
const FLOOR = 0.15
const FLAT = FLOOR + 0.03

/** Quarter circle swept by a door leaf. `closed` and `open` are directions in plan, degrees from +x towards +z. */
function sweep(hinge: { x: number; z: number }, width: number, closed: number, open: number): Primitive {
  const polygon = [{ x: hinge.x, z: hinge.z }]
  for (let i = 0; i <= 12; i++) {
    const angle = ((closed + ((open - closed) * i) / 12) * Math.PI) / 180
    polygon.push({ x: hinge.x + width * Math.cos(angle), z: hinge.z + width * Math.sin(angle) })
  }
  return { type: 'prism', polygon, y0: FLAT, y1: FLAT + 0.02 }
}

export const overlays: StageOverlays = ({ model }) => {
  const room = (id: string) => model.rooms.find((item) => item.id === id) ?? model.rooms[0]!
  const parts = (id: string) => model.elements.find((element) => element.id === id)?.geometry ?? []
  const boxes = (id: string) => parts(id).flatMap((part) => (part.type === 'box' ? [part] : []))
  const span = (id: string) => {
    const list = boxes(id)
    if (!list.length) return { x0: 0, x1: 1, z0: 0, z1: 1 }
    return {
      x0: Math.min(...list.map((part) => part.center.x - part.size.x / 2)),
      x1: Math.max(...list.map((part) => part.center.x + part.size.x / 2)),
      z0: Math.min(...list.map((part) => part.center.z - part.size.z / 2)),
      z1: Math.max(...list.map((part) => part.center.z + part.size.z / 2)),
    }
  }
  const door = span('door.bathroom-1')
  const doorX = (door.x0 + door.x1) / 2
  const doorZ = (door.z0 + door.z1) / 2
  const bath = room('bathroom-1')
  const toilet = span('sanitary.toilet.bathroom-1')
  const basin = span('sanitary.basin.bathroom-1')
  const units = span('kitchen.units')
  const front = units.z0
  const sinkX = units.x0 + 0.8
  const hobX = units.x1 - 0.7
  const fridgeX = units.x1 + 0.35
  const Y = 1.15
  const kitchenZ = front - 0.12
  const zone = (
    id: string,
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    colour: MaterialLook,
    label?: string,
  ) =>
    solid(
      id,
      [box((x0 + x1) / 2, FLAT, (z0 + z1) / 2, x1 - x0, 0.03, z1 - z0)],
      { ...colour, opacity: 0.45 },
      label,
      v((x0 + x1) / 2, FLAT, (z0 + z1) / 2),
    )
  const swing = (id: string, colour: MaterialLook, outward: boolean, label?: string): OverlayItem => {
    const s = span(id)
    return solid(
      `swing-${id}`,
      [sweep({ x: s.x0, z: (s.z0 + s.z1) / 2 }, s.x1 - s.x0, 0, outward ? -90 : 90)],
      { ...colour, opacity: 0.5 },
      label,
      v((s.x0 + s.x1) / 2, FLAT, (s.z0 + s.z1) / 2 + (outward ? -0.45 : 0.45)),
    )
  }

  const list: Overlay[] = [
    {
      id: 'door-parts',
      title: 'Из чего состоит дверь',
      items: [
        note('frame', 'Коробка держит вес', v(door.x0, 1.7, doorZ)),
        note('leaf', 'Полотно', v(doorX, 1.45, doorZ)),
        note('handle', 'Ручка', v(door.x1 - 0.12, FLOOR + 0.95, doorZ + 0.05)),
        flow(
          'air',
          v(doorX, FLOOR + 0.03, doorZ - 0.5),
          v(doorX, FLOOR + 0.03, doorZ + 0.7),
          COLD,
          'Воздух под дверью',
        ),
      ],
    },
    {
      id: 'swings-in',
      title: 'Двери открываются внутрь',
      items: [
        swing('door.bathroom-1', BAD, false, 'Веер съедает санузел'),
        swing('door.bathroom-2', BAD, false),
        swing('door.bedroom-3', GOOD, false, 'В спальне место есть'),
        swing('door.technical', GOOD, false),
      ],
    },
    {
      id: 'swings-out',
      title: 'Двери санузлов открываются наружу',
      items: [
        swing('door.bathroom-1', HOT, true, 'Веер занял коридор'),
        swing('door.bathroom-2', HOT, true),
        flow(
          'walk',
          v(10, Y, room('corridor').z0 + 0.35),
          v(4.4, Y, room('corridor').z0 + 0.35),
          GOOD,
          'Проход по коридору',
        ),
      ],
    },
    {
      id: 'sliding',
      title: 'Раздвижные двери санузлов',
      items: [
        flow(
          'slide-1',
          v(door.x0, Y, doorZ - 0.15),
          v(door.x0 - 0.75, Y, doorZ - 0.15),
          GOOD,
          'Полотно уходит вдоль стены',
        ),
        zone('free', bath.x0 + 0.05, bath.x1 - 0.05, bath.z0 + 0.05, bath.z0 + 0.8, GOOD, 'Место свободно'),
      ],
    },
    {
      id: 'clearance',
      title: 'Место для человека',
      items: [
        zone('basin', basin.x1, basin.x1 + 0.7, basin.z0, basin.z1, COLD, 'Наклониться к раковине'),
        zone('toilet', toilet.x1, toilet.x1 + 0.6, toilet.z0 - 0.15, toilet.z1 + 0.15, HOT, 'Сесть и встать'),
        zone('shower', bath.x0 + 0.9, bath.x1 - 0.1, bath.z1 - 0.9, bath.z1 - 0.1, GOOD, 'Выйти из душа'),
        {
          id: 'free-width',
          dimension: { from: v(toilet.x1, 0.5, toilet.z0 - 0.2), to: v(bath.x1, 0.5, toilet.z0 - 0.2) },
        },
      ],
    },
    {
      id: 'sanitary',
      title: 'Вода приходит и уходит',
      items: [
        flow(
          'water',
          v(basin.x0 + 0.12, 0.3, basin.z1 + 0.2),
          v(basin.x0 + 0.12, 0.85, basin.z1 + 0.05),
          COLD,
          'Вода и запорный кран',
        ),
        flow(
          'drain',
          v(basin.x0 + 0.2, 0.75, basin.z0 + 0.1),
          v(basin.x0 + 0.2, 0.25, basin.z0 + 0.1),
          DRAIN,
          'Слив через сифон',
        ),
        note('seal', 'Герметик по краю', v(toilet.x0 + 0.1, 0.55, toilet.z1)),
        note('screen', 'Стекло душа', v(bath.x0 + 0.5, 1.6, bath.z1 - 0.9)),
      ],
    },
    {
      id: 'kitchen-line',
      title: 'Рабочий путь на кухне',
      items: [
        flow(
          'fridge-sink',
          v(fridgeX, 1.35, kitchenZ),
          v(sinkX, 1.35, kitchenZ),
          COLD,
          'Холодильник → мойка',
        ),
        flow('sink-hob', v(sinkX, 1.12, kitchenZ), v(hobX, 1.12, kitchenZ), HOT, 'Мойка → плита'),
        zone('passage', units.x0, fridgeX + 0.35, front - 1, front - 0.02, GOOD, 'Проход 1 м'),
        {
          id: 'worktop',
          dimension: {
            from: v(sinkX + 0.3, 1.75, front),
            to: v(hobX - 0.3, 1.75, front),
          },
        },
      ],
    },
    {
      id: 'kitchen-back',
      title: 'Что спрятано за кухней',
      items: [
        note('water', 'Вода и слив мойки', v(sinkX, 0.55, units.z1)),
        note('power', 'Розетки над столешницей', v((sinkX + hobX) / 2, 1.25, units.z1)),
        flow('hood', v(hobX, 1.9, units.z1 - 0.25), v(hobX, 2.8, units.z1 - 0.25), AIR, 'Вытяжка вверх'),
        flow(
          'line',
          v(hobX + 0.15, 2.5, units.z1),
          v(hobX + 0.15, 0.7, units.z1),
          POWER,
          'Отдельная линия плиты',
        ),
      ],
    },
    {
      id: 'start-up',
      title: 'Проверка всего дома',
      items: [
        note('taps', '1. Все краны сразу', v((bath.x0 + bath.x1) / 2, 0.9, 7.6)),
        note('power', '2. Плита и духовка вместе', v(hobX, 1.1, front)),
        note('panel', '3. Щит и кнопка УЗО', v(2.2, 1.6, 8.6)),
        note('doors', '4. Каждая дверь и окно', v(door.x1 + 1.4, 1.4, doorZ)),
        note('air', '5. Вытяжка при закрытой двери', v(5.3, 1.7, 8.9)),
      ],
    },
  ]
  return list
}
