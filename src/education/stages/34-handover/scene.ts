import { buildEstimate } from '@/construction'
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
const WASTE = plain('#8a5a2b')
const AIR = plain('#0f8b8d')
const POWER = plain('#c2410c')
const FAULT = plain('#b91c1c')
const ZONE = plain('#b91c1c', 0.45)
const PASSED = plain('#3f8f4f', 0.5)
const REMARK = plain('#e0a030', 0.55)

interface Box {
  min: Vec3
  max: Vec3
}

function pointsOf(p: Primitive): Vec3[] {
  switch (p.type) {
    case 'box':
      return [-1, 1].map((k) => ({
        x: p.center.x + (k * p.size.x) / 2,
        y: p.center.y + (k * p.size.y) / 2,
        z: p.center.z + (k * p.size.z) / 2,
      }))
    case 'cylinder':
      return [p.from, p.to]
    case 'tube':
      return p.points
    case 'prism':
      return p.polygon.flatMap(({ x, z }) => [
        { x, y: p.y0, z },
        { x, y: p.y1, z },
      ])
    default:
      return []
  }
}

/** Where an element really is in the current house; `fallback` when this house has no such element. */
function boxOf(model: BuildingModel, id: string, fallback: Vec3): Box {
  const points = model.elements.find((element) => element.id === id)?.geometry.flatMap(pointsOf) ?? []
  if (points.length === 0) return { min: fallback, max: fallback }
  const pick = (axis: 'x' | 'y' | 'z', f: (...values: number[]) => number) => f(...points.map((p) => p[axis]))
  return {
    min: { x: pick('x', Math.min), y: pick('y', Math.min), z: pick('z', Math.min) },
    max: { x: pick('x', Math.max), y: pick('y', Math.max), z: pick('z', Math.max) },
  }
}

const middle = ({ min, max }: Box): Vec3 => ({
  x: (min.x + max.x) / 2,
  y: (min.y + max.y) / 2,
  z: (min.z + max.z) / 2,
})

/** Groups of the final bill: numbers of the stages that own the costs. */
const COST_GROUPS: { label: string; from: number; to: number; color: string }[] = [
  { label: 'Площадка и земля', from: 1, to: 15, color: '#8b6b4a' },
  { label: 'Фундамент', from: 16, to: 18, color: '#8f9499' },
  { label: 'Каркас', from: 19, to: 20, color: '#6f7a86' },
  { label: 'Стены', from: 21, to: 22, color: '#c4693d' },
  { label: 'Кровля и окна', from: 23, to: 24, color: '#4f7f9f' },
  { label: 'Инженерные системы', from: 25, to: 28, color: '#17a589' },
  { label: 'Отделка и кухня', from: 29, to: 31, color: '#c9a65a' },
  { label: 'Фасад и участок', from: 32, to: 34, color: '#5f9e4a' },
]

const shares = new WeakMap<BuildingModel, number[]>()

/** Share of every group in the cost of the current house, without delivery. */
export function costShares(model: BuildingModel): number[] {
  let result = shares.get(model)
  if (!result) {
    const sums = COST_GROUPS.map(() => 0)
    for (const line of buildEstimate(model, { type: 'house' }).lines) {
      for (const source of line.sources) {
        const stage = Number.parseInt(source.stageId, 10)
        const group = COST_GROUPS.findIndex(({ from, to }) => stage >= from && stage <= to)
        if (group >= 0 && line.netQuantity > 0)
          sums[group]! += (line.cost * source.line.quantity) / line.netQuantity
      }
    }
    const total = sums.reduce((a, b) => a + b, 0) || 1
    result = sums.map((sum) => sum / total)
    shares.set(model, result)
  }
  return result
}

