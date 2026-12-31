import type { Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import type { MaterialLook } from '@/domain/catalog'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { uValue } from '@/construction'
import { wallLayers } from './envelope'

const look = (color: string, opacity?: number): MaterialLook => ({ color, pattern: 'plain', opacity })
const DRAIN = look('#8a4b20')
const POWER = look('#e0a100')
const AIR = look('#3f9c8f')
const HEAT = look('#d9480f')
const GOOD = look('#6f9a52')
const BAD = look('#b91c1c')
const BODY = look('#b9bcc0')

const p = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const tube = (radius: number, ...points: Vec3[]): Primitive => ({ type: 'tube', radius, points })
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Primitive => ({
  type: 'box',
  center: p((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: p(x1 - x0, y1 - y0, z1 - z0),
})
const number = (value: number, digits = 2) => value.toFixed(digits).replace('.', ',')

export const overlays: StageOverlays = ({ model }) => {
  const { length, width, wallInsulationThickness } = model.params
  const room = (id: string) => model.rooms.find((r) => r.id === id) ?? { x0: 0, x1: length, z0: 0, z1: width }
  const block = (id: string): Primitive => {
    const r = room(id)
    return box(r.x0, 0.2, r.z0, r.x1, 2.7, r.z1)
  }
  const above = (id: string): Vec3 => {
    const r = room(id)
    return p((r.x0 + r.x1) / 2, 2.8, (r.z0 + r.z1) / 2)
  }
  const main = room('bathroom-1')
  const living = room('living')
  const tech = room('technical')
  const stack = p(main.x0 + 0.2, 0, main.z0 + 0.2)

  const nodes: Overlay = {
    id: 'nodes',
    title: 'Три узла дома',
    items: [
      {
        id: 'tech',
        label: 'Техническая: щит и коллектор',
        labelAt: above('technical'),
        geometry: [block('technical')],
        look: look('#e0a100', 0.4),
      },
      {
        id: 'wet',
        label: 'Мокрый узел: два санузла',
        labelAt: above('bathroom-1'),
        geometry: [block('bathroom-1'), block('bathroom-2')],
        look: look('#2f7fb8', 0.4),
      },
      {
        id: 'kitchen',
        label: 'Кухня рядом со стояком',
        labelAt: p(stack.x + 1.5, 2.6, living.z1 - 0.4),
        geometry: [box(stack.x - 0.8, 0.2, living.z1 - 0.7, stack.x + 3, 2.4, living.z1)],
        look: look('#3f9c8f', 0.45),
      },
      {
        id: 'short',
        label: 'Короткие связи',
        labelAt: p((tech.x1 + stack.x) / 2, 3.5, 5.55),
        arrow: { from: p(tech.x1, 3.4, 5.55), to: p(stack.x, 3.4, 5.55), width: 0.16 },
        look: HEAT,
      },
    ],
  }

  const priority: Overlay = {
    id: 'priority',
    title: 'Кто выбирает место первым',
    items: [
      {
        id: 'drain',
        label: '1. Канализация: только вниз',
        labelAt: p(stack.x, 0.1, width + 1.2),
        arrow: { from: p(stack.x, 0.1, stack.z), to: p(stack.x, -0.35, width + 2.2), flow: true, width: 0.2 },
        look: DRAIN,
      },
      {
        id: 'vent',
        label: '2. Стояк дышит через крышу',
        labelAt: p(stack.x, 4.6, stack.z),
        arrow: { from: p(stack.x, 0.4, stack.z), to: p(stack.x, 4.6, stack.z), flow: true, width: 0.18 },
        look: AIR,
      },
      {
        id: 'duct',
        label: '3. Воздуховод: толстый и прямой',
        labelAt: p(living.x1 - 2, 4, living.z1 - 0.4),
        arrow: {
          from: p(living.x1 - 2, 1.7, living.z1 - 0.4),
          to: p(living.x1 - 2, 4, living.z1 - 0.4),
          flow: true,
          width: 0.2,
        },
        look: AIR,
      },
      {
        id: 'cable',
        label: '4. Кабель обогнёт остальных',
        labelAt: p(tech.x1 + 0.6, 2.6, 5.5),
        geometry: [
          tube(
            0.05,
            p(tech.x0 + 0.8, 2.3, tech.z0 + 0.4),
            p(tech.x0 + 0.8, 2.6, 5.5),
            p(length - 4, 2.6, 5.5),
            p(length - 4, 2.6, 3),
            p(length - 4, 1.2, 3),
          ),
        ],
        look: POWER,
      },
    ],
  }

  const beam = (x: number): Primitive[] => [
    box(x, 1, 0, x + 7, 2.2, 0.8),
    box(x - 0.2, -2, 0, x + 0.5, 1, 0.8),
    box(x + 6.5, -2, 0, x + 7.2, 1, 0.8),
  ]
  const clash: Overlay = {
    id: 'clash',
    title: 'Труба встретила балку',
    items: [
      {
        id: 'bad-beam',
        label: 'Пробили на стройке: балка ослаблена',
        labelAt: p(3.5, 2.3, 0),
        geometry: beam(0),
        look: BODY,
      },
      {
        id: 'bad-pipe',
        geometry: [{ type: 'cylinder', from: p(3.5, 1.35, -1.8), to: p(3.5, 1.35, 2), radius: 0.42 }],
        look: BAD,
      },
      {
        id: 'cracks',
        geometry: [
          tube(0.05, p(3.2, 0.98, -0.03), p(2.9, 1.5, -0.03), p(2.5, 1.9, -0.03)),
          tube(0.05, p(3.8, 0.98, -0.03), p(4.1, 1.5, -0.03), p(4.5, 1.9, -0.03)),
        ],
        look: look('#111827'),
      },
      {
        id: 'good-beam',
        label: 'Согласовали: труба прошла ниже',
        labelAt: p(13.5, 2.3, 0),
        geometry: beam(10),
        look: BODY,
      },
      {
        id: 'good-pipe',
        geometry: [{ type: 'cylinder', from: p(13.5, 0.45, -1.8), to: p(13.5, 0.45, 2), radius: 0.42 }],
        look: GOOD,
      },
      {
        id: 'ceiling',
        label: 'Потолок опустили только здесь',
        labelAt: p(12, -0.15, 0),
        geometry: [box(10.5, -0.2, 0, 16.5, -0.08, 0.8)],
        look: look('#f3efe4'),
      },
    ],
  }

  const access: Overlay = {
    id: 'access',
    title: 'Место для рук',
    items: [
      {
        id: 'front',
        label: 'Перед щитом свободно',
        labelAt: p(tech.x1 - 0.5, 0.3, tech.z1 - 1.2),
        geometry: [box(tech.x1 - 1, 0.2, tech.z1 - 1.3, tech.x1 - 0.05, 0.23, tech.z1 - 0.3)],
        look: look('#e0a100', 0.6),
      },
      { id: 'panel', label: 'Щит', labelAt: p(tech.x1 - 0.1, 1.95, tech.z1 - 0.75) },
      { id: 'manifold', label: 'Коллектор воды', labelAt: p(tech.x0 + 0.1, 1.1, tech.z1 - 0.95) },
    ],
  }

  const X = length / 2
  const flows: Overlay = {
    id: 'heat-flow',
    title: 'Летний день: откуда приходит тепло',
    items: [
      ...[2, 5, 8].map((z, i): OverlayItem => ({
        id: `roof-${i}`,
        label: i === 1 ? 'Крыша: солнце весь день' : undefined,
        labelAt: p(X, 5.7, z),
        arrow: { from: p(X, 5.6, z), to: p(X, 3.9, z), width: 0.26 },
        look: HEAT,
      })),
      {
        id: 'glass',
        label: 'Стекло: солнце сразу внутри',
        labelAt: p(X, 2, -2.6),
        arrow: { from: p(X, 2.9, -2.8), to: p(X, 0.9, 1.2), width: 0.3 },
        look: HEAT,
      },
      {
        id: 'wall',
        label: 'Стена: медленно',
        labelAt: p(X, 1.3, width + 2.2),
        arrow: { from: p(X, 1.3, width + 2.2), to: p(X, 1.3, width + 0.2), width: 0.18 },
        look: look('#e08a3c'),
      },
      {
        id: 'leak',
        label: 'Щели: горячий воздух',
        labelAt: p(X, 3, width + 2),
        arrow: { from: p(X, 2.7, width + 2), to: p(X, 2.7, width - 0.6), flow: true, width: 0.1 },
        look: AIR,
      },
      {
        id: 'inside',
        label: 'Люди и техника',
        labelAt: p(X, 1.3, 7.4),
        arrow: { from: p(X, 0.4, 7.4), to: p(X, 1.4, 7.4), width: 0.16 },
        look: HEAT,
      },
    ],
  }

  // Enlarged wall, 1 m of thickness = 14 m. Outside is on the left.
  const SCALE = 14
  const outside = 35
  const inside = 25
  const layers = wallLayers(wallInsulationThickness).filter((layer) => layer.thickness > 0)
  const u = uValue(layers)
  const heat = u * (outside - inside)
  const colours: Record<string, MaterialLook> = {
    plaster: look('#efe9dc'),
    block: look('#c56b3f'),
    eps: look('#f6f7f8'),
    render: look('#cbb68d'),
  }
  const level = (t: number) => (t - inside) * 0.42 + 0.7
  let x = 0
  let temperature = outside - heat * 0.04
  const line: Vec3[] = [p(-1.6, level(outside), -0.12), p(0, level(temperature), -0.12)]
  const solids: OverlayItem[] = []
  for (const layer of [...layers].reverse()) {
    const next = x + layer.thickness * SCALE
    solids.push({
      id: layer.id,
      label: layer.thickness > 0.02 ? layer.name : undefined,
      labelAt: p((x + next) / 2, 5.2, 0),
      geometry: [box(x, 0, 0, next, 5, 3)],
      look: colours[layer.id],
    })
    temperature -= (heat * layer.thickness) / layer.conductivity
    line.push(p(next, level(temperature), -0.12))
    x = next
  }
  line.push(p(x + 1.6, level(inside), -0.12))
  const wall: Overlay = {
    id: 'wall-layers',
    title: 'Стена в разрезе и температура в ней',
    items: [
      ...solids,
      { id: 'line', geometry: [tube(0.08, ...line)], look: BAD },
      { id: 'out', label: `Улица ${outside} °C`, labelAt: p(-1.6, level(outside) + 0.1, -0.12) },
      { id: 'in', label: `Комната ${inside} °C`, labelAt: p(x + 1.6, level(inside) + 0.1, -0.12) },
      { id: 'u', label: `U = ${number(u)} Вт/(м²·К)`, labelAt: p(x / 2, -0.7, 0) },
    ],
  }

  const axis = (i: number) => 0.15 + (i * (length - 0.3)) / 3
  const bridges: Overlay = {
    id: 'bridges',
    title: 'Тепло выбирает бетон',
    items: [
      ...[1].map((i): OverlayItem => ({
        id: `column-${i}`,
        label: i === 1 ? 'Колонна: быстрая дорога' : undefined,
        labelAt: p(axis(i), 1.4, -2),
        arrow: { from: p(axis(i), 1.4, -2.2), to: p(axis(i), 1.4, 0.6), width: 0.26 },
        look: HEAT,
      })),
      {
        id: 'beam',
        label: 'Балка: длинный мостик',
        labelAt: p(7.5, 3, -2),
        arrow: { from: p(7.5, 3, -2.2), to: p(7.5, 3, 0.6), width: 0.26 },
        look: HEAT,
      },
      {
        id: 'wall',
        label: 'Кладка: путь медленнее',
        labelAt: p(11.2, 1.2, -1.5),
        arrow: { from: p(11.2, 1.2, -1.6), to: p(11.2, 1.2, -0.1), width: 0.12 },
        look: look('#e0a100'),
      },
      {
        id: 'coat',
        label: 'Утеплитель закроет всё сплошь',
        labelAt: p(length - 0.8, 0.9, -0.3),
        geometry: [box(length - 2.6, 0, -0.14, length + 0.02, 3.3, -0.02)],
        look: look('#f6f7f8'),
      },
    ],
  }

  const strategy: Overlay = {
    id: 'strategy',
    title: 'Сначала не впустить, потом охлаждать',
    items: [
      { id: 'one', label: '1. Тень на стекле', labelAt: p(2.5, 2.9, -2.4) },
      { id: 'two', label: '2. Сплошное утепление', labelAt: p(length, 2, 3) },
      { id: 'three', label: '3. Плотные примыкания', labelAt: p(12.4, 1.2, -0.2) },
      { id: 'four', label: '4. Экономная техника', labelAt: p(10.4, 4.5, 8.2) },
      { id: 'five', label: '5. Солнечные панели', labelAt: p(5.5, 4.4, 2.6) },
    ],
  }

  return [nodes, priority, clash, access, flows, wall, bridges, strategy]
}
