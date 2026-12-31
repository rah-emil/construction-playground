import type { OverlayItem, StageOverlays } from '@/domain/education'
import type { MaterialLook } from '@/domain/catalog'
import type { BuildingModel } from '@/domain/building'
import type { Primitive, Vec3 } from '@/domain/geometry'

const p = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
/** Box by two opposite corners. */
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Primitive => ({
  type: 'box',
  center: { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2 },
  size: { x: x1 - x0, y: y1 - y0, z: z1 - z0 },
})
const line = (radius: number, ...points: Vec3[]): Primitive => ({ type: 'tube', radius, points })
const note = (id: string, label: string, labelAt: Vec3): OverlayItem => ({ id, label, labelAt })
const arrow = (
  id: string,
  from: Vec3,
  to: Vec3,
  look: MaterialLook,
  label?: string,
  width = 0.06,
  flow = true,
): OverlayItem => ({
  id,
  arrow: { from, to, width, flow },
  look,
  ...(label ? { label, labelAt: from } : {}),
})
/** Outer box of an element of the house: overlays follow the real geometry. */
function boundsOf(model: BuildingModel, id: string) {
  const boxes = (model.elements.find((element) => element.id === id)?.geometry ?? []).flatMap((g) =>
    g.type === 'box' ? [g] : [],
  )
  const range = (axis: 'x' | 'y' | 'z'): [number, number] =>
    boxes.length === 0
      ? [0, 1]
      : [
          Math.min(...boxes.map((b) => b.center[axis] - b.size[axis] / 2)),
          Math.max(...boxes.map((b) => b.center[axis] + b.size[axis] / 2)),
        ]
  return { x: range('x'), y: range('y'), z: range('z') }
}

const WATER: MaterialLook = { color: '#2f7fb8', pattern: 'plain' }
const HEAT: MaterialLook = { color: '#d97706', pattern: 'plain' }
const AIR: MaterialLook = { color: '#0f766e', pattern: 'plain' }
const FAULT: MaterialLook = { color: '#b91c1c', pattern: 'plain' }
const METAL: MaterialLook = { color: '#aab4be', pattern: 'metal' }
const GLASS: MaterialLook = { color: '#8ecae6', pattern: 'plain', opacity: 0.6 }
const TAPE: MaterialLook = { color: '#dc2626', pattern: 'plain' }
const FOAM: MaterialLook = { color: '#f2b84b', pattern: 'plain' }
const MEMBRANE: MaterialLook = { color: '#2563eb', pattern: 'plain' }
/** Noon height of the sun at the latitude of Limassol (34.7 degrees), degrees: 90 - latitude +- 23.4. */
const SUMMER = 78.7
const WINTER = 31.9
/** Cuts used by the substages. */
const SLIDER_X = 2.6
const BARRIER_X = 7.17

/** Ray at noon that passes the point (y, z) of the south facade and ends on the floor. */
function ray(
  id: string,
  x: number,
  angle: number,
  y: number,
  z: number,
  floor: number,
  look: MaterialLook,
  label: string,
): OverlayItem {
  const tan = Math.tan((angle * Math.PI) / 180)
  const up = 2.4
  return {
    id,
    look,
    arrow: {
      from: p(x, y + up, z - up / tan),
      to: p(x, floor, z + (y - floor) / tan),
      width: 0.07,
      flow: true,
    },
    label,
    labelAt: p(x, y + up, z - up / tan),
  }
}

