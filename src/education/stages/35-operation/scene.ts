import type { BuildingModel } from '@/domain/building'
import type { MaterialLook } from '@/domain/catalog'
import type { OverlayItem, StageOverlays } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'

const plain = (color: string, opacity?: number): MaterialLook => ({
  color,
  pattern: 'plain',
  ...(opacity === undefined ? {} : { opacity }),
})
const WATER = plain('#2f7fb8')
const CRACK = plain('#7f1d1d')
const RUST = plain('#a4491f')
const MONTHLY = plain('#3f8f4f')
const SEASON = plain('#d97706')
const YEARLY = plain('#2f5fb8')
const STAIN = plain('#4b5a45', 0.55)

function pointsOf(p: Primitive): Vec3[] {
  if (p.type === 'box')
    return [-1, 1].map((k) => ({
      x: p.center.x + (k * p.size.x) / 2,
      y: p.center.y + (k * p.size.y) / 2,
      z: p.center.z + (k * p.size.z) / 2,
    }))
  if (p.type === 'cylinder') return [p.from, p.to]
  if (p.type === 'tube') return p.points
  return []
}

/** Middle and top of an element of the current house; `fallback` when this house has no such element. */
function place(model: BuildingModel, id: string, fallback: Vec3): Vec3 & { top: number } {
  const points = model.elements.find((element) => element.id === id)?.geometry.flatMap(pointsOf) ?? []
  if (points.length === 0) return { ...fallback, top: fallback.y }
  const mid = (axis: 'x' | 'y' | 'z') => {
    const values = points.map((p) => p[axis])
    return (Math.min(...values) + Math.max(...values)) / 2
  }
  return { x: mid('x'), y: mid('y'), z: mid('z'), top: Math.max(...points.map((p) => p.y)) }
}

const tube = (points: [number, number, number][], radius = 0.02): Primitive => ({
  type: 'tube',
  radius,
  points: points.map(([x, y, z]) => ({ x, y, z })),
})
const slab = (center: Vec3, x: number, y: number, z: number): Primitive => ({
  type: 'box',
  center,
  size: { x, y, z },
})

