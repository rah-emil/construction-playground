import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'

const look = (color: string, opacity?: number): MaterialLook => ({ color, pattern: 'plain', opacity })
const COLD = look('#2f7fb8')
const HOT = look('#c2410c')
const SEWAGE = look('#8a5a2b')
const AIR = look('#64a6bd')
const GAS = look('#6b8e23')

const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const text = (value: number, digits = 1) => value.toFixed(digits).replace('.', ',')
const note = (id: string, label: string, labelAt: Vec3): OverlayItem => ({ id, label, labelAt })
const flow = (id: string, from: Vec3, to: Vec3, colour: MaterialLook, label?: string): OverlayItem => ({
  id,
  label,
  arrow: { from, to, flow: true, width: 0.06 },
  look: colour,
})

/** Free-standing scheme south of the house, seen from the south. */
const Z = -4

/** Enlarged trap under a basin. `full` = the water seal is in place. */
function trapScheme(full: boolean): OverlayItem[] {
  const bend = (r0: number): Vec3[] =>
    Array.from({ length: 9 }, (_, i) => {
      const a = Math.PI + (i * Math.PI) / 8
      return v(7 + r0 * Math.cos(a), 0.9 + r0 * Math.sin(a), Z)
    })
  const pipe: Primitive[] = [
    { type: 'tube', radius: 0.17, points: [v(6.5, 2.5, Z), ...bend(0.5), v(7.5, 1.6, Z), v(9.4, 1.5, Z)] },
    { type: 'tube', radius: 0.24, points: [v(9.55, 0, Z), v(9.55, 3.4, Z)] },
  ]
  const items: OverlayItem[] = [
    {
      id: 'basin',
      label: 'Раковина',
      labelAt: v(5.7, 2.9, Z),
      geometry: [
        { type: 'box', center: v(6.5, 2.55, Z), size: v(1.9, 0.12, 0.8) },
        { type: 'box', center: v(5.6, 2.8, Z), size: v(0.12, 0.5, 0.8) },
        { type: 'box', center: v(7.4, 2.8, Z), size: v(0.12, 0.5, 0.8) },
      ],
      look: look('#d8dee3'),
    },
    { id: 'pipe', geometry: pipe, look: look('#9aa6ae', 0.3) },
    note('stack', 'Труба канализации', v(9.55, 3.2, Z)),
    flow('gas-up', v(9.55, 0.2, Z), v(9.55, 1.4, Z), GAS, 'Газы'),
  ]
  if (full)
    items.push(
      {
        id: 'seal',
        label: 'Водяная пробка',
        labelAt: v(7, 0.3, Z),
        geometry: [{ type: 'tube', radius: 0.14, points: [v(6.5, 1.5, Z), ...bend(0.5), v(7.5, 1.5, Z)] }],
        look: COLD,
      },
      flow('gas-stop', v(9.2, 1.52, Z), v(7.8, 1.6, Z), GAS, 'Дальше газ не проходит'),
    )
  else
    items.push(
      flow('gas-in', v(9.2, 1.52, Z), v(7.6, 1.6, Z), GAS),
      flow('gas-room', v(6.5, 1.2, Z), v(6.5, 3.6, Z), GAS, 'Запах идёт в комнату'),
      note('dry', 'Сифон пустой', v(7, 0.3, Z)),
    )
  return items
}

/** Arrows along the long straight parts of a drawn pipe. */
function along(id: string, points: Vec3[], colour: MaterialLook, lift: number): OverlayItem[] {
  return points.slice(1).flatMap((to, i) => {
    const from = points[i]!
    return Math.hypot(to.x - from.x, to.z - from.z) > 1
      ? [flow(`${id}-${i}`, v(from.x, from.y + lift, from.z), v(to.x, to.y + lift, to.z), colour)]
      : []
  })
}