export const overlays: StageOverlays = ({ model }) => {
  const { width, storeyHeight } = model.params
  const slider = boundsOf(model, 'window.living-terrace')
  const west = boundsOf(model, 'window.living-west')
  const north = boundsOf(model, 'window.bathroom-1')
  const sill = west.y[0] - 0.012
  const middleZ = (west.z[0] + west.z[1]) / 2
  const jamb = west.z[0] - 0.012
  const cutY = 1.7
  const ceiling = storeyHeight - 0.2
  const depth = 0.115
  const seam = (x0: number, x1: number): Primitive =>
    box(x0, cutY - 0.02, jamb - 0.001, x1, cutY + 0.003, jamb + 0.013)
  const weak = (id: string, z: number, y: number, label: string): OverlayItem => ({
    id,
    label,
    labelAt: p(BARRIER_X, y, z),
    geometry: [{ type: 'sphere', center: p(BARRIER_X, y, z), radius: 0.1 }],
    look: FAULT,
  })
  const inflow = (id: string, element: string, dx: number, dz: number, label?: string): OverlayItem => {
    const b = boundsOf(model, element)
    const [cx, cz] = [(b.x[0] + b.x[1]) / 2, (b.z[0] + b.z[1]) / 2]
    return {
      ...arrow(
        id,
        p(cx - dx * 1.3, 1.85, cz - dz * 1.3),
        p(cx + dx * 1.1, 1.85, cz + dz * 1.1),
        AIR,
        undefined,
        0.07,
      ),
      ...(label ? { label, labelAt: p(cx - dx * 1.3, 1.85, cz - dz * 1.3) } : {}),
    }
  }

  return [
    {
      id: 'anatomy',
      title: 'Нижний узел окна, увеличен в 10 раз',
      items: [
        {
          id: 'outer',
          label: 'Наружный алюминий: горячий или холодный',
          labelAt: p(6.5, 0.1, -6.4),
          geometry: [box(3.5, -0.5, -6.4, 6.5, 0.35, -6.05)],
          look: METAL,
        },
        {
          id: 'break',
          label: 'Термовставка разрывает мост',
          labelAt: p(6.5, -0.3, -5.9),
          geometry: [box(3.5, -0.42, -6.05, 6.5, 0.25, -5.75)],
          look: { color: '#111827', pattern: 'plain' },
        },
        {
          id: 'inner',
          label: 'Внутренний алюминий',
          labelAt: p(6.5, 0, -5.45),
          geometry: [box(3.5, -0.5, -5.75, 6.5, 0.35, -5.4)],
          look: METAL,
        },
        {
          id: 'panes',
          label: 'Два стекла',
          labelAt: p(6.5, 2.3, -6.1),
          geometry: [box(3.5, 0.3, -6.14, 6.5, 2.4, -6.08), box(3.5, 0.3, -5.72, 6.5, 2.4, -5.66)],
          look: GLASS,
        },
        {
          id: 'spacer',
          label: 'Рамка между стёклами',
          labelAt: p(6.5, 0.45, -5.9),
          geometry: [box(3.5, 0.3, -6.08, 6.5, 0.5, -5.72)],
          look: { color: '#9ca3af', pattern: 'plain' },
        },
        note('gas', 'Сухой газ: слабо проводит тепло', p(6.5, 1.5, -5.9)),
        arrow('sun', p(5, 2.6, -7.5), p(5, 1.6, -5.1), HEAT, 'Солнце проходит сквозь стекло', 0.09),
      ],
    },
    {
      id: 'sun-angles',
      title: 'Полдень на широте Лимасола',
      items: [
        ray('summer', SLIDER_X, SUMMER, slider.y[1], -0.2, 0.15, FAULT, 'Июнь: почти отвесно'),
        ray('winter', SLIDER_X, WINTER, slider.y[1], 0.1, 0.15, HEAT, 'Декабрь: глубоко в комнату'),
        note('evening', 'На западе и востоке солнце низкое', p(SLIDER_X, 0.4, 3.9)),
      ],
    },
    {
      id: 'frame-setting',
      title: 'Рама в проёме',
      items: [
        { id: 'width', dimension: { from: p(slider.x[0], 2.05, -0.02), to: p(slider.x[1], 2.05, -0.02) } },
        note('gap', 'Зазор со всех сторон', p(slider.x[0], 1.6, 0)),
        note('fix', 'Крепёж держит раму, не пена', p(slider.x[1], 1.2, 0)),
        note('threshold', 'Под порогом твёрдый утеплитель', p((slider.x[0] + slider.x[1]) / 2, 0.06, 0)),
      ],
    },
    {
      id: 'sill-water',
      title: 'Поддон под окном',
      items: [
        {
          id: 'pan',
          geometry: [
            line(
              0.006,
              p(0.21, sill + 0.07, middleZ),
              p(0.2, sill + 0.008, middleZ),
              p(-0.04, sill - 0.004, middleZ),
              p(-0.05, sill - 0.035, middleZ),
            ),
          ],
          look: MEMBRANE,
          label: 'Водоотводящий поддон',
          labelAt: p(0.2, sill + 0.07, middleZ),
        },
        arrow(
          'rain',
          p(-0.22, sill + 0.42, middleZ),
          p(0.05, sill + 0.06, middleZ),
          WATER,
          'Дождь под раму',
          0.014,
        ),
        arrow(
          'exit',
          p(0.12, sill + 0.022, middleZ + 0.01),
          p(-0.13, sill + 0.004, middleZ + 0.01),
          WATER,
          undefined,
          0.012,
        ),
        note('exit-text', 'Выход воды не заклеивают', p(-0.05, sill - 0.03, middleZ)),
        note('inside', 'Внутри бортик и герметик', p(0.24, sill, middleZ)),
      ],
    },
    {
      id: 'three-layers',
      title: 'Шов: изнутри плотнее, чем снаружи',
      items: [
        {
          id: 'outer',
          label: 'Снаружи: от дождя',
          labelAt: p(0.066, cutY, jamb + 0.013),
          geometry: [seam(0.066, 0.08)],
          look: MEMBRANE,
        },
        {
          id: 'middle',
          label: 'В середине: тепло',
          labelAt: p(0.115, cutY, jamb),
          geometry: [seam(0.08, 0.15)],
          look: FOAM,
        },
        {
          id: 'inner',
          label: 'Внутри: от воздуха',
          labelAt: p(0.164, cutY, jamb + 0.013),
          geometry: [seam(0.15, 0.164)],
          look: TAPE,
        },
        arrow(
          'room',
          p(0.42, cutY, jamb + 0.007),
          p(0.175, cutY, jamb + 0.007),
          AIR,
          'Влажный воздух комнаты',
          0.012,
        ),
        arrow('rain', p(-0.2, cutY, jamb + 0.007), p(0.055, cutY, jamb + 0.007), WATER, 'Дождь', 0.012),
      ],
    },
    {
      id: 'threshold',
      title: 'Порог двери на террасу',
      items: [
        arrow('rain', p(SLIDER_X, 0.75, -0.75), p(SLIDER_X, 0.16, -0.02), WATER, 'Дождь и брызги', 0.03),
        note('block', 'Тёплый порог на плите', p(SLIDER_X, 0.06, 0.12)),
        arrow(
          'cold',
          p(SLIDER_X, -0.12, -0.6),
          p(SLIDER_X, -0.12, 0.25),
          { color: '#2563eb', pattern: 'plain' },
          'Холод идёт по плите',
          0.025,
        ),
        note('floor', 'Здесь будет пол', p(SLIDER_X, 0.15, 0.55)),
        {
          id: 'floor-line',
          geometry: [line(0.006, p(SLIDER_X, 0.15, 0.25), p(SLIDER_X, 0.15, 1.2))],
          look: { color: '#475569', pattern: 'plain' },
        },
      ],
    },
    {
      id: 'air-barrier',
      title: 'Замкнутая линия воздушного барьера',
      items: [
        {
          id: 'loop',
          geometry: [
            line(
              0.035,
              p(BARRIER_X, 0, 0.25),
              p(BARRIER_X, 0.12, depth),
              p(BARRIER_X, slider.y[1], depth),
              p(BARRIER_X, slider.y[1], 0.25),
              p(BARRIER_X, ceiling, 0.25),
              p(BARRIER_X, ceiling, width - 0.25),
              p(BARRIER_X, north.y[1], width - 0.25),
              p(BARRIER_X, north.y[1], width - depth),
              p(BARRIER_X, north.y[0], width - depth),
              p(BARRIER_X, north.y[0], width - 0.25),
              p(BARRIER_X, 0, width - 0.25),
              p(BARRIER_X, 0, 0.25),
            ),
          ],
          look: TAPE,
        },
        note('name', 'Линию можно обвести не отрывая карандаша', p(BARRIER_X, ceiling, width * 0.45)),
        weak('head', depth, slider.y[1], 'Верх рамы'),
        weak('step', depth, 0.12, 'Порог'),
        weak('window', width - depth, north.y[0], 'Низ окна санузла'),
        weak('top', width - 0.25, ceiling, 'Стена и плита'),
      ],
    },
    {
      id: 'blower-door',
      title: 'Проверка вентилятором',
      items: [
        {
          id: 'fan',
          geometry: [
            {
              type: 'cylinder',
              from: p(3.4, 1.35, width - 0.1),
              to: p(3.4, 1.35, width + 0.2),
              radius: 0.48,
            },
          ],
          look: METAL,
        },
        arrow('out', p(3.4, 1.85, width - 0.4), p(3.4, 1.85, width + 2.2), FAULT, undefined, 0.16),
        note('fan-text', 'Вентилятор вытягивает воздух', p(3.4, 1.9, width + 1.5)),
        inflow('a', 'window.bedroom-2', 0, -1, 'Воздух входит через щели'),
        inflow('b', 'window.bathroom-1', 0, -1),
        inflow('c', 'window.living-west', 1, 0),
        inflow('d', 'window.bedroom-1-east', -1, 0),
        inflow('e', 'window.bedroom-2-east', -1, 0),
        inflow('f', 'window.dining-terrace', 0, 1),
        inflow('g', 'window.bedroom-1-terrace', 0, 1),
        note('search', 'Щели ищут рукой, дымом, тепловизором', p(7.5, 1.85, 2.6)),
      ],
    },
  ]
}