/** Whole percents that add up to 100: the largest remainders are rounded up. */
export function wholePercents(parts: number[]): number[] {
  const result = parts.map((part) => Math.floor(part * 100))
  const missing = 100 - result.reduce((a, b) => a + b, 0)
  const byRemainder = parts.map((part, i) => ({ i, rest: part * 100 - result[i]! }))
  byRemainder.sort((a, b) => b.rest - a.rest)
  for (const { i } of byRemainder.slice(0, missing)) result[i]! += 1
  return result
}

export const overlays: StageOverlays = ({ model }) => {
  const { length: L, width: W, storeyHeight } = model.params
  const insulated = model.params.facade === 'etics' && model.params.wallInsulationThickness > 0
  /** Finished face of the wall outside the frame. */
  const skin = (insulated ? model.params.wallInsulationThickness : 0.015) + 0.02
  const room = (id: string) => model.rooms.find((r) => r.id === id)!
  const centre = (id: string, y: number): Vec3 => {
    const r = room(id)
    return { x: (r.x0 + r.x1) / 2, y, z: (r.z0 + r.z1) / 2 }
  }
  const bath = room('bathroom-1')
  const guest = room('bathroom-2')
  const tech = room('technical')
  const living = room('living')

  const chamberBox = boxOf(model, 'sewer.chamber', { x: 6.05, y: -0.6, z: W + 2 })
  const chamber = middle(chamberBox)
  const panel = middle(boxOf(model, 'electrical.panel', { x: tech.x0 + 0.1, y: 1.6, z: tech.z1 - 0.7 }))
  const inverter = middle(boxOf(model, 'solar.inverter', { x: tech.x0 + 0.1, y: 1.6, z: tech.z0 + 1 }))
  const manifold = middle(boxOf(model, 'water.manifold', { x: tech.x0 + 0.1, y: 0.6, z: tech.z1 - 1 }))
  const ring = boxOf(model, 'earthing.ring', { x: L + 0.7, y: -0.8, z: W + 0.7 })
  const terrace = boxOf(model, 'landscape.terrace', { x: 5, y: 0.1, z: -2 })
  const slider = boxOf(model, 'window.bedroom-1-terrace', { x: 12.4, y: 1.2, z: 0.1 })
  const dining = boxOf(model, 'window.dining-terrace', { x: 7.5, y: 1.2, z: 0.1 })
  const trunkX = chamber.x
  const hollowX = (dining.max.x + slider.min.x) / 2

  const mark = (id: string, at: Vec3, label: string, radius = 0.11): OverlayItem => ({
    id,
    label,
    labelAt: { x: at.x, y: at.y + radius, z: at.z },
    geometry: [{ type: 'sphere', center: at, radius }],
    look: FAULT,
  })

  const roomStatus: Record<string, { look: MaterialLook; label?: string }> = {
    'bathroom-1': { look: ZONE, label: 'Не принято: вода стоит' },
    'bedroom-3': { look: REMARK, label: 'Дверь цепляет пол' },
    living: { look: REMARK, label: 'Царапина на стекле' },
    'bedroom-1': { look: PASSED, label: 'Принято' },
  }

  const costs = costShares(model)
  const percents = wholePercents(costs)
  const largest = Math.max(...costs)
  const step = L / COST_GROUPS.length

  const milestones: { label: string; color: string }[] = [
    { label: '1. Системы испытаны', color: '#2f7fb8' },
    { label: '2. Подтверждения инженеров', color: '#17a589' },
    { label: '3. Проверка EAC', color: '#c2410c' },
    { label: '4. Финальное свидетельство', color: '#7c5cad' },
    { label: '5. Папка дома и ключи', color: '#3f8f4f' },
  ]
  const spot = (i: number): Vec3 => ({ x: 0.6 + (i * (L - 1.2)) / (milestones.length - 1), y: 1.6, z: -5.6 })

  return [
    {
      id: 'test-water',
      title: 'Испытание воды и стоков',
      items: [
        {
          id: 'pressure',
          label: 'Давление держится',
          labelAt: { x: manifold.x, y: manifold.y + 0.5, z: manifold.z },
          arrow: {
            from: { x: manifold.x + 0.4, y: 0.45, z: manifold.z },
            to: { x: guest.x0 + 0.1, y: 0.45, z: manifold.z },
            flow: true,
            width: 0.07,
          },
          look: WATER,
        },
        ...[guest, bath].map((r, i) => ({
          id: `pour-${r.id}`,
          label: i === 1 ? 'Проливают все приборы сразу' : undefined,
          labelAt: { x: (r.x0 + r.x1) / 2, y: 1.7, z: r.z1 - 0.8 },
          arrow: {
            from: { x: (r.x0 + r.x1) / 2, y: 1.5, z: r.z1 - 0.6 },
            to: { x: (r.x0 + r.x1) / 2, y: 0.2, z: r.z1 - 0.6 },
            flow: true,
            width: 0.08,
          },
          look: WATER,
        })),
        {
          id: 'drain',
          arrow: {
            from: { x: trunkX, y: -0.35, z: W - 1.5 },
            to: { x: trunkX, y: chamber.y + 0.1, z: chamber.z - 0.4 },
            flow: true,
            width: 0.09,
          },
          look: WASTE,
        },
        {
          id: 'chamber',
          label: 'В колодце: вода дошла целиком',
          labelAt: { x: chamber.x, y: chamberBox.max.y + 0.15, z: chamber.z },
        },
      ],
    },
    {
      id: 'test-electrical',
      title: 'Что измеряет электрик',
      items: [
        {
          id: 'panel',
          label: 'Щит: осмотр, схема, надписи',
          labelAt: { x: panel.x, y: panel.y + 0.45, z: panel.z },
          geometry: [{ type: 'sphere', center: panel, radius: 0.42 }],
          look: plain('#c2410c', 0.3),
        },
        {
          id: 'rcd',
          label: 'УЗО: прибор, а не только кнопка',
          labelAt: { x: bath.x1, y: 1.9, z: bath.z1 - 0.4 },
          arrow: {
            from: { x: panel.x + 0.4, y: 2.95, z: 5.55 },
            to: { x: bath.x0, y: 2.95, z: 5.55 },
            flow: true,
            width: 0.06,
          },
          look: POWER,
        },
        {
          id: 'earth',
          label: 'Заземлитель: измеренное сопротивление',
          labelAt: { x: ring.min.x, y: 0.8, z: ring.min.z },
          arrow: {
            from: { x: ring.min.x, y: 0.7, z: ring.min.z },
            to: { x: ring.min.x, y: -0.3, z: ring.min.z },
            width: 0.06,
          },
          look: plain('#4d7c0f'),
        },
        {
          id: 'solar',
          label: 'Солнечная часть: отдельная проверка',
          labelAt: { x: inverter.x, y: storeyHeight + 1.2, z: Math.min(inverter.z, W - 3) },
        },
      ],
    },
    {
      id: 'test-air',
      title: 'Путь воздуха, который измеряют',
      items: [
        ...(['bedroom-1', 'bedroom-2', 'bedroom-3'] as const).map((id, i) => {
          const from = centre(id, 1.2)
          return {
            id: `room-${id}`,
            label: i === 0 ? 'Свежий воздух: комнаты' : undefined,
            labelAt: { ...from, y: 1.4 },
            arrow: {
              from,
              to:
                id === 'bedroom-1'
                  ? { x: from.x - 1.6, y: 1.2, z: 5.5 }
                  : { x: from.x - 1.2, y: 1.2, z: 5.7 },
              flow: true,
              width: 0.1,
            },
            look: AIR,
          }
        }),
        {
          id: 'corridor',
          label: 'Щель под дверью',
          labelAt: { x: bath.x1 - 0.4, y: 0.5, z: bath.z0 },
          arrow: {
            from: { x: room('corridor').x1 - 0.8, y: 1.2, z: 5.55 },
            to: { x: bath.x1 - 0.3, y: 1.2, z: 5.55 },
            flow: true,
            width: 0.1,
          },
          look: AIR,
        },
        ...[bath, guest].map((r, i) => ({
          id: `fan-${r.id}`,
          label: i === 0 ? 'Здесь измеряют расход' : undefined,
          labelAt: { x: (r.x0 + r.x1) / 2, y: 2.4, z: r.z0 + 1.9 },
          arrow: {
            from: { x: r.x1 - 0.4, y: 0.5, z: r.z0 + 0.3 },
            to: { x: r.x1 - 0.4, y: 2.45, z: r.z0 + 1.9 },
            flow: true,
            width: 0.09,
          },
          look: plain('#7c5cad'),
        })),
      ],
    },
    {
      id: 'defects-outside',
      title: 'Дефекты снаружи (учебные)',
      items: [
        {
          id: 'crack',
          label: 'Трещина от угла окна',
          labelAt: { x: dining.max.x + 0.45, y: 2.75, z: -skin },
          geometry: [
            {
              type: 'tube',
              radius: 0.022,
              points: [
                { x: dining.max.x, y: 2.4, z: -skin },
                { x: dining.max.x + 0.22, y: 2.58, z: -skin },
                { x: dining.max.x + 0.34, y: 2.78, z: -skin },
                { x: dining.max.x + 0.62, y: 2.98, z: -skin },
              ],
            },
          ],
          look: FAULT,
        },
        {
          id: 'streaks',
          label: 'Потёки: нет капельника',
          labelAt: { x: 4.9, y: storeyHeight + 0.1, z: -skin },
          geometry: [0, 0.28, 0.6, 0.85].map((dx, i) => ({
            type: 'box' as const,
            center: { x: 4.5 + dx, y: storeyHeight - 0.15 - (i % 2) * 0.2, z: -skin },
            size: { x: 0.12, y: 0.9 + (i % 2) * 0.4, z: 0.012 },
          })),
          look: plain('#3f4a3c', 0.6),
        },
        {
          id: 'puddle',
          label: 'Лужа у стены: уклон к дому',
          labelAt: { x: 5.2, y: terrace.max.y + 0.05, z: -0.8 },
          geometry: [
            {
              type: 'box',
              center: { x: 5.2, y: terrace.max.y + 0.012, z: -skin - 0.55 },
              size: { x: 1.7, y: 0.014, z: 1 },
            },
          ],
          look: plain('#2f7fb8', 0.75),
        },
        {
          id: 'sealant',
          label: 'Шов окна без герметика',
          labelAt: { x: slider.max.x, y: 1.1, z: -skin },
          geometry: [
            {
              type: 'tube',
              radius: 0.028,
              points: [
                { x: slider.max.x + 0.02, y: 0.15, z: -skin },
                { x: slider.max.x + 0.02, y: 2.38, z: -skin },
              ],
            },
          ],
          look: FAULT,
        },
        {
          id: 'hollow',
          label: 'Гулкий звук: отслоение',
          labelAt: { x: hollowX, y: 1.3, z: -skin },
          geometry: [
            {
              type: 'box',
              center: { x: hollowX, y: 1.2, z: -skin },
              size: { x: 1.1, y: 1.1, z: 0.014 },
            },
          ],
          look: ZONE,
        },
      ],
    },
    {
      id: 'room-status',
      title: 'Приёмка по комнатам (учебная)',
      items: [
        ...model.rooms.map((r) => ({
          id: `room-${r.id}`,
          label: roomStatus[r.id]?.label,
          labelAt: { x: (r.x0 + r.x1) / 2, y: 0.4, z: (r.z0 + r.z1) / 2 },
          geometry: [
            {
              type: 'prism' as const,
              polygon: [
                { x: r.x0, z: r.z0 },
                { x: r.x1, z: r.z0 },
                { x: r.x1, z: r.z1 },
                { x: r.x0, z: r.z1 },
              ],
              y0: 0.165,
              y1: 0.18,
            },
          ],
          look: roomStatus[r.id]?.look ?? PASSED,
        })),
        mark('m-bath', { x: bath.x0 + 1, y: 0.35, z: bath.z1 - 1.1 }, '', 0.13),
        mark('m-door', { x: room('bedroom-3').x0 + 0.7, y: 0.35, z: room('bedroom-3').z0 + 0.1 }, '', 0.13),
        mark('m-glass', { x: 2.6, y: 1.3, z: living.z0 }, '', 0.13),
      ].map((item) => (item.label === '' ? { ...item, label: undefined } : item)),
    },
    {
      id: 'as-built',
      title: 'Привязка скрытых труб к стенам',
      items: [
        {
          id: 'trunk',
          dimension: { from: { x: 0, y: 0.05, z: W + 0.5 }, to: { x: trunkX, y: 0.05, z: W + 0.5 } },
        },
        {
          id: 'to-chamber',
          dimension: {
            from: { x: trunkX + 0.6, y: 0.05, z: W },
            to: { x: trunkX + 0.6, y: 0.05, z: chamber.z },
          },
        },
        {
          id: 'chamber',
          label: 'Колодец канализации',
          labelAt: { x: chamber.x, y: chamberBox.max.y + 0.1, z: chamber.z },
        },
        {
          id: 'no-drill',
          label: 'Трубы в стене: не сверлить',
          labelAt: { x: bath.x0, y: 1.5, z: bath.z1 - 0.9 },
          geometry: [
            {
              type: 'box',
              center: { x: bath.x0 - 0.05, y: 1.4, z: bath.z1 - 0.95 },
              size: { x: 0.14, y: 2.5, z: 1.7 },
            },
          ],
          look: ZONE,
        },
        {
          id: 'floor',
          label: 'Тёплый пол: не сверлить',
          labelAt: { x: living.x0 + 2.5, y: 0.2, z: living.z0 + 1.5 },
        },
      ],
    },
    {
      id: 'final-cost',
      title: 'Доли итоговой стоимости (демонстрационные цены)',
      items: [
        {
          id: 'plinth',
          geometry: [
            { type: 'box', center: { x: L / 2, y: 0.1, z: -4 }, size: { x: L + 0.6, y: 0.2, z: 2 } },
          ],
          look: plain('#cdd3d8'),
        },
        ...COST_GROUPS.map(({ label, color }, i) => {
          const height = Math.max(0.05, (4.5 * costs[i]!) / largest)
          return {
            id: `cost-${i}`,
            label: `${label}: ${percents[i]} %`,
            labelAt: { x: step * (i + 0.5), y: 0.2 + height, z: -4 },
            geometry: [
              {
                type: 'box' as const,
                center: { x: step * (i + 0.5), y: 0.2 + height / 2, z: -4 },
                size: { x: step * 0.62, y: height, z: 0.9 },
              },
            ],
            look: plain(color),
          }
        }),
      ],
    },
    {
      id: 'milestones',
      title: 'Путь к вводу дома на Кипре (укрупнённо)',
      items: milestones.flatMap(({ label, color }, i): OverlayItem[] => [
        {
          id: `step-${i}`,
          label,
          labelAt: { ...spot(i), y: i % 2 ? 3 : 2 },
          geometry: [{ type: 'sphere', center: spot(i), radius: 0.32 }],
          look: plain(color),
        },
        ...(i < milestones.length - 1
          ? [
              {
                id: `next-${i}`,
                arrow: {
                  from: { ...spot(i), x: spot(i).x + 0.45 },
                  to: { ...spot(i + 1), x: spot(i + 1).x - 0.45 },
                  flow: true,
                  width: 0.1,
                },
                look: plain('#64748b'),
              },
            ]
          : []),
      ]),
    },
  ]
}
