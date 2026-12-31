import type { MaterialLook } from '@/domain/catalog'
import type { OverlayItem, StageOverlays } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'

const flat = (color: string, opacity = 1): MaterialLook => ({ color, pattern: 'plain', opacity })
const LOAD = flat('#c2410c')
const FAULT = flat('#b91c1c')
const SERVICE = flat('#1f6fb2')
const GOOD = flat('#2e9b57')
const CONCRETE = flat('#a4a9ae')
const STEEL = flat('#4b5563')
const WOOD = flat('#c08a4e')

const p = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Primitive => ({
  type: 'box',
  center: p((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: p(x1 - x0, y1 - y0, z1 - z0),
})
const bar = (from: Vec3, to: Vec3, radius: number): Primitive => ({ type: 'cylinder', from, to, radius })

/** Stairs of the scheme: 19 equal risers, 270 mm going, limits from Approved Document K. */
const RISERS = 19
const GOING = 0.27
const STAIR_X = 5
const WIDTH = 1

/** Sloping plate under or beside the steps. */
function slope(height: number, z0: number, z1: number, above: number, below: number): Primitive {
  const run = (RISERS - 1) * GOING
  const rise = height / RISERS
  return {
    type: 'gridSolid',
    x0: STAIR_X,
    x1: STAIR_X + run,
    z0,
    z1,
    nx: 1,
    nz: 1,
    top: [above, height - rise + above, above, height - rise + above],
    bottom: [-below, height - rise - below, -below, height - rise - below],
  }
}
function treads(height: number, z: number, thickness: number, inset = 0): Primitive[] {
  const rise = height / RISERS
  return Array.from({ length: RISERS - 1 }, (_, i) =>
    box(
      STAIR_X + i * GOING - 0.02,
      (i + 1) * rise - thickness,
      z + inset,
      STAIR_X + (i + 1) * GOING,
      (i + 1) * rise,
      z + WIDTH - inset,
    ),
  )
}
function handrail(height: number, z: number): Primitive[] {
  const rise = height / RISERS
  const at = (i: number, up: number) => p(STAIR_X + (i + 0.5) * GOING, (i + 1) * rise + up, z)
  return [
    bar(at(0, 0.95), at(RISERS - 2, 0.95), 0.025),
    ...Array.from({ length: RISERS - 1 }, (_, i) => bar(at(i, 0), at(i, 0.95), 0.01)),
  ]
}

export const overlays: StageOverlays = ({ model }) => {
  const { length: L, width: W, storeyHeight: H } = model.params
  const axesX = [0, 1, 2, 3].map((i) => 0.15 + (i * (L - 0.3)) / 3)
  const axesZ = [0.15, W / 2, W - 0.15]
  const top = H
  const bottom = H - 0.2
  const beam = H - 0.5
  const rise = H / RISERS

  const twoWay = [0, 1, 2].flatMap((i) =>
    [0, 1].flatMap((j): OverlayItem[] => {
      const x = (axesX[i]! + axesX[i + 1]!) / 2
      const z = (axesZ[j]! + axesZ[j + 1]!) / 2
      const y = top + 0.12
      return (
        [
          [1.9, 0],
          [-1.9, 0],
          [0, 1.8],
          [0, -1.8],
        ] as const
      ).map(([dx, dz], k) => ({
        id: `field-${i}-${j}-${k}`,
        arrow: {
          from: p(x + dx * 0.12, y, z + dz * 0.12),
          to: p(x + dx, y, z + dz),
          flow: true,
          width: 0.09,
        },
        look: LOAD,
      }))
    }),
  )

  const sagLine = (depth: number, z: number, y: number): Primitive => ({
    type: 'tube',
    radius: 0.03,
    points: Array.from({ length: 49 }, (_, k) => {
      const part = (k / 48) * 3
      return p(axesX[0]! + (part * (L - 0.3)) / 3, y - depth * Math.sin(Math.PI * (part % 1)) ** 2, z)
    }),
  })

  const chart = { x: 2.5, y: top + 0.5, z: -0.4, w: 10, h: 2.3 }
  const strength = (t: number) => 1 - Math.exp(-3.4 * t)
  const stair = [0, 2, 4]

  return [
    {
      id: 'two-way',
      title: 'Вес идёт к балкам',
      items: [
        ...twoWay,
        {
          id: 'middle',
          label: 'Середина поля: наибольший прогиб',
          labelAt: p((axesX[1]! + axesX[2]!) / 2, top + 0.3, (axesZ[0]! + axesZ[1]!) / 2),
        },
        { id: 'beam', label: 'Балка собирает вес', labelAt: p(axesX[2]!, top + 0.1, axesZ[1]! + 1.6) },
        { id: 'column', label: 'Колонна ведёт его вниз', labelAt: p(axesX[3]!, 1.6, 0) },
      ],
    },
    {
      id: 'prop-parts',
      title: 'Что держит настил',
      items: [
        { id: 'deck', label: 'Настил: будущий потолок', labelAt: p(5.6, bottom - 0.05, 1.2) },
        { id: 'props', label: 'Стойки: вертикально и на твёрдом', labelAt: p(8.2, 0.9, 0.9) },
        { id: 'column', label: 'Колонна пока не несёт плиту', labelAt: p(axesX[2]!, 1.9, 0) },
      ],
    },
    {
      id: 'penetrations',
      title: 'Проходы через плиту',
      items: [
        {
          id: 'soil-stack',
          label: 'Канализационный стояк',
          labelAt: p(6.4, top + 0.55, 8),
          geometry: [bar(p(6.4, bottom, 8), p(6.4, top + 0.3, 8), 0.09)],
          look: SERVICE,
        },
        {
          id: 'vent',
          label: 'Короб вентиляции',
          labelAt: p(7.7, top + 0.55, 6.8),
          geometry: [box(7.5, bottom, 6.65, 7.9, top + 0.3, 6.95)],
          look: SERVICE,
        },
        {
          id: 'cables',
          label: 'Кабели: по одному, не пучком',
          labelAt: p(4.6, top + 0.45, 5.9),
          geometry: [0, 0.4, 0.8].map((d) => bar(p(4.4 + d, bottom, 5.9), p(4.4 + d, top + 0.2, 5.9), 0.03)),
          look: SERVICE,
        },
        {
          id: 'boards',
          label: 'Мостки: по сетке не ходят',
          labelAt: p(8.6, top + 0.25, 5.4),
          geometry: [box(7, top + 0.02, 5.2, 10.4, top + 0.06, 5.65)],
          look: WOOD,
        },
      ],
    },
    {
      id: 'pour-order',
      title: 'Балка и плита вместе',
      items: [
        { id: 'first', label: '1. Сначала балка', labelAt: p(7.52, beam + 0.15, W / 2) },
        {
          id: 'second',
          label: '2. Потом плита, полосами',
          labelAt: p(7.52, top + 0.4, 2.6),
          arrow: { from: p(7.52, top + 0.2, 4.2), to: p(7.52, top + 0.2, 1.2), flow: true, width: 0.08 },
          look: LOAD,
        },
        { id: 'props', label: 'Стойки ещё несут всё', labelAt: p(7.45, 1.5, 2.4) },
      ],
    },
    {
      id: 'strength-curve',
      title: 'Рост прочности',
      items: [
        {
          id: 'axes',
          geometry: [
            bar(p(chart.x, chart.y, chart.z), p(chart.x + chart.w, chart.y, chart.z), 0.025),
            bar(p(chart.x, chart.y, chart.z), p(chart.x, chart.y + chart.h + 0.3, chart.z), 0.025),
          ],
          look: STEEL,
          label: 'Прочность',
          labelAt: p(chart.x, chart.y + chart.h + 0.45, chart.z),
        },
        { id: 'time', label: 'Время', labelAt: p(chart.x + chart.w + 0.4, chart.y, chart.z) },
        {
          id: 'wet',
          label: 'Влажный уход',
          labelAt: p(chart.x + chart.w * 0.82, chart.y + chart.h * strength(0.82) + 0.28, chart.z),
          geometry: [
            {
              type: 'tube',
              radius: 0.05,
              points: Array.from({ length: 25 }, (_, i) =>
                p(chart.x + (chart.w * i) / 24, chart.y + chart.h * strength(i / 24), chart.z),
              ),
            },
          ],
          look: GOOD,
        },
        {
          id: 'dry',
          label: 'Пересох в первые дни',
          labelAt: p(chart.x + chart.w * 0.7, chart.y + chart.h * 0.4, chart.z),
          geometry: [
            {
              type: 'tube',
              radius: 0.05,
              points: Array.from({ length: 25 }, (_, i) =>
                p(
                  chart.x + (chart.w * i) / 24,
                  chart.y + chart.h * Math.min(strength(i / 24), 0.36 + 0.16 * strength(i / 24)),
                  chart.z,
                ),
              ),
            },
          ],
          look: FAULT,
        },
      ],
    },
    {
      id: 'self-weight',
      title: 'Плита без стоек',
      items: [
        ...axesX.map((x, i): OverlayItem => ({
          id: `down-${i}`,
          label: i === 3 ? 'Вес пришёл в колонны' : undefined,
          labelAt: p(x + 0.1, 1.2, -0.25),
          arrow: { from: p(x, beam - 0.15, -0.25), to: p(x, 0.3, -0.25), flow: true, width: 0.12 },
          look: LOAD,
        })),
        {
          id: 'sag',
          label: 'Небольшой прогиб, преувеличен',
          labelAt: p((axesX[1]! + axesX[2]!) / 2, beam - 0.75, -0.2),
          geometry: [sagLine(0.35, -0.2, beam - 0.12)],
          look: FAULT,
        },
        { id: 'free', label: 'Здесь стояли стойки', labelAt: p((axesX[0]! + axesX[1]!) / 2, 0.9, 2.4) },
      ],
    },
    {
      id: 'stairs',
      title: 'Три лестницы',
      items: [
        {
          id: 'concrete',
          label: 'Монолитная',
          labelAt: p(STAIR_X + 3.6, 2.35, stair[0]!),
          geometry: [...treads(H, stair[0]!, rise + 0.02), slope(H, stair[0]!, stair[0]! + WIDTH, 0.02, 0.2)],
          look: CONCRETE,
        },
        {
          id: 'steel',
          label: 'Стальная',
          labelAt: p(STAIR_X + 2.6, 1.7, stair[1]!),
          geometry: [
            ...treads(H, stair[1]!, 0.04, 0.04),
            slope(H, stair[1]!, stair[1]! + 0.04, 0.1, 0.1),
            slope(H, stair[1]! + WIDTH - 0.04, stair[1]! + WIDTH, 0.1, 0.1),
          ],
          look: STEEL,
        },
        {
          id: 'timber',
          label: 'Деревянная',
          labelAt: p(STAIR_X + 1.6, 1.1, stair[2]! + 0.5),
          geometry: [
            ...treads(H, stair[2]!, 0.045, 0.05),
            slope(H, stair[2]!, stair[2]! + 0.05, 0.2, 0.08),
            slope(H, stair[2]! + WIDTH - 0.05, stair[2]! + WIDTH, 0.2, 0.08),
          ],
          look: WOOD,
        },
        { id: 'rails', geometry: stair.flatMap((z) => handrail(H, z + 0.04)), look: flat('#1f2937') },
        {
          id: 'landing',
          label: 'Верхний пол',
          labelAt: p(STAIR_X + 18 * GOING + 0.7, H + 0.15, stair[1]!),
          geometry: [
            box(STAIR_X + 18 * GOING, H - 0.2, -0.2, STAIR_X + 18 * GOING + 1.3, H, stair[2]! + WIDTH + 0.2),
          ],
          look: flat('#c9ccd0'),
        },
        {
          id: 'floor',
          geometry: [box(STAIR_X - 1.6, -0.1, -0.2, STAIR_X + 6.2, -0.005, stair[2]! + WIDTH + 0.2)],
          look: flat('#e5e7eb'),
        },
        {
          id: 'going',
          label: 'Проступь: место для ноги',
          labelAt: p(STAIR_X + 0.05, rise, 0.5),
          geometry: [box(STAIR_X, rise + 0.002, -0.01, STAIR_X + GOING, rise + 0.012, WIDTH)],
          look: GOOD,
        },
        {
          id: 'rise',
          label: 'Подъём одинаковый везде',
          labelAt: p(STAIR_X + 2 * GOING, 2.5 * rise, 0),
          geometry: [
            box(STAIR_X + 2 * GOING - 0.035, 2 * rise, 0, STAIR_X + 2 * GOING - 0.022, 3 * rise, WIDTH),
          ],
          look: LOAD,
        },
      ],
    },
    {
      id: 'check-points',
      title: 'Точки контроля',
      items: [
        {
          id: 'hammer',
          label: 'Молоток: сравнить участки',
          labelAt: p(axesX[1]! + 0.1, 1.75, -0.05),
          geometry: [0, 1, 2].flatMap((i) =>
            [0, 1, 2].map((j) =>
              box(
                axesX[1]! - 0.1 + i * 0.08,
                1.3 + j * 0.08,
                -0.012,
                axesX[1]! - 0.06 + i * 0.08,
                1.34 + j * 0.08,
                0,
              ),
            ),
          ),
          look: SERVICE,
        },
        {
          id: 'cover',
          label: 'Прибор ищет сталь и защитный слой',
          labelAt: p(2.6, beam + 0.55, -0.05),
          geometry: [box(2.35, beam + 0.08, -0.08, 2.85, beam + 0.26, 0)],
          look: flat('#e0a030'),
        },
        {
          id: 'sag',
          label: 'Лазер показывает прогиб',
          labelAt: p(3.3, 2.2, 2.4),
          geometry: [bar(p(0.4, beam - 0.6, 2.4), p(axesX[1]! - 0.3, beam - 0.6, 2.4), 0.012)],
          look: FAULT,
        },
        {
          id: 'crack',
          label: 'Косая трещина: звать инженера',
          labelAt: p(axesX[1]! + 1.5, beam - 0.25, -0.05),
          geometry: [
            {
              type: 'tube',
              radius: 0.014,
              points: [
                p(axesX[1]! + 0.22, beam + 0.01, -0.01),
                p(axesX[1]! + 0.36, beam + 0.14, -0.01),
                p(axesX[1]! + 0.42, beam + 0.24, -0.01),
                p(axesX[1]! + 0.6, beam + 0.42, -0.01),
              ],
            },
          ],
          look: FAULT,
        },
      ],
    },
    {
      id: 'early-strike',
      title: 'Стойки сняли рано',
      items: [
        {
          id: 'sag',
          label: 'Прогиб остаётся навсегда',
          labelAt: p((axesX[1]! + axesX[2]!) / 2, beam - 1.05, -0.2),
          geometry: [sagLine(0.75, -0.2, beam - 0.08)],
          look: FAULT,
        },
        {
          id: 'cracks',
          label: 'Трещины в молодом бетоне',
          labelAt: p((axesX[0]! + axesX[1]!) / 2, top + 0.35, -0.05),
          geometry: [0, 1, 2].flatMap((i) =>
            [-0.5, 0, 0.5].map((dx) => {
              const x = (axesX[i]! + axesX[i + 1]!) / 2 + dx
              return bar(p(x, beam, -0.01), p(x + dx * 0.15, beam + 0.3, -0.01), 0.013)
            }),
          ),
          look: FAULT,
        },
      ],
    },
  ]
}