export const overlays: StageOverlays = ({ model }) => {
  const { length: L, width: W } = model.params
  const parts = (id: string) => model.elements.find((element) => element.id === id)?.geometry ?? []
  const tube = (id: string, index = 0): Vec3[] => {
    const tubes = parts(id).filter((part) => part.type === 'tube')
    return tubes[index]?.points ?? []
  }
  const cylinders = (id: string) => parts(id).filter((part) => part.type === 'cylinder')
  const boxes = (id: string) => parts(id).filter((part) => part.type === 'box')

  // The long straight part: the last two points, below the bends.
  const [trunkStart = v(6, -0.8, 4), trunkEnd = v(6, -0.9, W)] = tube('sewer.under-slab').slice(-2)
  const run = trunkEnd.z - trunkStart.z
  const drop = trunkStart.y - trunkEnd.y
  const vent = cylinders('sewer.vent')[0]
  const ventTop = vent?.to ?? v(6.3, 4, 6.5)
  const manifold = boxes('water.manifold')[0]?.center ?? v(0.4, 0.76, 8.4)
  const entry = tube('water.meter')[1] ?? v(1.4, 0.75, 9.1)
  const hot = parts('water.hot').flatMap((part) => (part.type === 'tube' ? [part.points] : []))
  const measure = (points: Vec3[]) =>
    points
      .slice(1)
      .reduce((sum, p, i) => sum + Math.hypot(p.x - points[i]!.x, p.y - points[i]!.y, p.z - points[i]!.z), 0)
  const farthest = hot.reduce<Vec3[]>((best, points) => (measure(points) > measure(best) ? points : best), [])
  const tap = farthest[farthest.length - 1] ?? v(6, 0.6, 4.8)
  const drains = cylinders('roof.drains')
    .filter((_, i) => i % 2 === 0)
    .map((part) => part.to)
  const roofY = drains[0]?.y ?? 3.6
  const pits = boxes('rain.soakaways').map((part) => part.center)

  const list: Overlay[] = [
    {
      id: 'priority',
      title: 'Кто выбирает путь первым',
      items: [
        note('sewer', '1. Сток: нужен уклон', v(trunkStart.x, -0.8, trunkStart.z)),
        note('duct', '2. Воздуховод: толстый', v(ventTop.x + 1.3, ventTop.y, ventTop.z + 1.2)),
        note('water', '3. Вода: под давлением', v(manifold.x, manifold.y, manifold.z)),
        note('cable', '4. Кабель: самый гибкий', v(L * 0.65, 2.8, W * 0.62)),
      ],
    },
    { id: 'trap', title: 'Сифон с водяной пробкой', items: trapScheme(true) },
    { id: 'trap-dry', title: 'Пересохший сифон', items: trapScheme(false) },
    {
      id: 'fall',
      title: 'Уклон главной трубы',
      items: [
        flow(
          'stream',
          v(trunkStart.x + 0.15, trunkStart.y + 0.4, trunkStart.z),
          v(trunkEnd.x + 0.15, trunkEnd.y + 0.4, trunkEnd.z),
          SEWAGE,
          'Вода течёт сама',
        ),
        {
          id: 'level',
          label: 'Горизонталь',
          labelAt: v(trunkStart.x, trunkStart.y, trunkStart.z + run * 0.2),
          geometry: [
            {
              type: 'tube',
              radius: 0.012,
              points: [trunkStart, v(trunkEnd.x, trunkStart.y, trunkEnd.z + 0.3)],
            },
          ],
          look: COLD,
        },
        {
          id: 'drop',
          dimension: {
            from: v(trunkEnd.x, trunkStart.y, trunkEnd.z + 0.3),
            to: v(trunkEnd.x, trunkEnd.y, trunkEnd.z + 0.3),
            text: `Перепад ${text(drop * 100, 0)} см на ${text(run)} м`,
          },
        },
      ],
    },
    {
      id: 'vent',
      title: 'Воздух для стояка',
      items: [
        flow(
          'air-in',
          v(ventTop.x, ventTop.y + 1.3, ventTop.z),
          v(ventTop.x, ventTop.y + 0.15, ventTop.z),
          AIR,
          'Воздух входит сверху',
        ),
        flow('air-down', v(ventTop.x + 0.18, 3, ventTop.z), v(ventTop.x + 0.18, 0.5, ventTop.z), AIR),
        flow(
          'water',
          v(trunkStart.x, trunkStart.y + 0.15, trunkStart.z + run * 0.45),
          v(trunkEnd.x, trunkEnd.y + 0.15, trunkEnd.z),
          SEWAGE,
          'Порция воды тянет воздух за собой',
        ),
      ],
    },
    {
      id: 'manifold',
      title: 'Ввод и коллектор',
      items: [
        note('entry', 'Ввод и главный кран', entry),
        note('filter', 'Фильтр', v(entry.x - 0.35, entry.y - 0.15, entry.z)),
        note('manifold', 'Коллектор', v(manifold.x, manifold.y + 0.16, manifold.z)),
        note('lines', 'Своя труба к каждой группе', v(manifold.x + 0.1, 0.05, manifold.z - 1.1)),
      ],
    },
    {
      id: 'hot-path',
      title: 'Самый длинный путь горячей воды',
      items: [
        ...along('hot', farthest, HOT, 0.1),
        note('start', 'От коллектора', farthest[0] ?? manifold),
        note('tap', `Дальний кран: ${text(measure(farthest))} м трубы`, tap),
      ],
    },
    {
      id: 'rain',
      title: 'Путь дождя',
      items: [
        ...[0.2, 0.4, 0.6, 0.8].flatMap((k, i) =>
          [0.25, 0.75].map((m, j) => ({
            ...flow(`rain-${i}-${j}`, v(L * k, roofY + 2.4, W * m), v(L * k, roofY + 0.9, W * m), COLD),
            label: i === 1 && j === 0 ? '1 мм дождя = 1 литр на м²' : undefined,
          })),
        ),
        ...drains.map((drain, i) =>
          flow(
            `to-drain-${i}`,
            v(L * (i === 0 ? 0.42 : 0.58), roofY + 0.2, drain.z),
            v(drain.x, roofY + 0.15, drain.z),
            COLD,
            i === 1 ? 'К воронке под уклон' : undefined,
          ),
        ),
        ...pits.slice(1).map((pit, i) => note(`pit-${i}`, 'Подальше от стены', v(pit.x, pit.y + 0.4, pit.z))),
      ],
    },
    {
      id: 'test',
      title: 'Трубы под давлением',
      items: [
        note('gauge', 'Манометр: стрелка не должна падать', v(manifold.x, 1.16, manifold.z)),
        ...hot.slice(0, 1).map((points) => note('cap', 'Заглушка вместо крана', points[points.length - 1]!)),
      ],
    },
  ]
  return list
}
