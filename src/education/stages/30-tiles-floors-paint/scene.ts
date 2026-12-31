import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'

const look = (color: string, opacity?: number): MaterialLook => ({ color, pattern: 'plain', opacity })
const GOOD = look('#2f9e44')
const BAD = look('#d9482b')
const TILE = look('#eadfcb')
const CUT = look('#e0913f')
const GLUE = look('#8f8a82')
const BASE = look('#b9b4aa')
const WATER = look('#3b82c4')
const LIGHT = look('#f2b705')
const WALL = look('#e4e2dc')
const STEEL = look('#8b949b')
const SHADOW = look('#6b6f76')

const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const note = (id: string, label: string, labelAt: Vec3): OverlayItem => ({ id, label, labelAt })
const flow = (id: string, from: Vec3, to: Vec3, colour: MaterialLook, label?: string): OverlayItem => ({
  id,
  label,
  arrow: { from, to, flow: true, width: 0.07 },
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

/** Free-standing schemes stand south of the house and are seen from the south. */
const Z = -4

/** A floor 3.7 m wide seen from above, scale 0.75. `first` = width of the first column, m. */
function floorPlan(id: string, x0: number, first: number): OverlayItem[] {
  const width = 3.7
  const scale = 0.75
  const edges = [0, first]
  while (edges[edges.length - 1]! + 0.6 < width - 1e-6) edges.push(edges[edges.length - 1]! + 0.6)
  edges.push(width)
  const whole: Primitive[] = []
  const cut: Primitive[] = []
  for (let i = 0; i + 1 < edges.length; i++) {
    const size = edges[i + 1]! - edges[i]!
    const target = size > 0.59 ? whole : cut
    for (let row = 0; row < 5; row++)
      target.push(
        box(
          x0 + (edges[i]! + size / 2) * scale,
          0.3 + (row + 0.5) * 0.6 * scale,
          Z,
          size * scale - 0.02,
          0.6 * scale - 0.02,
          0.06,
        ),
      )
  }
  return [solid(`${id}-whole`, whole, TILE), solid(`${id}-cut`, cut, CUT)]
}

const LAYOUT: OverlayItem[] = [
  ...floorPlan('corner', 4.4, 0.6),
  ...floorPlan('centre', 7.9, 0.35),
  note('corner-title', 'Начали с угла', v(5.6, 2.75, Z)),
  note('sliver', 'Полоска 10 см', v(7.13, 1.4, Z - 0.05)),
  note('centre-title', 'Сдвинули сетку', v(9.3, 2.75, Z)),
  note('even', 'По краям 35 см', v(8.03, 0.75, Z - 0.05)),
]

const BED: OverlayItem[] = [
  solid('base', [box(5.9, 0.4, Z, 2.7, 0.5, 1.2), box(9.2, 0.4, Z, 2.7, 0.5, 1.2)], BASE),
  solid(
    'dabs',
    [4.85, 5.9, 6.95].map((x) => box(x, 0.8, Z, 0.4, 0.3, 1.1)),
    GLUE,
    'Лепёшки клея',
    v(5.9, 0.8, Z - 0.55),
  ),
  solid(
    'void',
    [box(5.375, 0.72, Z, 0.62, 0.14, 1), box(6.425, 0.72, Z, 0.62, 0.14, 1)],
    WATER,
    'В пустоте вода',
    v(6.42, 0.7, Z - 0.5),
  ),
  solid('tile-1', [box(5.35, 1.03, Z, 1.5, 0.16, 1.2), box(6.72, 1.0, Z, 1.06, 0.16, 1.2)], TILE),
  flow('load-1', v(6.15, 2.2, Z), v(6.15, 1.15, Z), BAD, 'Удар: трещина'),
  solid('bed', [box(9.2, 0.8, Z, 2.6, 0.3, 1.15)], GLUE, 'Сплошной клей', v(9.2, 0.8, Z - 0.58)),
  solid('tile-2', [box(9.2, 1.03, Z, 2.7, 0.16, 1.2)], TILE),
  flow('load-2', v(9.2, 2.2, Z), v(9.2, 1.15, Z), GOOD, 'Нагрузка разошлась'),
]

const CEILING: OverlayItem[] = [
  solid('slab', [box(7.5, 2.85, Z, 5.6, 0.4, 1.4)], BASE, 'Бетонная плита', v(9.4, 2.85, Z - 0.7)),
  solid(
    'hangers',
    [5.2, 6.7, 8.3, 9.8].map((x) => ({
      type: 'cylinder' as const,
      from: v(x, 2.65, Z),
      to: v(x, 1.25, Z),
      radius: 0.03,
    })),
    STEEL,
    'Подвес держит плита',
    v(5.2, 2.2, Z),
  ),
  solid('frame', [box(7.5, 1.2, Z, 5.4, 0.1, 0.12)], STEEL),
  solid(
    'board',
    [box(6.15, 1.08, Z, 2.9, 0.12, 1.4), box(9.25, 1.08, Z, 2.1, 0.12, 1.4)],
    WALL,
    'Гипсокартон',
    v(5.6, 1.05, Z - 0.7),
  ),
  solid(
    'duct',
    [{ type: 'cylinder', from: v(7.45, 1.95, Z - 0.7), to: v(7.45, 1.95, Z + 0.7), radius: 0.42 }],
    look('#b8c4cc'),
    'Воздуховод',
    v(7.45, 1.95, Z - 0.7),
  ),
  solid('hatch', [box(7.9, 1.08, Z, 0.54, 0.1, 1.2)], CUT, 'Люк для доступа', v(7.9, 1, Z - 0.6)),
  flow('light', v(9.4, 1, Z), v(9.4, 0.1, Z), LIGHT, 'Светильник'),
]

/** Two walls seen from above-front: the same bump under frontal and under side light. */
const RAKING: OverlayItem[] = [
  solid('wall-1', [box(5.8, 1.4, Z + 0.3, 2.7, 2.4, 0.15)], WALL, 'Свет напротив', v(5.8, 2.75, Z)),
  solid('wall-2', [box(9.2, 1.4, Z + 0.3, 2.7, 2.4, 0.15)], WALL, 'Свет сбоку', v(9.2, 2.75, Z)),
  solid(
    'bumps',
    [v(5.8, 1.4, Z + 0.22), v(9, 1.4, Z + 0.22)].map((center) => ({
      type: 'sphere' as const,
      center,
      radius: 0.13,
    })),
    look('#d5d2ca'),
  ),
  flow('front', v(5.8, 0.6, Z - 1.4), v(5.8, 1.3, Z + 0.05), LIGHT),
  note('hidden', 'Бугорок почти не виден', v(5.8, 1.45, Z + 0.1)),
  flow('side', v(7.75, 1.95, Z + 0.1), v(8.8, 1.47, Z + 0.15), LIGHT),
  solid(
    'shadow',
    [box(9.65, 1.25, Z + 0.21, 1.05, 0.16, 0.04)],
    SHADOW,
    'Длинная тень',
    v(9.8, 1.25, Z + 0.15),
  ),
]

export const overlays: StageOverlays = ({ model }) => {
  const room = (id: string) => model.rooms.find((item) => item.id === id) ?? model.rooms[0]!
  const living = room('living')
  const bath = room('bathroom-1')
  const middle = (living.x0 + living.x1) / 2

  const list: Overlay[] = [
    { id: 'layout', title: 'Раскладка: с угла и от центра', items: LAYOUT },
    { id: 'bed', title: 'Клей: лепёшки и сплошной слой', items: BED },
    {
      id: 'wall-tiles',
      title: 'Плитка на стенах',
      items: [
        note('window', 'У окна плитку подрезают', v((bath.x0 + bath.x1) / 2, 1.6, bath.z1)),
        note('corner', 'В углу эластичный шов', v(bath.x0, 1.1, bath.z1)),
        note('niche', 'Подрезка в дальнем углу', v(bath.x0, 1.2, bath.z0 + 0.6)),
      ],
    },
    {
      id: 'floor',
      title: 'Чистовой пол',
      items: [
        flow(
          'main-line',
          v(living.x0 + 0.4, 0.25, living.z0 + 2.3),
          v(living.x1 - 0.4, 0.25, living.z0 + 2.3),
          GOOD,
          'Главная линия швов',
        ),
        note('gap', 'Зазор под плинтус', v(living.x1 - 0.05, 0.2, (living.z0 + living.z1) / 2)),
        note('door', 'Стык покрытий под дверью', v(living.x1 + 0.6, 0.2, living.z1 + 0.1)),
      ],
    },
    { id: 'ceiling', title: 'Подвесной потолок в разрезе', items: CEILING },
    { id: 'raking', title: 'Одна стена, разный свет', items: RAKING },
    {
      id: 'paint-order',
      title: 'Порядок покраски',
      items: [
        flow(
          'down',
          v(living.x0 + 1, 2.5, living.z1 - 0.15),
          v(living.x0 + 1, 0.6, living.z1 - 0.15),
          GOOD,
          'Сверху вниз',
        ),
        flow(
          'along',
          v(living.x0 + 5, 1.7, living.z1 - 0.15),
          v(living.x0 + 7.5, 1.7, living.z1 - 0.15),
          WATER,
          'Край остаётся мокрым',
        ),
        note('floor', 'Пол ещё без покрытия', v(middle, 0.15, living.z0 + 2.4)),
      ],
    },
  ]
  return list
}
