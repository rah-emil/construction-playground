import type { Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import type { MaterialLook } from '@/domain/catalog'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { columnEndZone, HOOPS, SIZE } from '@/construction'

const look = (color: string, opacity?: number): MaterialLook => ({ color, pattern: 'plain', opacity })
const GROUND = look('#7e22ce')
const FORCE = look('#c2410c')
const GOOD = look('#6f9a52')
const BAD = look('#c0392b')
const BODY = look('#b9bcc0')
const FLOOR = look('#d6d3c9')
const CRACK = look('#111827')

const p = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const tube = (radius: number, ...points: Vec3[]): Primitive => ({ type: 'tube', radius, points })
const ball = (x: number, y: number, z: number, radius: number): Primitive => ({
  type: 'sphere',
  center: p(x, y, z),
  radius,
})
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Primitive => ({
  type: 'box',
  center: p((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: p(x1 - x0, y1 - y0, z1 - z0),
})

export const overlays: StageOverlays = ({ model }) => {
  const { length, width } = model.params
  const axisX = (i: number) => 0.15 + (i * (length - 0.3)) / 3
  const axisZ = (i: number) => 0.15 + (i * (width - 0.3)) / 2

  // Height of a bar = reference peak ground acceleration on rock (agR), 0.1 g = 2 m.
  const zones: Overlay = {
    id: 'zones',
    title: 'Зоны Кипра: ускорение скального грунта',
    items: [
      ...[
        { g: 0.15, name: 'Зона 1: 0,15 g', look: look('#e9c46a') },
        { g: 0.2, name: 'Зона 2: 0,20 g', look: look('#e58f3c') },
        { g: 0.25, name: 'Зона 3: 0,25 g, Лимасол', look: BAD },
      ].map((zone, i): OverlayItem => ({
        id: `zone-${i + 1}`,
        label: zone.name,
        labelAt: p(i * 4 + 1.2, zone.g * 20, 0),
        geometry: [box(i * 4, 0, 0, i * 4 + 2.4, zone.g * 20, 2.4)],
        look: zone.look,
      })),
      {
        id: 'shake',
        label: 'Так дёргается земля, а не дом',
        labelAt: p(5.2, -0.8, -0.4),
        arrow: { from: p(2, -0.8, -0.4), to: p(8.6, -0.8, -0.4), width: 0.26 },
        look: GROUND,
      },
    ],
  }

  const lag = 0.9
  const inertia: Overlay = {
    id: 'inertia',
    title: 'Земля ушла вправо, крыша отстала',
    items: [
      {
        id: 'ghost',
        label: 'Крыша хочет остаться здесь',
        labelAt: p(3, 3.4, -0.1),
        geometry: [box(-lag, 2.8, -0.1, length - lag, 3.35, width + 0.1)],
        look: look('#c2410c', 0.35),
      },
      ...[0, 1, 2, 3].map((i): OverlayItem => ({
        id: `lean-${i}`,
        geometry: [
          tube(
            0.09,
            p(axisX(i), 0.1, -0.35),
            p(axisX(i) - lag * 0.35, 1.45, -0.35),
            p(axisX(i) - lag, 2.85, -0.35),
          ),
        ],
        look: BAD,
      })),
      {
        id: 'force',
        label: 'Сила инерции',
        labelAt: p(4.5, 4.3, width / 2),
        arrow: { from: p(9.5, 4.2, width / 2), to: p(3.5, 4.2, width / 2), width: 0.4 },
        look: FORCE,
      },
      {
        id: 'ground',
        label: 'Рывок грунта',
        labelAt: p(8, -1.3, -0.6),
        arrow: { from: p(3.5, -1.3, -0.6), to: p(11.5, -1.3, -0.6), width: 0.42 },
        look: GROUND,
      },
    ],
  }

  const turned = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    angle: number,
    y0: number,
    y1: number,
  ): Primitive => ({
    type: 'box',
    center: p(cx, (y0 + y1) / 2, cz),
    size: p(w, y1 - y0, d),
    rotY: angle,
  })
  const shape: Overlay = {
    id: 'plan-shape',
    title: 'Три плана при одном толчке',
    items: [
      {
        id: 'simple',
        label: 'Простой и симметричный',
        labelAt: p(3, 2.2, 2.5),
        geometry: [box(0, 0, 0, 6, 2, 5)],
        look: GOOD,
      },
      {
        id: 'angle',
        label: 'Г-образный: трещина в углу',
        labelAt: p(11.7, 2.2, 3.8),
        geometry: [box(9, 0, 0, 11.4, 2, 7), box(11.4, 0, 4.6, 15.5, 2, 7)],
        look: look('#d9a441'),
      },
      {
        id: 'crack',
        geometry: [
          tube(0.13, p(11.4, 2.05, 4.6), p(11.1, 2.05, 5.3), p(11.5, 2.05, 6), p(11.2, 2.05, 7)),
          tube(0.12, p(11.45, 2, 4.52), p(11.55, 1.2, 4.52), p(11.4, 0.1, 4.52)),
        ],
        look: CRACK,
      },
      { id: 'was', geometry: [box(18.5, 0, 0, 24.5, 0.06, 5)], look: look('#9ca3af', 0.7) },
      {
        id: 'twist',
        label: 'Жёсткая стена с краю: закрутило',
        labelAt: p(21.5, 2.2, 2.5),
        geometry: [turned(21.4, 3.3, 6, 5, -0.3, 0.06, 2)],
        look: BAD,
      },
      { id: 'core', geometry: [turned(18.75, 2.5, 0.5, 5.05, -0.3, 0.06, 2.3)], look: CRACK },
      ...[3, 12, 21.5].map((x, i): OverlayItem => ({
        id: `push-${i}`,
        arrow: { from: p(x, 0.3, -3.8), to: p(x, 0.3, -0.9), width: 0.3 },
        look: GROUND,
      })),
    ],
  }

  const storeys = (x: number, soft: boolean): OverlayItem[] => {
    const shift = [0, soft ? 1.1 : 0.12, soft ? 1.18 : 0.24, soft ? 1.24 : 0.36]
    const material = soft ? BAD : GOOD
    const parts: Primitive[] = []
    const infill: Primitive[] = []
    for (let level = 0; level < 3; level++) {
      const y = level * 3
      for (const column of [0, 3, 6])
        parts.push(
          tube(0.17, p(x + column + shift[level]!, y, 0), p(x + column + shift[level + 1]!, y + 3, 0)),
        )
      parts.push(box(x + shift[level + 1]! - 0.2, y + 2.85, -0.9, x + 6.2 + shift[level + 1]!, y + 3.1, 0.9))
      if (!soft || level > 0)
        for (const bay of [0, 3])
          infill.push(
            box(
              x + bay + shift[level + 1]! + 0.25,
              y + 0.15,
              -0.1,
              x + bay + 2.75 + shift[level + 1]!,
              y + 2.8,
              0.12,
            ),
          )
    }
    return [
      { id: soft ? 'soft-frame' : 'even-frame', geometry: parts, look: material },
      { id: soft ? 'soft-infill' : 'even-infill', geometry: infill, look: look('#d8a27a') },
    ]
  }
  const soft: Overlay = {
    id: 'soft-storey',
    title: 'Мягкий этаж (перемещения увеличены)',
    items: [
      { id: 'floor', geometry: [box(-1, -0.25, -1.4, 18.5, 0, 1.4)], look: FLOOR },
      ...storeys(0, false),
      ...storeys(10.5, true),
      { id: 'even', label: 'Все этажи похожи', labelAt: p(3.2, 9.3, 0) },
      { id: 'garage', label: 'Открытый низ: весь сдвиг здесь', labelAt: p(14.2, 1.6, -0.3) },
      { id: 'rigid', label: 'Верх движется одним ящиком', labelAt: p(14.8, 9.3, 0) },
    ],
  }

  const short: Overlay = {
    id: 'short-column',
    title: 'Короткая колонна',
    items: [
      {
        id: 'floor',
        geometry: [box(-1, -0.25, -0.8, 14, 0, 0.8), box(-0.4, 3.2, -0.5, 13.4, 3.7, 0.5)],
        look: BODY,
      },
      {
        id: 'free',
        label: 'Свободная: гнётся вся',
        labelAt: p(0.3, 1.6, -0.3),
        geometry: [box(0, 0, -0.3, 0.6, 3.2, 0.3), box(3.5, 0, -0.3, 4.1, 3.2, 0.3)],
        look: GOOD,
      },
      {
        id: 'wall',
        label: 'Стенка до подоконника',
        labelAt: p(7.3, 1, -0.2),
        geometry: [box(4.1, 0, -0.18, 8.6, 2, 0.18), box(9.2, 0, -0.18, 12.7, 2, 0.18)],
        look: look('#d8a27a'),
      },
      {
        id: 'short',
        geometry: [box(8.6, 0, -0.3, 9.2, 3.2, 0.3), box(12.7, 0, -0.3, 13.3, 3.2, 0.3)],
        look: BAD,
      },
      {
        id: 'crack',
        label: 'Гнуться негде: X-трещина',
        labelAt: p(8.9, 2.75, -0.35),
        geometry: [
          tube(0.05, p(8.62, 2.05, -0.34), p(9.18, 3.15, -0.34)),
          tube(0.05, p(9.18, 2.05, -0.34), p(8.62, 3.15, -0.34)),
          tube(0.05, p(12.72, 2.05, -0.34), p(13.28, 3.15, -0.34)),
          tube(0.05, p(13.28, 2.05, -0.34), p(12.72, 3.15, -0.34)),
        ],
        look: CRACK,
      },
      {
        id: 'push',
        arrow: { from: p(3, 4.4, 0), to: p(10, 4.4, 0), width: 0.24 },
        label: 'Перекрытие сдвигается',
        labelAt: p(6.5, 4.4, 0),
        look: FORCE,
      },
    ],
  }

  const damaged = (x: number, good: boolean): OverlayItem[] => {
    const hinges = good
      ? [p(x + 0.7, 3, 0), p(x + 3.5, 3, 0), p(x + 0.7, 6, 0), p(x + 3.5, 6, 0)]
      : [p(x, 0.35, 0), p(x + 4.2, 0.35, 0), p(x + 1.2, 2.7, 0), p(x + 5.4, 2.7, 0)]
    const lean = good ? 0.5 : 1.3
    const upper = good ? 1 : 1.35
    return [
      {
        id: good ? 'good' : 'bad',
        geometry: [
          tube(good ? 0.3 : 0.16, p(x, 0, 0), p(x + lean, 3, 0)),
          tube(good ? 0.3 : 0.16, p(x + 4.2, 0, 0), p(x + 4.2 + lean, 3, 0)),
          tube(good ? 0.3 : 0.16, p(x + lean, 3, 0), p(x + upper, 6, 0)),
          tube(good ? 0.3 : 0.16, p(x + 4.2 + lean, 3, 0), p(x + 4.2 + upper, 6, 0)),
          tube(good ? 0.2 : 0.34, p(x + lean, 3, 0), p(x + 4.2 + lean, 3, 0)),
          tube(good ? 0.2 : 0.34, p(x + upper, 6, 0), p(x + 4.2 + upper, 6, 0)),
        ],
        look: good ? GOOD : BAD,
      },
      {
        id: good ? 'good-hinges' : 'bad-hinges',
        geometry: hinges.map((h) => ball(h.x + (good ? (h.y === 3 ? 0.5 : 1) : 0), h.y, 0, 0.42)),
        look: look('#f2b134'),
      },
    ]
  }
  const order: Overlay = {
    id: 'damage-order',
    title: 'Где разрешено повредиться',
    items: [
      { id: 'floor', geometry: [box(-1, -0.25, -0.8, 17, 0, 0.8)], look: FLOOR },
      ...damaged(0, true),
      ...damaged(9.5, false),
      { id: 'good-label', label: 'Гнутся концы балок: дом стоит', labelAt: p(3, 6.5, 0) },
      { id: 'bad-label', label: 'Сдались колонны: этаж падает', labelAt: p(12.8, 6.5, 0) },
      { id: 'hinge', label: 'Место повреждения', labelAt: p(4, 2.5, -0.3) },
    ],
  }

  const column = { x: axisX(1), z: axisZ(0) }
  const { storeyHeight } = model.params
  const highZone = storeyHeight - SIZE.beamHeight - columnEndZone(storeyHeight - SIZE.beamHeight)
  const hoops: Overlay = {
    id: 'hoop-zones',
    title: 'Концы колонны — самое важное место',
    items: [
      {
        id: 'low',
        label: 'Низ: частые замкнутые хомуты',
        labelAt: p(column.x + 0.25, 0.4, column.z),
        geometry: [
          box(column.x - 0.24, 0.02, column.z - 0.24, column.x + 0.24, HOOPS.lap.length, column.z + 0.24),
        ],
        look: look('#f2b134', 0.45),
      },
      {
        id: 'high',
        label: 'Верх и узел с балкой',
        labelAt: p(column.x + 0.25, highZone + 0.2, column.z),
        geometry: [
          box(column.x - 0.24, highZone, column.z - 0.24, column.x + 0.24, storeyHeight, column.z + 0.24),
        ],
        look: look('#f2b134', 0.45),
      },
      { id: 'middle', label: 'Середине легче', labelAt: p(column.x - 0.2, 1.4, column.z) },
    ],
  }

  const things: Overlay = {
    id: 'loose-things',
    title: 'Что падает раньше дома',
    items: [
      {
        id: 'fridge',
        label: 'Холодильник: к стене',
        labelAt: p(9.2, 2, 3.2),
        arrow: { from: p(9.2, 2, 4.2), to: p(9.2, 2, 2.4), width: 0.16 },
        look: FORCE,
      },
      {
        id: 'wardrobe',
        label: 'Высокий шкаф: к стене',
        labelAt: p(11.9, 2.1, 3.6),
        arrow: { from: p(11.9, 2.1, 4.2), to: p(11.9, 2.1, 2.2), width: 0.16 },
        look: FORCE,
      },
      {
        id: 'wall',
        label: 'Перегородка: связи с каркасом',
        labelAt: p(9.95, 2.4, 0.9),
        geometry: [box(9.8, 0.2, 0.3, 10.1, 2.75, 4.8)],
        look: look('#c0392b', 0.35),
      },
    ],
  }

  // Shift of the roof: the same push, four combinations of building and ground.
  const building = (x: number, floors: number, shift: number): Primitive[] =>
    Array.from({ length: floors }, (_, i) => {
      const dx = shift * ((i + 1) / floors) ** 1.3
      return box(x + dx, i * 1.5 + 0.06, -1.3, x + 2.8 + dx, (i + 1) * 1.5, 1.3)
    })
  const rhythm: Overlay = {
    id: 'soil-rhythm',
    title: 'Скала и мягкий грунт (перемещения увеличены)',
    items: [
      {
        id: 'rock',
        label: 'Скала: толчок короткий и частый',
        labelAt: p(4.5, -1, -2.2),
        geometry: [box(-1, -2, -2, 10.4, 0, 2)],
        look: look('#8b8f94'),
      },
      {
        id: 'soft-ground',
        label: 'Мягкий грунт: качает медленно и дольше',
        labelAt: p(17, -1, -2.2),
        geometry: [box(11.4, -2, -2, 23, 0, 2)],
        look: look('#b08d57'),
      },
      { id: 'low-rock', geometry: building(0.2, 2, 0.12), look: GOOD },
      { id: 'tall-rock', geometry: building(5.6, 8, 0.6), look: GOOD },
      { id: 'low-soft', geometry: building(12.4, 2, 0.2), look: look('#d9a441') },
      { id: 'tall-soft', geometry: building(17.4, 8, 2.1), look: BAD },
      { id: 'low-label', label: 'Низкий: разница мала', labelAt: p(13.9, 3.6, 0) },
      { id: 'tall-label', label: 'Высокий попал в ритм грунта', labelAt: p(20.6, 12.8, 0) },
      ...[4.5, 17].map((x, i): OverlayItem => ({
        id: `shake-${i}`,
        arrow: { from: p(x - 2, -2.6, -1), to: p(x + 2, -2.6, -1), width: 0.3 },
        look: GROUND,
      })),
    ],
  }

  const frame = (x: number, lean: number): Primitive[] => [
    tube(0.2, p(x, 0, 0), p(x + lean, 3.2, 0)),
    tube(0.2, p(x + 5, 0, 0), p(x + 5 + lean, 3.2, 0)),
    box(x + lean - 0.25, 3.1, -0.25, x + 5.25 + lean, 3.55, 0.25),
  ]
  const infill: Overlay = {
    id: 'infill',
    title: 'Стена вплотную и стена с зазором',
    items: [
      { id: 'floor', geometry: [box(-1, -0.25, -0.8, 15, 0, 0.8)], look: FLOOR },
      { id: 'tight-frame', geometry: frame(0.3, 0.12), look: BODY },
      {
        id: 'tight-wall',
        label: 'Вплотную: стена стала распоркой',
        labelAt: p(2.9, 4, 0),
        geometry: [box(0.52, 0, -0.12, 5.12, 3.08, 0.12)],
        look: look('#d8a27a'),
      },
      {
        id: 'strut',
        label: 'Сжатая диагональ',
        labelAt: p(2.2, 1.9, -0.3),
        geometry: [
          tube(0.07, p(0.6, 3, -0.2), p(5, 0.1, -0.2)),
          tube(0.04, p(0.9, 0.3, -0.2), p(2.2, 1.1, -0.2), p(3.4, 2.1, -0.2), p(4.9, 2.9, -0.2)),
        ],
        look: CRACK,
      },
      { id: 'loose-frame', geometry: frame(8.6, 0.32), look: GOOD },
      {
        id: 'loose-wall',
        label: 'Зазор: рама гнётся свободно',
        labelAt: p(11.4, 4, 0),
        geometry: [box(9.25, 0, -0.12, 13.2, 2.8, 0.12)],
        look: look('#d8a27a'),
      },
      {
        id: 'ties',
        label: 'Связи не дают стене упасть наружу',
        labelAt: p(11.2, 1.2, -0.3),
        geometry: [0.8, 1.6, 2.4].flatMap((y) => [
          tube(0.045, p(8.65 + y * 0.1, y, -0.05), p(9.75, y, -0.05)),
          tube(0.045, p(12.7, y, -0.05), p(13.65 + y * 0.1, y, -0.05)),
        ]),
        look: look('#1f6fb2'),
      },
      {
        id: 'push',
        label: 'Толчок',
        labelAt: p(7.1, 3.35, 0),
        arrow: { from: p(6.2, 3.3, 0), to: p(8.1, 3.3, 0), width: 0.22 },
        look: FORCE,
      },
    ],
  }

  const eras = [
    { label: 'До 1986: сейсмических норм нет', color: '#c0392b' },
    { label: '1986–1992: короткие меры', color: '#e07b39' },
    { label: '1992–1994: переход', color: '#e9b949' },
    { label: 'С 1994: кипрский кодекс', color: '#a3b85a' },
    { label: 'С 2012: Еврокоды', color: '#5d9a5b' },
  ]
  const ages: Overlay = {
    id: 'old-house',
    title: 'Год разрешения и правила',
    items: [
      { id: 'line', geometry: [box(-1, -0.12, -1.8, 20.5, 0, 1.8)], look: FLOOR },
      ...eras.map((era, i): OverlayItem => ({
        id: `era-${i}`,
        label: era.label,
        labelAt: p(i * 4.2 + 1.3, 3.5 + (i % 2) * 0.75, 0),
        geometry: [
          ...(i < 3
            ? [0.1, 1.3, 2.5].map((dx) => tube(0.12, p(i * 4.2 + dx, 0, 0), p(i * 4.2 + dx, 1.4, 0)))
            : [box(i * 4.2, 0, -1, i * 4.2 + 2.6, 1.35, 1)]),
          box(i * 4.2 - 0.1, 1.4, -1.1, i * 4.2 + 2.7, 3.1, 1.1),
        ],
        look: look(era.color),
      })),
    ],
  }

  const after: Overlay = {
    id: 'after-quake',
    title: 'После толчка: смотреть снаружи',
    items: [
      {
        id: 'out',
        label: 'Отойти от стен на открытое место',
        labelAt: p(7.5, 0.4, -7.2),
        arrow: { from: p(7.5, 0.2, -2.5), to: p(7.5, 0.2, -7), width: 0.4 },
        look: GOOD,
      },
      ...(
        [
          ['column', 'Углы дома и колонны: косые трещины, сколы', axisX(0), 1.4, -0.3],
          ['glass', 'Стёкла и плитка могут упасть', axisX(1) + 2.3, 2.3, -0.3],
          ['roof', 'Оборудование на крыше сдвинулось?', axisX(2), 4, width / 2],
          ['smell', 'Запах газа, искры, вода: не входить', axisX(3), 0.9, -0.3],
        ] as const
      ).map(([id, label, x, y, z]): OverlayItem => ({
        id,
        label,
        labelAt: p(x, y, z),
        geometry: [ball(x, y, z, 0.12)],
        look: BAD,
      })),
    ],
  }

  return [zones, rhythm, inertia, shape, soft, short, infill, order, hoops, ages, things, after]
}
