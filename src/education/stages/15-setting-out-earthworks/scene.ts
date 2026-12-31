import type { MaterialLook } from '@/domain/catalog'
import type { OverlayItem, StageOverlays } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'

const flat = (color: string, opacity = 1): MaterialLook => ({ color, pattern: 'plain', opacity })
const LINE = flat('#1f6fb2')
const LASER = flat('#e11d48')
const WATER = flat('#2f7fb8')
const DANGER = flat('#c0392b')
const GOOD = flat('#2e9b57')
const EARTH = flat('#a47b52')
const WOOD = flat('#c79a5b')
const STEEL = flat('#475569')
const MACHINE = flat('#e0a030')

const p = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Primitive => ({
  type: 'box',
  center: p((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: p(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)),
})
const bar = (from: Vec3, to: Vec3, radius: number, radiusTo = radius): Primitive => ({
  type: 'cylinder',
  from,
  to,
  radius,
  radiusTo,
})
const tripod = (x: number, y: number, z: number, height: number): Primitive[] => [
  ...[0, 2.1, 4.2].map((a) =>
    bar(p(x + Math.cos(a) * 0.45, y, z + Math.sin(a) * 0.45), p(x, y + height, z), 0.03),
  ),
  box(x - 0.13, y + height, z - 0.13, x + 0.13, y + height + 0.3, z + 0.13),
]
/** Simple figure for scale, 1.75 m. */
const person = (x: number, y: number, z: number): Primitive[] => [
  bar(p(x, y, z), p(x, y + 1.42, z), 0.17, 0.2),
  { type: 'sphere', center: p(x, y + 1.6, z), radius: 0.14 },
]
/** Soil with a sloped top between two heights, profile along x. */
const wedge = (
  x0: number,
  x1: number,
  h0: number,
  h1: number,
  base: number,
  z0: number,
  z1: number,
): Primitive => ({
  type: 'gridSolid',
  x0,
  z0,
  x1,
  z1,
  nx: 1,
  nz: 1,
  top: [h0, h1, h0, h1],
  bottom: [base, base, base, base],
})

/** Lowest and local levels of the pit bottom, read from the model. */
function pitLevels(geometry: Primitive[]) {
  const cells = geometry.flatMap((g) => {
    if (g.type === 'box')
      return [
        {
          x0: g.center.x - g.size.x / 2,
          x1: g.center.x + g.size.x / 2,
          z0: g.center.z - g.size.z / 2,
          z1: g.center.z + g.size.z / 2,
          y: g.center.y + g.size.y / 2,
        },
      ]
    return []
  })
  const lowest = cells.length ? Math.min(...cells.map((c) => c.y)) : -0.9
  const at = (x: number, z: number) =>
    cells.find((c) => x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1)?.y ?? lowest
  return { lowest, at }
}

const CUT_X = 7.4
const PLATFORM = -0.5

export const overlays: StageOverlays = ({ model, environment }) => {
  const { length: L, width: W } = model.params
  const slope = Math.tan((environment.site.slope * Math.PI) / 180)
  /** Natural surface with grass. */
  const grass = (z: number) => -0.3 + slope * (z - W / 2)
  const pit = pitLevels(model.elements.find((e) => e.id === 'earth.pit')?.geometry ?? [])
  const metres = (value: number, digits = 2) => `${value.toFixed(digits).replace('.', ',')} м`

  const station = p(17.5, grass(-6), -6)
  const eye = p(station.x, station.y + 1.6, station.z)
  const corners = [p(0, 0, 0), p(L, 0, 0), p(L, 0, W), p(0, 0, W)].map((c) => ({ ...c, y: grass(c.z) - 0.1 }))
  const borders = [p(22.3, 0, -10.8), p(-7.3, 0, -10.8)].map((c) => ({ ...c, y: grass(c.z) }))

  const low = 0.15
  const diagonal = Math.hypot(L - 2 * low, W - 2 * low)
  const height = Math.max(0.2, grass(W + 1.4) + 0.5)

  // Three trench slices, 4.4 m apart, away from the house model.
  const SLICE = { z0: -2, z1: 0, top: 0, floor: -1.7, base: -2.1 }
  const slice = (x: number): Primitive[] => [box(x, SLICE.base, SLICE.z0, x + 4, SLICE.floor, SLICE.z1)]

  const digger = p(11.5, PLATFORM, -4.2)
  const bottomPoints: OverlayItem[] = (
    [
      [1.6, 2.2, 'ok', undefined],
      [7.5, 2.2, 'ok', 'Отметка сверена'],
      [13, 2.4, 'ok', undefined],
      [2, 7.4, 'wet', 'Размокло: слой снимают'],
      [7.5, 7.3, 'ok', undefined],
      [12.8, 7.3, 'loose', 'Рыхло: зовут инженера'],
    ] as const
  ).map(([x, z, state, label], i) => ({
    id: `point-${i}`,
    label,
    labelAt: p(x, pit.at(x, z) + 0.45, z),
    geometry: [
      bar(p(x, pit.at(x, z), z), p(x, pit.at(x, z) + 0.05, z), state === 'ok' ? 0.25 : 0.85),
      ...(state === 'ok' ? [bar(p(x, pit.at(x, z), z), p(x, pit.at(x, z) + 0.45, z), 0.03)] : []),
    ],
    look: state === 'ok' ? GOOD : state === 'wet' ? WATER : DANGER,
  }))

  return [
    {
      id: 'control-points',
      title: 'Опорные точки и углы дома',
      items: [
        {
          id: 'station',
          label: 'Тахеометр',
          labelAt: p(station.x, eye.y + 0.5, station.z),
          geometry: tripod(station.x, station.y, station.z, 1.45),
          look: MACHINE,
        },
        ...borders.map((c, i) => ({
          id: `border-${i}`,
          label: 'Точка границы',
          labelAt: p(c.x, c.y + 0.9, c.z),
          geometry: [bar(c, p(c.x, c.y + 0.7, c.z), 0.09), bar(eye, p(c.x, c.y + 0.6, c.z), 0.02)],
          look: DANGER,
        })),
        ...corners.map((c, i) => ({
          id: `corner-${i}`,
          label: i === 3 ? 'Угол будущего дома' : undefined,
          labelAt: p(c.x, c.y + 0.9, c.z),
          geometry: [bar(c, p(c.x, c.y + 0.7, c.z), 0.08), bar(eye, p(c.x, c.y + 0.6, c.z), 0.018)],
          look: LINE,
        })),
        {
          id: 'benchmark',
          label: 'Репер: известная высота',
          labelAt: p(-5.5, grass(-4) + 1, -4),
          geometry: [bar(p(-5.5, grass(-4) - 0.1, -4), p(-5.5, grass(-4) + 0.6, -4), 0.22, 0.1)],
          look: GOOD,
        },
      ],
    },
    {
      id: 'topsoil-story',
      title: 'Почва отдельно',
      items: [
        {
          id: 'heap',
          label: 'Почва ждёт возвращения в сад',
          labelAt: p(-4.9, grass(14.6) + 2.1, 14.6),
          arrow: { from: p(3.2, 0.6, 8), to: p(-2.8, 1.2, 13.6), flow: true, width: 0.16 },
          look: flat('#5b4632'),
        },
        { id: 'bare', label: 'Растительный слой снят', labelAt: p(2.6, grass(6) - 0.1, 6) },
        { id: 'edge', label: 'Здесь почву не трогают', labelAt: p(-6.3, grass(7) + 0.1, 7) },
      ],
    },
    {
      id: 'diagonals',
      title: 'Равные диагонали',
      items: [
        {
          id: 'first',
          geometry: [bar(p(low, height, low), p(L - low, height, W - low), 0.025)],
          dimension: {
            from: p(low, height, low),
            to: p(L - low, height, W - low),
            text: `диагональ 1 = ${metres(diagonal)}`,
          },
          look: LINE,
        },
        {
          id: 'second',
          geometry: [bar(p(L - low, height, low), p(low, height, W - low), 0.025)],
          label: `Диагональ 2 = ${metres(diagonal)}`,
          labelAt: p(L * 0.24, height, W * 0.76),
          look: LINE,
        },
        {
          id: 'triangle',
          label: 'Проверка 3–4–5: угол прямой',
          labelAt: p(2.9, height, 1.2),
          geometry: [
            {
              type: 'tube',
              radius: 0.035,
              points: [
                p(low, height, low),
                p(low + 4, height, low),
                p(low, height, low + 3),
                p(low, height, low),
              ],
            },
          ],
          look: flat('#d97706'),
        },
        { id: 'column', label: 'Пересечение осей — центр колонны', labelAt: p(L - low, height, W - low) },
      ],
    },
    {
      id: 'digging',
      title: 'Экскаватор и край',
      items: [
        {
          id: 'machine',
          label: 'Экскаватор отступает от края',
          labelAt: p(digger.x + 0.4, digger.y + 3.4, digger.z - 0.6),
          geometry: [
            box(digger.x - 1.2, digger.y, digger.z - 1.4, digger.x - 0.7, digger.y + 0.6, digger.z + 1.4),
            box(digger.x + 0.7, digger.y, digger.z - 1.4, digger.x + 1.2, digger.y + 0.6, digger.z + 1.4),
            box(
              digger.x - 1.1,
              digger.y + 0.7,
              digger.z - 1.5,
              digger.x + 1.1,
              digger.y + 1.6,
              digger.z + 0.9,
            ),
            box(digger.x - 1, digger.y + 1.6, digger.z - 0.3, digger.x - 0.1, digger.y + 2.6, digger.z + 0.9),
            bar(
              p(digger.x + 0.4, digger.y + 1.4, digger.z + 0.8),
              p(digger.x + 0.4, digger.y + 3, digger.z + 2.9),
              0.17,
            ),
            bar(
              p(digger.x + 0.4, digger.y + 3, digger.z + 2.9),
              p(digger.x + 0.4, digger.y + 0.6, digger.z + 4.6),
              0.13,
            ),
            box(digger.x, digger.y - 0.05, digger.z + 4.3, digger.x + 0.8, digger.y + 0.6, digger.z + 4.95),
          ],
          look: MACHINE,
        },
        {
          id: 'edge',
          label: 'У края без груза',
          labelAt: p(4, PLATFORM + 0.1, -1.5),
          geometry: [box(-0.8, PLATFORM + 0.02, -2.2, L + 0.8, PLATFORM + 0.06, -0.85)],
          look: flat('#c0392b', 0.55),
        },
        { id: 'heap', label: 'Отвал для обратной засыпки', labelAt: p(20, grass(-5.4) + 2.2, -5.4) },
        { id: 'rib', label: 'Углубление под ребро', labelAt: p(5.05, pit.lowest + 0.1, 2.4) },
      ],
    },
    {
      id: 'zero-level',
      title: 'Высота от нуля',
      items: [
        {
          id: 'laser',
          label: 'Лазер: горизонтальный луч',
          labelAt: p(CUT_X, 1.35, -1.3),
          geometry: [
            ...tripod(CUT_X - 0.6, PLATFORM, -2.6, 1.35),
            bar(p(CUT_X, 1, -2.6), p(CUT_X, 1, 5.4), 0.012),
          ],
          look: LASER,
        },
        {
          id: 'rod',
          label: 'Рейка стоит на дне',
          labelAt: p(CUT_X, 1.5, 2.6),
          geometry: [box(CUT_X - 0.04, pit.at(CUT_X - 0.1, 2.6), 2.57, CUT_X + 0.02, 1.3, 2.63)],
          look: WOOD,
        },
        {
          id: 'zero',
          label: '±0,000 — верх будущей плиты',
          labelAt: p(CUT_X, 0.05, 5),
          geometry: [bar(p(CUT_X, 0, -1.6), p(CUT_X, 0, 5.8), 0.012)],
          look: LINE,
        },
        {
          id: 'depth-slab',
          dimension: {
            from: p(CUT_X, 0, 3.4),
            to: p(CUT_X, pit.at(CUT_X - 0.1, 3.4), 3.4),
          },
        },
        {
          id: 'depth-rib',
          label: 'Под ребром глубже',
          labelAt: p(CUT_X, pit.lowest - 0.3, 0.6),
          dimension: { from: p(CUT_X, 0, 0.25), to: p(CUT_X, pit.lowest, 0.25) },
        },
      ],
    },
    {
      id: 'bank-types',
      title: 'Три стенки',
      items: [
        {
          id: 'soil-a',
          label: 'Без опоры: обвал',
          labelAt: p(2, 1.1, -1),
          geometry: [
            ...slice(0),
            box(0, SLICE.floor, SLICE.z0, 1.3, SLICE.top, SLICE.z1),
            wedge(2.5, 3.3, -1.1, SLICE.top, SLICE.floor, SLICE.z0, SLICE.z1),
            box(3.3, SLICE.floor, SLICE.z0, 4, SLICE.top, SLICE.z1),
            wedge(1.5, 2.5, SLICE.floor + 0.05, -1.1, SLICE.floor, SLICE.z0, SLICE.z1),
          ],
          look: EARTH,
        },
        {
          id: 'slide',
          label: 'Кусок съезжает вниз',
          labelAt: p(3.4, 0.35, -2),
          arrow: { from: p(3.15, 0.15, -2.15), to: p(1.95, -1.15, -2.15), width: 0.09 },
          look: DANGER,
        },
        {
          id: 'soil-b',
          label: 'Откос: грунту некуда падать',
          labelAt: p(7.5, 1.1, -1),
          geometry: [
            ...slice(5.5),
            wedge(5.5, 6.9, SLICE.top, SLICE.floor + 0.01, SLICE.floor, SLICE.z0, SLICE.z1),
            wedge(8.1, 9.5, SLICE.floor + 0.01, SLICE.top, SLICE.floor, SLICE.z0, SLICE.z1),
          ],
          look: EARTH,
        },
        { id: 'worker-b', geometry: person(7.5, SLICE.floor, -1), look: GOOD },
        {
          id: 'soil-c',
          label: 'Крепление: щиты и распорки',
          labelAt: p(13, 1.1, -1),
          geometry: [
            ...slice(11),
            box(11, SLICE.floor, SLICE.z0, 12.2, SLICE.top, SLICE.z1),
            box(13.8, SLICE.floor, SLICE.z0, 15, SLICE.top, SLICE.z1),
          ],
          look: EARTH,
        },
        {
          id: 'boards',
          geometry: [
            box(12.2, SLICE.floor, SLICE.z0, 12.28, SLICE.top + 0.15, SLICE.z1),
            box(13.72, SLICE.floor, SLICE.z0, 13.8, SLICE.top + 0.15, SLICE.z1),
          ],
          look: WOOD,
        },
        {
          id: 'struts',
          geometry: [-0.35, -1.2].flatMap((y) =>
            [-1.8, -0.2].map((z) => bar(p(12.28, y, z), p(13.72, y, z), 0.05)),
          ),
          look: STEEL,
        },
        { id: 'worker-c', geometry: person(13, SLICE.floor, -1), look: GOOD },
      ],
    },
    {
      id: 'water-paths',
      title: 'Путь воды',
      items: [
        {
          id: 'ditch-west',
          label: 'Канава выше дома перехватывает дождь',
          labelAt: p(L / 2, grass(W + 2.6) + 0.3, W + 2.6),
          arrow: {
            from: p(L / 2 - 0.4, PLATFORM + 0.3, W + 2.5),
            to: p(-2.4, PLATFORM + 0.3, W + 2.3),
            flow: true,
            width: 0.14,
          },
          look: WATER,
        },
        {
          id: 'ditch-east',
          arrow: {
            from: p(L / 2 + 0.4, PLATFORM + 0.3, W + 2.5),
            to: p(L + 2.2, PLATFORM + 0.3, W + 2.3),
            flow: true,
            width: 0.14,
          },
          look: WATER,
        },
        {
          id: 'pit-east',
          label: 'По дну к приямку',
          labelAt: p(L + 0.4, pit.lowest + 0.3, W / 2),
          arrow: {
            from: p(L + 0.4, pit.lowest + 0.18, W),
            to: p(L + 0.4, pit.lowest + 0.12, 0.3),
            flow: true,
            width: 0.09,
          },
          look: WATER,
        },
        {
          id: 'pit-south',
          arrow: {
            from: p(0.5, pit.lowest + 0.18, -0.45),
            to: p(L - 0.3, pit.lowest + 0.12, -0.45),
            flow: true,
            width: 0.09,
          },
          look: WATER,
        },
        {
          id: 'pump',
          label: 'Насос уводит воду в сторону',
          labelAt: p(L + 1.6, 0.2, -2),
          arrow: {
            from: p(L + 2.1, PLATFORM + 0.15, -1.9),
            to: p(L + 4, PLATFORM - 0.1, -4),
            flow: true,
            width: 0.1,
          },
          look: WATER,
        },
      ],
    },
    { id: 'bottom-check', title: 'Осмотр дна', items: bottomPoints },
    {
      id: 'flooded',
      title: 'Котлован после ливня',
      items: [
        {
          id: 'water',
          label: 'Дно размокает, пока стоит вода',
          labelAt: p(L / 2, -0.55, W / 2),
          geometry: [box(-0.78, pit.lowest + 0.02, -0.78, L + 0.78, pit.lowest + 0.32, W + 0.78)],
          look: flat('#3f7f9f', 0.7),
        },
      ],
    },
    {
      id: 'gravel-on-mud',
      title: 'Щебень на грязи',
      items: [
        {
          id: 'mud',
          label: 'Мягкий слой остался под щебнем',
          labelAt: p(CUT_X, pit.at(CUT_X - 0.1, 3) - 0.12, 3),
          // On the face of the cut, from the rib trench to the middle rib.
          geometry: [
            box(CUT_X, pit.at(CUT_X - 0.1, 3) - 0.22, 0.5, CUT_X + 0.02, pit.at(CUT_X - 0.1, 3), 4.55),
          ],
          look: flat('#3f7f9f', 0.75),
          onTop: true,
        },
        ...[1.4, 2.6, 3.8].map((z, i) => ({
          id: `sink-${i}`,
          label: i === 1 ? 'Осядет уже под домом' : undefined,
          labelAt: p(CUT_X, 0.75, z),
          arrow: { from: p(CUT_X, 0.6, z), to: p(CUT_X, pit.at(CUT_X - 0.1, 3) + 0.2, z), width: 0.06 },
          look: DANGER,
        })),
      ],
    },
  ]
}
