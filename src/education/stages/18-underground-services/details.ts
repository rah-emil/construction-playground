import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, OverlayItem } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { BOTTOM, FLOAT_HEAD, POOL } from './uplift'

/** Stand-alone sections on the empty plot. The joint is enlarged, the pool is drawn in metres. */
const p = (x: number, y: number, z = 0): Vec3 => ({ x, y, z })
const box = (x0: number, y0: number, x1: number, y1: number, z0 = 0, z1 = 2): Primitive => ({
  type: 'box',
  center: p((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: p(x1 - x0, y1 - y0, z1 - z0),
})
const plain = (color: string, opacity?: number): MaterialLook => ({ color, pattern: 'plain', opacity })
const CONCRETE: MaterialLook = { color: '#a5abb0', pattern: 'concrete' }
const EARTH = plain('#9b7a55')
const WATER = plain('#2f7fb8', 0.55)
const FLOW = plain('#2f7fb8')
const FAULT = plain('#b91c1c')
const GOOD = plain('#2e7d4f')
const FILM = plain('#1f2937')

const part = (
  id: string,
  look: MaterialLook,
  geometry: Primitive[],
  label?: string,
  labelAt?: Vec3,
): OverlayItem => ({
  id,
  look,
  geometry,
  ...(label ? { label, labelAt } : {}),
})
const note = (id: string, label: string, labelAt: Vec3): OverlayItem => ({ id, label, labelAt })
const arrow = (
  id: string,
  from: Vec3,
  to: Vec3,
  look: MaterialLook,
  label?: string,
  width = 0.1,
): OverlayItem => ({
  id,
  arrow: { from, to, width, flow: true },
  look,
  ...(label ? { label, labelAt: from } : {}),
})

const corner = (id: string, x: number, joined: boolean): OverlayItem[] => [
  part(`${id}-bed`, plain('#b9b2a3'), [box(x, 0, x + 5, 0.5)]),
  part(`${id}-film`, FILM, [box(x, 0.5, joined ? x + 4.3 : x + 3.9, 0.62)]),
  part(`${id}-slab`, CONCRETE, [box(x, 0.62, x + 4, 2.4)]),
  part(`${id}-side`, joined ? GOOD : FILM, [box(x + 4, joined ? 0.62 : 0.95, x + 4.15, 2.4)]),
]

/** Pool in section, ground water up to `level` below the ground. */
const pool = (id: string, x: number, lift: number, fill: number): OverlayItem[] => {
  const right = x + POOL.length + 2 * POOL.wall
  const y = lift - BOTTOM
  return [
    part(`${id}-shell`, CONCRETE, [
      box(x, y, right, y + POOL.wall),
      box(x, y + POOL.wall, x + POOL.wall, lift),
      box(right - POOL.wall, y + POOL.wall, right, lift),
    ]),
    ...(fill > 0
      ? [
          part(`${id}-fill`, WATER, [
            box(x + POOL.wall, y + POOL.wall, right - POOL.wall, y + POOL.wall + fill),
          ]),
        ]
      : []),
  ]
}
const X2 = 10.4
const LEVEL = -0.4
/** The shell rises until the water it still displaces weighs as much as the concrete. */
const FLOATED = BOTTOM + LEVEL - FLOAT_HEAD

export const details: Overlay[] = [
  {
    id: 'pipe-test',
    title: 'Воздух ищет щель раньше воды',
    items: [
      part('bed', plain('#cbb994'), [box(0, 0, 12, 0.4)]),
      part('pipe', plain('#d97706'), [
        { type: 'cylinder', from: p(1, 0.8, 1), to: p(11, 0.8, 1), radius: 0.35 },
      ]),
      part('plugs', plain('#1d4ed8'), [
        { type: 'cylinder', from: p(0.7, 0.8, 1), to: p(1.05, 0.8, 1), radius: 0.45 },
        { type: 'cylinder', from: p(10.95, 0.8, 1), to: p(11.3, 0.8, 1), radius: 0.45 },
      ]),
      note('plug-text', 'Заглушка', p(11.1, 1.3, 1)),
      part('gauge', plain('#374151'), [
        { type: 'cylinder', from: p(2.4, 1.1, 1), to: p(2.4, 2.3, 1), radius: 0.06 },
        { type: 'sphere', center: p(2.4, 2.6, 1), radius: 0.4 },
      ]),
      note('gauge-text', 'Прибор: было 100 мм, через 7 минут 60', p(2.4, 3.1, 1)),
      part('joint', FAULT, [{ type: 'cylinder', from: p(6.8, 0.8, 1), to: p(7.2, 0.8, 1), radius: 0.47 }]),
      arrow('air', p(7, 1.3, 1), p(7, 2.3, 1), FAULT),
      note('air-text', 'Стык пропускает', p(7, 2.4, 1)),
    ],
  },
  {
    id: 'joint',
    title: 'Линия без разрыва',
    items: [
      ...corner('good', 0, true),
      part('lap', GOOD, [box(4, 0.62, 4.3, 0.74), box(4.15, 0.62, 4.3, 1.2)]),
      note('good-text', 'Плёнку выпустили и склеили', p(4.2, 1, 0)),
      note('slab-text', 'Плита', p(1.6, 1.5, 0)),
      note('film-text', 'Плёнка под плитой', p(1.4, 0.56, 0)),
      ...corner('bad', 6.4, false),
      arrow('in', p(11.8, 0.78, 0.4), p(10.2, 0.78, 0.4), FLOW, 'Вода нашла щель'),
      note('bad-text', 'Выпуск срезали', p(10.3, 2.5, 0)),
    ],
  },
  {
    id: 'groundwater',
    title: 'Полный стоит, пустой всплывает',
    items: [
      part('ground', EARTH, [
        box(-1.6, -2.6, X2 + 10, -BOTTOM - 0.05),
        box(-1.6, -BOTTOM - 0.05, -0.05, 0),
        box(POOL.length + 0.45, -BOTTOM - 0.05, X2 - 0.05, 0),
        box(X2 + POOL.length + 0.45, -BOTTOM - 0.05, X2 + 10, 0),
      ]),
      ...pool('full', 0, 0, POOL.depth - 0.1),
      ...pool('empty', X2, FLOATED, 0),
      part('table', FLOW, [
        box(-1.6, LEVEL - 0.04, -0.05, LEVEL + 0.04, -0.06, 0),
        box(POOL.length + 0.45, LEVEL - 0.04, X2 - 0.05, LEVEL + 0.04, -0.06, 0),
        box(X2 + POOL.length + 0.45, LEVEL - 0.04, X2 + 10, LEVEL + 0.04, -0.06, 0),
      ]),
      note('table-text', 'Вода в грунте', p(POOL.length + 1.2, LEVEL, -0.06)),
      ...[2, 4.2, 6.4].map((x, i) =>
        arrow(`up-${i}`, p(X2 + x, -2.5, -0.1), p(X2 + x, -1.35, -0.1), FAULT, undefined, 0.14),
      ),
      note('up-text', 'Толкает вверх', p(X2 + 4.2, -2.6, -0.1)),
      note('full-text', 'Полный стоит', p(4.2, 0.1, 0)),
      note('empty-text', 'Пустой всплыл', p(X2 + 4.2, FLOATED + 0.1, 0)),
    ],
  },
]
