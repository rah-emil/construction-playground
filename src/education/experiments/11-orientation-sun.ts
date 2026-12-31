import { sunForHouse } from '@/services/sun'
import type { Experiment, SceneContext } from '@/domain/education'
import type { Vec3 } from '@/domain/geometry'
import { num, plain, withParams } from './shared/helpers'

const RAD = Math.PI / 180
const STEP = 0.5
const SUMMER = 6
const WINTER = 12

/** Unit vector from the house to the sun. The model has z to its own north and x to its own east. */
function direction(month: number, hour: number, orientation: number): Vec3 | null {
  const { azimuth, altitude } = sunForHouse(month, hour, orientation)
  if (altitude <= 0) return null
  const flat = Math.cos(altitude * RAD)
  return {
    x: Math.sin(azimuth * RAD) * flat,
    y: Math.sin(altitude * RAD),
    z: Math.cos(azimuth * RAD) * flat,
  }
}

const SIDES = {
  terrace: { x: 0, z: -1 },
  east: { x: 1, z: 0 },
  west: { x: -1, z: 0 },
}

/** Hours of sun on a wall, each hour weighted by how directly the sun looks at it. */
function sunHours(month: number, orientation: number, side: keyof typeof SIDES): number {
  const normal = SIDES[side]
  let sum = 0
  for (let hour = STEP / 2; hour < 24; hour += STEP) {
    const sun = direction(month, hour, orientation)
    if (sun) sum += Math.max(0, sun.x * normal.x + sun.z * normal.z) * STEP
  }
  return sum
}

const terrace =
  (month: number) =>
  ({ model }: SceneContext) =>
    sunHours(month, model.params.orientation, 'terrace')

const experiment: Experiment = {
  id: 'orientation-sun',
  title: 'Повернём террасу',
  question: 'Когда солнце у террасы — подарок, а когда — печка?',
  stageIds: ['04-land-selection', '09-architecture-layout', '12-systems-energy-design'],
  baseline: 'Дом тот же, день ясный, соседей и навеса нет. При 0° терраса смотрит на юг, при 90° — на запад.',
  parameterLabel: 'Поворот террасы от юга по часовой стрелке',
  control: { type: 'range', min: -180, max: 180, step: 15, unit: '°', initial: 90 },
  apply: (state, value) => withParams(state, { orientation: Number(value) }),
  view: {
    at: { operation: 'windows.sealing' },
    layers: ['walls', 'openings', 'frame', 'slab', 'roof', 'waterproofing', 'foundation'],
    camera: { target: { x: 7.5, y: 3, z: 4 }, alpha: -1.25, beta: 0.95, radius: 41 },
  },
  overlays: ({ model }) => {
    const { length, width, orientation } = model.params
    const centre: Vec3 = { x: length / 2, y: 1, z: width / 2 }
    const at = (sun: Vec3, radius: number): Vec3 => ({
      x: centre.x + sun.x * radius,
      y: centre.y + sun.y * radius,
      z: centre.z + sun.z * radius,
    })
    const path = (month: number) => {
      const points: { hour: number; at: Vec3 }[] = []
      for (let hour = 5; hour <= 19; hour += 1) {
        const sun = direction(month, hour, orientation)
        if (sun) points.push({ hour, at: at(sun, 14) })
      }
      return points
    }
    const arc = (id: string, month: number, color: string, name: string) => {
      const points = path(month)
      const noon = points.find((point) => point.hour === 12)!
      return {
        id,
        label: name,
        labelAt: { ...noon.at, y: noon.at.y + 0.7 },
        geometry: [
          { type: 'tube' as const, radius: 0.07, points: points.map((point) => point.at) },
          ...points.map((point) => ({
            type: 'sphere' as const,
            center: point.at,
            radius: point.hour === 12 ? 0.6 : 0.24,
          })),
        ],
        look: plain(color),
      }
    }
    const afternoon = direction(SUMMER, 16, orientation)!
    // True north seen from the turned house.
    const north = { x: Math.sin(-orientation * RAD), z: Math.cos(-orientation * RAD) }
    const compass = { x: length / 2, y: 0.2, z: -6.5 }
    return [
      {
        id: 'sun',
        title: 'Путь солнца относительно дома (схема)',
        items: [
          arc('summer', SUMMER, '#f59e0b', 'Полдень, июнь'),
          arc('winter', WINTER, '#60a5fa', 'Полдень, декабрь'),
          {
            id: 'afternoon',
            label: 'Июнь, 16 часов',
            labelAt: at(afternoon, 11),
            arrow: { from: at(afternoon, 12.5), to: at(afternoon, 6.5), flow: true, width: 0.22 },
            look: plain('#ea580c'),
          },
          {
            id: 'north',
            label: 'Север',
            labelAt: { x: compass.x + north.x * 2.6, y: 0.5, z: compass.z + north.z * 2.6 },
            arrow: {
              from: { x: compass.x - north.x * 2, y: 0.2, z: compass.z - north.z * 2 },
              to: { x: compass.x + north.x * 2, y: 0.2, z: compass.z + north.z * 2 },
              width: 0.14,
            },
            look: plain('#334155'),
          },
        ],
      },
    ]
  },
  metrics: [
    {
      label: 'Солнце на стене террасы, 21 декабря',
      unit: 'ч',
      digits: 1,
      formula: 'Σ косинус угла между солнцем и стеной × 0,5 ч',
      value: terrace(WINTER),
    },
    {
      label: 'Солнце на стене террасы, 21 июня',
      unit: 'ч',
      digits: 1,
      formula: 'Σ косинус угла между солнцем и стеной × 0,5 ч',
      value: terrace(SUMMER),
    },
    {
      label: 'Солнце на стене спальни (восток плана), 21 июня',
      unit: 'ч',
      digits: 1,
      formula: 'та же сумма для торцевой стены',
      value: ({ model }) => sunHours(SUMMER, model.params.orientation, 'east'),
    },
    {
      label: 'Солнце на стене гостиной (запад плана), 21 июня',
      unit: 'ч',
      digits: 1,
      formula: 'та же сумма для торцевой стены',
      value: ({ model }) => sunHours(SUMMER, model.params.orientation, 'west'),
    },
  ],
  explain: (before, after) => {
    const [wa, wb] = [terrace(WINTER)(before), terrace(WINTER)(after)]
    const [sa, sb] = [terrace(SUMMER)(before), terrace(SUMMER)(after)]
    if (before.model.params.orientation === after.model.params.orientation)
      return 'Дом стоит как раньше. Поверните его на 90° и посмотрите на обе дуги.'
    return (
      `Терраса зимой получает ${num(wa)} → ${num(wb)} ч прямого солнца, летом ${num(sa)} → ${num(sb)} ч. ` +
      'Летом солнце в полдень стоит высоко и на южную стену светит вскользь, а зимой низко и заглядывает в комнату. Поэтому юг удобен: небольшой навес закрывает лето и пропускает зиму. ' +
      'На западе всё наоборот: летним вечером солнце низкое, навес не помогает, нужны ставни или деревья.'
    )
  },
  limits:
    'Счёт геометрический: без облаков, соседних домов, навеса и нагрева воздуха. Часы взвешены по углу, поэтому это не часы по будильнику. На вид дома влияет только направление солнца, сам участок не поворачивается.',
}

export default experiment