export const overlays: StageOverlays = ({ model, environment }) => {
  const { length: L, width: W, storeyHeight, roofInsulationThickness } = model.params
  const insulated = model.params.facade === 'etics' && model.params.wallInsulationThickness > 0
  const skin = (insulated ? model.params.wallInsulationThickness : 0.015) + 0.022
  /** Waterproofing near the drains; the gravel lies 5 cm above it. */
  const cover = storeyHeight + roofInsulationThickness + 0.07
  const roofTop = cover + 0.14

  const slider = place(model, 'window.bedroom-1-terrace', { x: L - 2.6, y: 1.2, z: 0.1 })
  const dining = place(model, 'window.dining-terrace', { x: L / 2, y: 1.2, z: 0.1 })
  const tank = place(model, 'solar.tank', { x: 2, y: roofTop + 1.4, z: W - 2 })
  const outdoor = place(model, 'ac.outdoor', { x: 10.8, y: roofTop + 0.4, z: W - 1.3 })
  const fan = place(model, 'fan.bathroom-1', { x: 7.6, y: 2.7, z: W - 1.4 })
  const meter = place(model, 'water.meter', { x: 0.9, y: 0.6, z: W - 0.6 })
  const chamber = place(model, 'sewer.chamber', { x: 6, y: -0.3, z: W + 1.7 })
  const drains = [0.55, L - 0.55].map((x) => ({ x, y: roofTop, z: W / 2 }))
  const sliderRight = slider.x + 1.1
  const diningRight = dining.x + 1.2 * model.params.windowScale

  const mark = (id: string, at: Vec3, label: string, look: MaterialLook): OverlayItem => ({
    id,
    label,
    labelAt: { ...at, y: at.y + 0.3 },
    geometry: [{ type: 'sphere', center: at, radius: 0.24 }],
    look,
  })

  // Four sample walls for reading cracks.
  const panel = 2.3
  const wallZ = -8
  const face = wallZ - 0.09
  const panelX = (i: number) => L / 2 + (i - 1.5) * 3.5
  const samples: { id: string; label: string; cracks: Primitive[]; window?: boolean }[] = [
    {
      id: 'hairline',
      label: 'Сетка в отделке: усадка',
      cracks: [
        tube(
          [
            [-0.8, 1.6, 0],
            [-0.3, 1.4, 0],
            [-0.1, 0.9, 0],
          ],
          0.008,
        ),
        tube(
          [
            [-0.3, 1.4, 0],
            [0.3, 1.7, 0],
            [0.8, 1.5, 0],
          ],
          0.008,
        ),
        tube(
          [
            [0.3, 1.7, 0],
            [0.4, 1.1, 0],
            [0.1, 0.6, 0],
          ],
          0.008,
        ),
      ],
    },
    {
      id: 'opening',
      label: 'От угла окна: проём',
      window: true,
      cracks: [
        tube([
          [0.45, 1.55, 0],
          [0.65, 1.8, 0],
          [0.75, 1.95, 0],
          [1, 2.2, 0],
        ]),
      ],
    },
    {
      id: 'stairs',
      label: 'Лесенкой: просел угол',
      cracks: [
        tube(
          [
            [-1, 2.1, 0],
            [-1, 1.8, 0],
            [-0.6, 1.8, 0],
            [-0.6, 1.45, 0],
            [-0.15, 1.45, 0],
            [-0.15, 1.1, 0],
            [0.3, 1.1, 0],
            [0.3, 0.7, 0],
            [0.75, 0.7, 0],
            [0.75, 0.3, 0],
          ],
          0.035,
        ),
      ],
    },
    {
      id: 'cross',
      label: 'Крестом: после толчка',
      cracks: [
        tube(
          [
            [-0.95, 0.25, 0],
            [0, 1.15, 0],
            [0.95, 2.05, 0],
          ],
          0.035,
        ),
        tube(
          [
            [-0.95, 2.05, 0],
            [0, 1.15, 0],
            [0.95, 0.25, 0],
          ],
          0.035,
        ),
      ],
    },
  ]
  const shift = (p: Primitive, x: number): Primitive =>
    p.type === 'tube' ? { ...p, points: p.points.map((q) => ({ x: q.x + x, y: q.y, z: face })) } : p

  const corner = { x: L - 0.15, z: 0.15 }
  const cornerFace = { x: L + 0.004, z: -0.004 }

  return [
    {
      id: 'calendar',
      title: 'Календарь: зелёный — раз в месяц, оранжевый — весна и осень, синий — раз в год',
      items: [
        mark('smoke', { x: slider.x, y: 2.15, z: -skin - 0.25 }, 'Каждый месяц: датчики дыма', MONTHLY),
        mark('drain', drains[1]!, 'Весна и осень: воронки', SEASON),
        mark('outdoor', { ...outdoor, y: outdoor.top + 0.3 }, 'Весна: кондиционеры', SEASON),
        mark('tank', { ...tank, y: tank.top + 0.3 }, 'Раз в год: бак и коллектор', YEARLY),
        mark('sealant', { x: diningRight, y: 1.4, z: -skin - 0.15 }, 'Раз в год: швы окон', YEARLY),
        mark('ground', { x: L + 0.9, y: 0.05, z: 3 }, 'Осень: уклон от стены', SEASON),
      ],
    },
    {
      id: 'rain-path',
      title: 'Путь дождя',
      items: [
        ...[0.25, 0.75].flatMap((share, row) =>
          [0, 1].map((side) => ({
            id: `roof-${row}-${side}`,
            label: row === 0 && side === 1 ? 'Уклон ведёт к воронке' : undefined,
            arrow: {
              from: { x: L / 2 + (side ? 1.6 : -1.6), y: roofTop + 0.12, z: W * share },
              to: {
                x: drains[side]!.x + (side ? -0.35 : 0.35),
                y: roofTop + 0.1,
                z: W / 2 + (row ? 0.3 : -0.3),
              },
              flow: true,
              width: 0.1,
            },
            look: WATER,
          })),
        ),
        {
          id: 'pipe',
          label: 'Труба уводит воду от стены',
          labelAt: { x: L + 1.3, y: 1, z: W / 2 },
          arrow: {
            from: { x: L + 0.45, y: storeyHeight - 0.2, z: W / 2 },
            to: { x: L + 0.45, y: 0, z: W / 2 },
            flow: true,
            width: 0.1,
          },
          look: WATER,
        },
        {
          id: 'leaves',
          label: 'Листья: крыша станет бассейном',
          labelAt: { x: drains[1]!.x, y: roofTop + 0.4, z: W / 2 },
          geometry: [
            {
              type: 'cylinder',
              from: { ...drains[1]! },
              to: { ...drains[1]!, y: roofTop + 0.16 },
              radius: 0.32,
              radiusTo: 0.1,
            },
          ],
          look: plain('#7a5a2a'),
        },
        {
          id: 'away',
          label: 'Земля наклонена от дома',
          labelAt: { x: L + 1.6, y: 0.1, z: 1.8 },
          arrow: {
            from: { x: L + 0.3, y: 0.08, z: 1.8 },
            to: { x: L + 2.6, y: -0.1, z: 1.8 },
            flow: true,
            width: 0.09,
          },
          look: WATER,
        },
      ],
    },
    {
      id: 'systems-care',
      title: 'Что просит ухода внутри систем',
      items: [
        mark('tank', { ...tank, y: tank.top + 0.3 }, 'Бак: 60 °C и защита от ожога', YEARLY),
        mark('outdoor', { ...outdoor, y: outdoor.top + 0.3 }, 'Блоки: пыль, листья, крепёж', SEASON),
        mark('valve', meter, 'Главный кран: закрыть и открыть', SEASON),
        mark('fan', fan, 'Вытяжка: без питания снять пыль', SEASON),
        mark('chamber', { ...chamber, y: chamber.top + 0.2 }, 'Колодец: нет ли засора', YEARLY),
      ],
    },
    {
      id: 'crack-samples',
      title: 'Четыре рисунка трещин (схема)',
      items: [
        {
          id: 'plinth',
          geometry: [slab({ x: L / 2, y: -0.1, z: wallZ }, 13.6, 0.2, 1.6)],
          look: plain('#cdd3d8'),
        },
        ...samples.flatMap(({ id, label, cracks, window }, i): OverlayItem[] => {
          const x = panelX(i)
          return [
            {
              id: `${id}-wall`,
              geometry: window
                ? [
                    slab({ x: x - 0.8, y: panel / 2, z: wallZ }, 0.7, panel, 0.15),
                    slab({ x: x + 0.8, y: panel / 2, z: wallZ }, 0.7, panel, 0.15),
                    slab({ x, y: 0.3, z: wallZ }, 0.9, 0.6, 0.15),
                    slab({ x, y: panel - 0.375, z: wallZ }, 0.9, 0.75, 0.15),
                  ]
                : [slab({ x, y: panel / 2, z: wallZ }, panel, panel, 0.15)],
              look: plain('#ece4d6'),
            },
            {
              id: `${id}-crack`,
              label,
              labelAt: { x, y: panel + 0.1, z: face },
              geometry: cracks.map((crack) => shift(crack, x)),
              look: CRACK,
            },
          ]
        }),
      ],
    },
    {
      id: 'age-1',
      title: 'Около 1 года: дом сохнет и притирается',
      items: [
        {
          id: 'plaster-crack',
          label: 'Тонкая трещина в штукатурке',
          labelAt: { x: diningRight + 0.6, y: 2.6, z: 0.32 },
          geometry: [
            tube(
              [
                [diningRight, 2.4, 0.3],
                [diningRight + 0.2, 2.5, 0.3],
                [diningRight + 0.35, 2.63, 0.3],
                [diningRight + 0.7, 2.7, 0.3],
              ],
              0.014,
            ),
            tube(
              [
                [diningRight + 0.55, 1.7, 0.3],
                [diningRight + 0.7, 1.35, 0.3],
                [diningRight + 0.62, 0.9, 0.3],
              ],
              0.01,
            ),
          ],
          look: CRACK,
        },
        ...[4.9, 6.6, 8.4].map((x, i) => ({
          id: `drying-${i}`,
          label: i === 1 ? 'Из стяжки и стен уходит вода' : undefined,
          arrow: { from: { x, y: 0.25, z: 1.5 }, to: { x, y: 1.35, z: 1.5 }, flow: true, width: 0.06 },
          look: WATER,
        })),
        {
          id: 'ceiling-joint',
          label: 'Щель у потолка: стык материалов',
          labelAt: { x: 5.3, y: 2.72, z: 0.3 },
          geometry: [
            tube(
              [
                [4.7, 2.74, 0.3],
                [6.1, 2.74, 0.3],
              ],
              0.014,
            ),
          ],
          look: CRACK,
        },
      ],
    },
    {
      id: 'age-5',
      title: 'Около 5 лет: стареет то, что на солнце и воде',
      items: [
        {
          id: 'joint',
          label: 'Герметик отстал от рамы',
          labelAt: { x: sliderRight, y: 1.5, z: -skin },
          geometry: [
            tube(
              [
                [sliderRight + 0.02, 0.3, -skin],
                [sliderRight + 0.035, 1.2, -skin],
                [sliderRight + 0.02, 2.3, -skin],
              ],
              0.022,
            ),
          ],
          look: CRACK,
        },
        {
          id: 'splash',
          label: 'Брызги и водоросли внизу',
          labelAt: { x: slider.x - 2, y: 0.4, z: -skin },
          geometry: [slab({ x: slider.x - 2, y: 0.28, z: -skin }, 1.5, 0.34, 0.012)],
          look: STAIN,
        },
        {
          id: 'faded',
          label: 'Южная стена выцвела',
          labelAt: { x: slider.x - 2, y: 1.9, z: -skin },
          geometry: [slab({ x: slider.x - 2, y: 1.6, z: -skin }, 1.5, 1.9, 0.01)],
          look: plain('#fffbe8', 0.6),
        },
        {
          id: 'terrace-joint',
          label: 'Шов террасы раскрылся',
          labelAt: { x: slider.x, y: 0.12, z: -1.7 },
          geometry: [
            tube(
              [
                [slider.x - 1.6, 0.11, -1.7],
                [slider.x + 1.7, 0.11, -1.7],
              ],
              0.018,
            ),
          ],
          look: CRACK,
        },
      ],
    },
    {
      id: 'age-10',
      title: 'Около 10 лет: первые крупные замены (гравий убран для осмотра)',
      items: [
        {
          id: 'blister',
          label: 'Вздутие ковра',
          labelAt: { x: L * 0.62, y: cover + 0.35, z: W * 0.62 },
          geometry: [
            {
              type: 'cylinder',
              from: { x: L * 0.62, y: cover, z: W * 0.62 },
              to: { x: L * 0.62, y: cover + 0.2, z: W * 0.62 },
              radius: 0.55,
              radiusTo: 0.15,
            },
          ],
          look: plain('#2b3440'),
        },
        {
          id: 'patch',
          label: 'Заплата у парапета',
          labelAt: { x: L - 1, y: cover + 0.2, z: W * 0.68 },
          geometry: [slab({ x: L - 1, y: cover + 0.09, z: W * 0.68 }, 0.9, 0.03, 1.7)],
          look: plain('#7f8b97'),
        },
        {
          id: 'pond',
          label: 'Лужа не высыхает',
          labelAt: { x: L * 0.86, y: cover + 0.1, z: W * 0.3 },
          geometry: [
            {
              type: 'cylinder',
              from: { x: L * 0.86, y: cover + 0.03, z: W * 0.3 },
              to: { x: L * 0.86, y: cover + 0.1, z: W * 0.3 },
              radius: 1,
            },
          ],
          look: plain('#2f7fb8', 0.7),
        },
        mark('ac', { ...outdoor, y: outdoor.top + 0.35 }, 'Кондиционеры: пора менять', RUST),
        mark('heater', { ...tank, y: tank.top + 0.35 }, 'Бак: осадок и коррозия', RUST),
      ],
    },
    {
      id: 'age-25',
      title: 'Около 25 лет: коррозия под защитным слоем',
      items: [
        {
          id: 'rust',
          label: 'Ржавый стержень',
          labelAt: { x: L - 0.04, y: 0.85, z: 0.04 },
          geometry: [
            tube(
              [
                [L - 0.045, 0.55, 0.045],
                [L - 0.045, 1.75, 0.045],
              ],
              0.017,
            ),
          ],
          look: RUST,
        },
        {
          id: 'crack',
          label: 'Трещина вдоль стержня',
          labelAt: { x: cornerFace.x, y: 1.7, z: 0.05 },
          geometry: [
            tube(
              [
                [cornerFace.x, 0.5, 0.05],
                [cornerFace.x, 0.9, 0.062],
                [cornerFace.x, 1.35, 0.045],
                [cornerFace.x, 1.8, 0.055],
              ],
              0.007,
            ),
          ],
          look: CRACK,
        },
        {
          id: 'stain',
          geometry: [slab({ x: cornerFace.x - 0.001, y: 0.75, z: 0.09 }, 0.004, 0.7, 0.13)],
          look: plain('#a4491f', 0.55),
        },
        {
          id: 'co2',
          label: 'Углекислый газ из воздуха',
          labelAt: { x: L + 0.5, y: 1.45, z: corner.z },
          arrow: {
            from: { x: L + 0.55, y: 1.35, z: 0.12 },
            to: { x: L + 0.05, y: 1.35, z: 0.12 },
            flow: true,
            width: 0.03,
          },
          look: plain('#64748b'),
        },
        {
          id: 'salt',
          label:
            environment.climate.salinity === 'none' ? 'Вода и кислород' : 'Вода, кислород и морская соль',
          labelAt: { x: L + 0.5, y: 0.7, z: corner.z },
          arrow: {
            from: { x: L + 0.55, y: 0.8, z: 0.12 },
            to: { x: L + 0.05, y: 0.8, z: 0.12 },
            flow: true,
            width: 0.03,
          },
          look: WATER,
        },
      ],
    },
  ]
}
