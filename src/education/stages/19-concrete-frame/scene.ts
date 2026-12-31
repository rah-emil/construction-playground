import type { MaterialLook } from '@/domain/catalog'
import type { OverlayItem, StageOverlays } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { columnEndZone, columnHoops, HOOPS } from '@/construction'

const flat = (color: string, opacity = 1): MaterialLook => ({ color, pattern: 'plain', opacity })
const STEEL = flat('#4b5563')
const HOOP = flat('#1f6fb2')
const TENSION = flat('#c2410c', 0.55)
const LOAD = flat('#c2410c')
const FAULT = flat('#b91c1c')
const CONCRETE = flat('#9aa1a8')
const GOOD = flat('#2e9b57')

const p = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Primitive => ({
  type: 'box',
  center: p((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: p(x1 - x0, y1 - y0, z1 - z0),
})
const bar = (from: Vec3, to: Vec3, radius: number): Primitive => ({ type: 'cylinder', from, to, radius })
const ball = (x: number, y: number, z: number, radius: number): Primitive => ({
  type: 'sphere',
  center: p(x, y, z),
  radius,
})
const hoop = (x: number, y: number, z: number, half: number, radius: number): Primitive => ({
  type: 'tube',
  radius,
  points: [
    p(x - half, y, z - half),
    p(x + half, y, z - half),
    p(x + half, y, z + half),
    p(x - half, y, z + half),
    p(x - half, y, z - half),
  ],
})

/** Column of the hoop scheme: bars bend outwards between hoops that stand too far apart. */
function squeezed(x: number, height: number, gap: number): { bars: Primitive[]; hoops: Primitive[] } {
  const half = 0.3
  const bulge = Math.max(0, gap - 0.35) * 0.3
  const count = Math.round(height / gap)
  const steps = count * 6
  const bars = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([sx, sz]): Primitive => ({
    type: 'tube',
    radius: 0.03,
    points: Array.from({ length: steps + 1 }, (_, i) => {
      const out = half + bulge * Math.abs(Math.sin((Math.PI * i) / 6))
      return p(x + sx! * out, (height * i) / steps, sz! * out)
    }),
  }))
  return {
    bars,
    hoops: Array.from({ length: count + 1 }, (_, i) => hoop(x, gap * i, 0, half + 0.035, 0.018)),
  }
}

/** Drawing of the model column: elevation with the real hoop heights on the left, section on the right. */
function drawing(beamBottom: number, beamTop: number): OverlayItem[] {
  const scale = 1.25
  const [x, half] = [5.6, 0.32]
  const y = (height: number) => height * scale
  const ends = { lap: HOOPS.lap.length, top: beamBottom - columnEndZone(beamBottom) }
  const mm = (metres: number) => Math.round(metres * 1000)
  const zone = (id: string, from: number, to: number, color: string, label: string): OverlayItem => ({
    id,
    label,
    labelAt: p(x + 0.9, y((from + to) / 2), 0),
    geometry: [box(x + 0.5, y(from) + 0.02, -0.03, x + 0.58, y(to) - 0.02, 0.03)],
    look: flat(color),
  })
  const [cx, cy, side, r] = [9.8, 2.3, 1.1, 0.09]
  const corner = side - 0.2
  const tie = corner + r + 0.035
  return [
    {
      id: 'elevation-bars',
      geometry: [-half, 0, half].map((dx) => bar(p(x + dx, 0, 0), p(x + dx, y(beamTop), 0), 0.028)),
      look: STEEL,
    },
    {
      id: 'elevation-hoops',
      geometry: columnHoops(beamBottom, beamTop).map((h) =>
        bar(p(x - half - 0.05, y(h), -0.04), p(x + half + 0.05, y(h), -0.04), 0.014),
      ),
      look: HOOP,
    },
    {
      id: 'beam',
      geometry: [box(x - 1.3, y(beamBottom), 0.1, x + 0.42, y(beamTop), 0.14)],
      look: flat('#9aa1a8', 0.45),
    },
    zone('zone-lap', 0, ends.lap, '#c2410c', `Низ, нахлёст: шаг ${mm(HOOPS.lap.spacing)} мм`),
    zone('zone-middle', ends.lap, ends.top, '#6b7280', `Середина: шаг до ${mm(HOOPS.middle)} мм`),
    zone('zone-end', ends.top, beamBottom, '#c2410c', `Верх: шаг до ${mm(HOOPS.end.spacing)} мм`),
    zone('zone-joint', beamBottom, beamTop, '#b91c1c', `Узел: шаг до ${mm(HOOPS.end.spacing)} мм`),
    {
      id: 'section-concrete',
      geometry: [box(cx - side - 0.25, cy - side - 0.25, 0.1, cx + side + 0.25, cy + side + 0.25, 0.16)],
      look: flat('#cfd3d6'),
    },
    {
      id: 'section-bars',
      label: '8 Ø16: восемь стержней по 16 мм',
      labelAt: p(cx, cy - side - 0.45, 0),
      geometry: [
        [-1, -1],
        [0, -1],
        [1, -1],
        [1, 0],
        [1, 1],
        [0, 1],
        [-1, 1],
        [-1, 0],
      ].map(([sx, sy]) =>
        bar(p(cx + sx! * corner, cy + sy! * corner, -0.06), p(cx + sx! * corner, cy + sy! * corner, 0.1), r),
      ),
      look: STEEL,
    },
    {
      id: 'section-hoop',
      label: 'Ø8: хомут, крюки 135° внутрь',
      labelAt: p(cx, cy + side + 0.5, 0),
      geometry: [
        {
          type: 'tube',
          radius: 0.04,
          points: [
            p(cx - tie + 0.5, cy + tie - 0.72, -0.02),
            p(cx - tie, cy + tie - 0.22, -0.02),
            p(cx - tie, cy + tie, -0.02),
            p(cx + tie, cy + tie, -0.02),
            p(cx + tie, cy - tie, -0.02),
            p(cx - tie, cy - tie, -0.02),
            p(cx - tie, cy + tie, -0.02),
            p(cx - tie + 0.22, cy + tie, -0.02),
            p(cx - tie + 0.72, cy + tie - 0.5, -0.02),
          ],
        },
      ],
      look: HOOP,
    },
  ]
}

/** Lines of a delivery ticket, read from top to bottom. */
const TICKET = [
  'Класс прочности: как в проекте?',
  'Класс среды: у моря он строже',
  'Подвижность: проходит в колонну?',
  'Время: когда выехал с завода?',
  'Температура: не выше предела',
]

/** Two-storey one-bay frame after a push to the right. `lean` gives the shift of each floor. */
function swayed(x: number, lean: [number, number], column: number, beam: number): Primitive[] {
  const span = 4
  const storey = 2.6
  const levels = [
    { y: 0, dx: 0 },
    { y: storey, dx: lean[0] },
    { y: 2 * storey, dx: lean[1] },
  ]
  return [0, span]
    .flatMap((side) =>
      [0, 1].map((i) =>
        bar(
          p(x + side + levels[i]!.dx, levels[i]!.y, 0),
          p(x + side + levels[i + 1]!.dx, levels[i + 1]!.y, 0),
          column,
        ),
      ),
    )
    .concat(
      [1, 2].map((i) =>
        box(
          x + levels[i]!.dx,
          levels[i]!.y - beam,
          -0.16,
          x + span + levels[i]!.dx,
          levels[i]!.y + beam,
          0.16,
        ),
      ),
    )
}

export const overlays: StageOverlays = ({ model }) => {
  const { length: L, storeyHeight } = model.params
  const axes = [0, 1, 2, 3].map((i) => 0.15 + (i * (L - 0.3)) / 3)
  const columnX = axes[1]!
  const beamBottom = storeyHeight - 0.5
  const beamTop = storeyHeight
  const rare = squeezed(6, 2.4, 0.8)
  const dense = squeezed(9, 2.4, 0.2)
  const middle = (i: number) => (axes[i]! + axes[i + 1]!) / 2

  const pressure: OverlayItem[] = [0.15, 0.65, 1.15, 1.65, 2.15, 2.6].map((y, i) => {
    const length = 0.12 + ((beamBottom - y) / beamBottom) * 0.95
    return {
      id: `push-${i}`,
      label: i === 0 ? 'Внизу давление больше всего' : i === 5 ? 'Вверху почти нет' : undefined,
      labelAt: p(columnX + 0.45 + length, y + 0.05, 0.1),
      arrow: { from: p(columnX + 0.24, y, 0.1), to: p(columnX + 0.24 + length, y, 0.1), width: 0.06 },
      look: LOAD,
    }
  })

  const checkX = axes[2]!
  const checks: [string, number][] = [
    ['1. Дно чистое, выпуски прямые', 0.05],
    ['2. Нахлёст: длина и частые хомуты', 0.5],
    ['3. Число и диаметр стержней', 1.15],
    ['4. Фиксаторы держат защитный слой', 1.75],
    ['5. Вверху хомуты снова чаще', beamBottom - 0.25],
    ['6. Хомуты узла и крюки внутрь', beamBottom + 0.3],
  ]

  return [
    { id: 'drawing', title: 'Чертёж колонны', items: drawing(beamBottom, beamTop) },
    {
      id: 'lap-zone',
      title: 'Нахлёст',
      items: [
        {
          id: 'length',
          dimension: {
            from: p(columnX - 0.32, 0, 0),
            to: p(columnX - 0.32, HOOPS.lap.length, 0),
            text: 'нахлёст 0,8 м',
          },
        },
        { id: 'starter', label: 'Выпуск из плиты кончается здесь', labelAt: p(columnX + 0.08, 0.8, 0.07) },
        { id: 'bar', label: 'Стержень колонны идёт вверх', labelAt: p(columnX + 0.1, 1.15, 0.05) },
        { id: 'dense', label: 'Хомуты чаще вокруг стыка', labelAt: p(columnX + 0.14, 0.35, 0.04) },
      ],
    },
    {
      id: 'check-points',
      title: 'Шесть пунктов приёмки',
      items: checks.map(([label, y], i): OverlayItem => ({
        id: `check-${i + 1}`,
        label,
        labelAt: p(checkX - 0.2, y, 0),
        geometry: [ball(checkX - 0.2, y, 0, 0.045)],
        look: GOOD,
      })),
    },
    {
      id: 'ticket',
      title: 'Что читают в накладной',
      items: [
        { id: 'sheet', geometry: [box(4.7, 0.2, 0.05, 10.3, 4.3, 0.12)], look: flat('#f4f1e8') },
        { id: 'head', geometry: [box(4.7, 3.95, 0, 10.3, 4.3, 0.05)], look: HOOP },
        ...TICKET.map((label, i): OverlayItem => {
          const y = 3.45 - i * 0.7
          return {
            id: `line-${i}`,
            label,
            labelAt: p(7.6, y, -0.02),
            geometry: [
              box(5, y - 0.12, 0, 5.24, y + 0.12, 0.05),
              box(5.5, y - 0.3, 0.02, 10, y - 0.28, 0.05),
            ],
            look: GOOD,
          }
        }),
      ],
    },
    {
      id: 'cage-parts',
      title: 'Части каркаса',
      items: [
        { id: 'bars', label: 'Продольные стержни: изгиб', labelAt: p(columnX + 0.1, 2.45, 0.05) },
        { id: 'hoops', label: 'Хомуты держат стержни', labelAt: p(columnX - 0.12, 1.55, 0.03) },
        {
          id: 'lap',
          label: 'Нахлёст с выпусками плиты',
          labelAt: p(columnX + 0.35, 0.4, 0),
          geometry: [bar(p(columnX + 0.3, 0.02, 0), p(columnX + 0.3, 0.8, 0), 0.015)],
          look: LOAD,
        },
      ],
    },
    {
      id: 'hoop-compare',
      title: 'Редкие и частые хомуты',
      items: [
        {
          id: 'rare-bars',
          geometry: rare.bars,
          look: FAULT,
          label: 'Редкие: стержни выгнулись',
          labelAt: p(6, 3.15, 0),
        },
        { id: 'rare-hoops', geometry: rare.hoops, look: HOOP },
        {
          id: 'dense-bars',
          geometry: dense.bars,
          look: STEEL,
          label: 'Частые: стержни прямые',
          labelAt: p(9, 3.15, 0),
        },
        { id: 'dense-hoops', geometry: dense.hoops, look: HOOP },
        ...[6, 9].map((x, i): OverlayItem => ({
          id: `load-${i}`,
          arrow: { from: p(x, 3, 0), to: p(x, 2.5, 0), width: 0.12 },
          look: LOAD,
        })),
        {
          id: 'hook',
          label: 'Конец хомута загнут внутрь',
          labelAt: p(7.5, 0.05, -0.3),
          geometry: [
            {
              type: 'tube',
              radius: 0.022,
              points: [
                p(7.42, 0.62, -0.3),
                p(7.2, 0.84, -0.3),
                p(7.8, 0.84, -0.3),
                p(7.8, 0.34, -0.3),
                p(7.2, 0.34, -0.3),
                p(7.2, 0.8, -0.3),
                p(7.46, 0.56, -0.3),
              ],
            },
          ],
          look: HOOP,
        },
      ],
    },
    { id: 'form-pressure', title: 'Давление бетона', items: pressure },
    {
      id: 'pour-column',
      title: 'Заполнение колонны',
      items: [
        {
          id: 'poker',
          label: 'Вибратор',
          labelAt: p(columnX, 3.25, 0.15),
          arrow: {
            from: p(columnX + 0.05, 3.2, 0.17),
            to: p(columnX + 0.05, 1.3, 0.17),
            width: 0.05,
          },
          look: flat('#f59e0b'),
        },
        {
          id: 'joint',
          label: 'Входит в предыдущий слой',
          labelAt: p(columnX, 1.4, 0.5),
        },
        {
          id: 'air',
          label: 'Воздух выходит вверх',
          labelAt: p(columnX, 2.3, -0.35),
          arrow: {
            from: p(columnX + 0.05, 1.7, 0.05),
            to: p(columnX + 0.05, 2.7, 0.05),
            flow: true,
            width: 0.035,
          },
          look: flat('#7dd3fc'),
        },
        { id: 'base', label: 'Опасное место: основание', labelAt: p(columnX, 0.12, 0.45) },
      ],
    },
    {
      id: 'beam-form-parts',
      title: 'Короб и стойки',
      items: [
        { id: 'box', label: 'Короб будущей балки', labelAt: p(middle(2) + 0.6, beamTop - 0.1, 0) },
        { id: 'props', label: 'Стойки несут вес бетона', labelAt: p(middle(2), 1.4, 0.15) },
        {
          id: 'weight',
          label: 'Сталь, бетон, люди',
          labelAt: p(middle(1), 4.35, 0.15),
          arrow: {
            from: p(middle(1), 4.2, 0.15),
            to: p(middle(1), beamTop + 0.05, 0.15),
            flow: true,
            width: 0.14,
          },
          look: LOAD,
        },
        { id: 'column', label: 'Колонна уже твёрдая', labelAt: p(axes[3]!, 2, 0) },
      ],
    },
    {
      id: 'tension-zones',
      title: 'Растянутые зоны',
      items: [
        ...[0, 1, 2].map((i): OverlayItem => ({
          id: `bottom-${i}`,
          label: i === 0 ? 'В пролёте растянут низ' : undefined,
          labelAt: p(middle(0), beamBottom - 0.1, -0.05),
          geometry: [box(middle(i) - 1.35, beamBottom, -0.06, middle(i) + 1.35, beamBottom + 0.14, 0.36)],
          look: TENSION,
        })),
        ...[1, 2].map((i): OverlayItem => ({
          id: `top-${i}`,
          label: i === 2 ? 'Над колонной растянут верх' : undefined,
          labelAt: p(axes[2]!, beamTop + 0.2, -0.05),
          geometry: [box(axes[i]! - 0.95, beamTop - 0.14, -0.06, axes[i]! + 0.95, beamTop, 0.36)],
          look: TENSION,
        })),
        {
          id: 'shape',
          label: 'Форма прогиба, преувеличена',
          labelAt: p(middle(1), 1.75, -0.1),
          geometry: [
            {
              type: 'tube',
              radius: 0.025,
              points: Array.from({ length: 49 }, (_, k) => {
                const part = (k / 48) * 3
                const x = axes[0]! + (part * (L - 0.3)) / 3
                return p(x, 2.2 - 0.32 * Math.sin(Math.PI * (part % 1)) ** 2, -0.1)
              }),
            },
          ],
          look: FAULT,
        },
      ],
    },
    {
      id: 'joint-hoops',
      title: 'Хомуты узла',
      items: [
        {
          id: 'hoops',
          label: 'Хомуты внутри узла',
          labelAt: p(columnX - 0.2, beamBottom + 0.12, -0.1),
          geometry: columnHoops(beamBottom, beamTop)
            .filter((y) => y > beamBottom)
            .map((y) => hoop(columnX, y, 0.15, 0.117, 0.007)),
          look: FAULT,
        },
        { id: 'south', label: 'Балка вдоль фасада', labelAt: p(columnX + 0.95, beamTop - 0.02, 0.15) },
        { id: 'cross', label: 'Балка поперёк дома', labelAt: p(columnX, beamTop - 0.02, 1.15) },
        { id: 'column', label: 'Стержни колонны идут насквозь', labelAt: p(columnX, beamTop + 0.02, 0.15) },
      ],
    },
    {
      id: 'sway-compare',
      title: 'Две рамы после толчка',
      items: [
        {
          id: 'weak',
          geometry: swayed(1.2, [0.95, 1], 0.11, 0.3),
          look: CONCRETE,
          label: 'Слабые колонны: этаж падает',
          labelAt: p(3.6, 6.2, 0),
        },
        {
          id: 'weak-hinges',
          geometry: [0, 4].flatMap((dx) => [
            ball(1.2 + dx, 0.12, 0, 0.24),
            ball(1.2 + dx + 0.86, 2.2, 0, 0.24),
          ]),
          label: 'Сломаны концы колонн',
          labelAt: p(3.5, 1.1, 0),
          look: FAULT,
        },
        {
          id: 'strong',
          geometry: swayed(9.2, [0.4, 0.8], 0.22, 0.15),
          look: CONCRETE,
          label: 'Сильные колонны: дом стоит',
          labelAt: p(11.7, 6.2, 0),
        },
        {
          id: 'strong-hinges',
          geometry: [1, 2].flatMap((i) =>
            [0.42, 3.58].map((dx) => ball(9.2 + dx + 0.4 * i, 2.6 * i, 0, 0.23)),
          ),
          label: 'Повреждены концы балок',
          labelAt: p(11.6, 3.5, 0),
          look: flat('#e0a030'),
        },
        {
          id: 'push',
          label: 'Толчок',
          labelAt: p(-0.2, 3.1, 0),
          arrow: { from: p(-0.9, 2.6, 0), to: p(0.8, 2.6, 0), width: 0.18 },
          look: LOAD,
        },
        { id: 'ground', geometry: [box(-0.5, -0.2, -0.7, 15.5, 0, 0.7)], look: flat('#a47b52') },
      ],
    },
    {
      id: 'honeycomb',
      title: 'Раковина',
      items: [
        {
          id: 'stones',
          label: 'Голый щебень и пустоты',
          labelAt: p(columnX, 0.62, -0.05),
          geometry: Array.from({ length: 34 }, (_, i) =>
            ball(
              columnX - 0.12 + ((i * 7) % 11) * 0.024,
              0.05 + ((i * 5) % 13) * 0.032,
              -0.002,
              0.012 + (i % 3) * 0.004,
            ),
          ),
          look: flat('#4b4238'),
        },
      ],
    },
    {
      id: 'plastered',
      title: 'Замазанная раковина',
      items: [
        {
          id: 'patch',
          label: 'Гладко снаружи, пусто внутри',
          labelAt: p(columnX, 0.7, -0.05),
          geometry: [box(columnX - 0.15, 0.01, -0.012, columnX + 0.15, 0.55, 0)],
          look: flat('#c8c2b6'),
        },
      ],
    },
    {
      id: 'repair-zone',
      title: 'Осмотр раковины',
      items: [
        {
          id: 'mark',
          label: 'Границу дефекта вскрывают и измеряют',
          labelAt: p(columnX, 0.75, -0.05),
          geometry: [
            {
              type: 'tube',
              radius: 0.008,
              points: [
                p(columnX - 0.145, 0.02, -0.01),
                p(columnX - 0.145, 0.55, -0.01),
                p(columnX + 0.145, 0.55, -0.01),
                p(columnX + 0.145, 0.02, -0.01),
              ],
            },
          ],
          look: GOOD,
        },
        {
          id: 'props',
          label: 'Нагрузку не добавляют',
          labelAt: p(columnX + 0.45, 0.35, -0.1),
        },
      ],
    },
  ]
}
