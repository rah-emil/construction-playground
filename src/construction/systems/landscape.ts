import type { Primitive } from '@/domain/geometry'
import { formatNumber as n } from '@/utils/units'
import type { BuildContext } from '../context'
import { grow, rect, rectArea, subtract, type Rect } from '../elements/rects'
import {
  box,
  cyl,
  gridSolid,
  planArea,
  runLength,
  slab,
  sphere,
  tube,
  v3,
  volumeOf,
} from '../elements/shapes'
import { material, pair, work } from '../elements/takeoff'
import { blanket, PLOT_RECT, POOL, poolRect, type Terrain } from '../elements/terrain'
import { PLOT, SIZE } from '../params'
import { fenceSpans, GATES } from './site'

const TERRACE_DEPTH = 3.6
const TOP = 0.1 // terrace and porch: a small step below the finished floor
const PAVER = 0.06

export function buildLandscape(ctx: BuildContext, terrain: Terrain): void {
  const { plan, facade, params } = ctx
  const { length: L, width: W } = plan
  const o = facade.offset
  const house = rect(-o, -o, L + o, W + o)
  const terrace = rect(-o, -TERRACE_DEPTH, L + o, -o)
  const door = plan.walls.find((w) => w.id === 'north')!.openings.find((x) => x.id === 'entrance')!
  const doorX = (door.u0 + door.u1) / 2
  const porch = rect(doorX - 1.25, W + o, doorX + 1.25, W + o + 1.5)
  const apron = subtract(grow(house, 0.8), [house, terrace, porch])
  const patio = rect(9.8, -6.6, 12.8, -4.4)
  if (params.pool) buildPool(ctx)
  else buildPatio(ctx, patio)
  buildPaving(ctx, terrace, porch, apron)
  buildPergola(ctx)
  const path = rect(GATES.wicket[0], porch.v1 + 0.4, GATES.wicket[1], PLOT.z1 - 0.3)
  const parking = rect(GATES.car[0], W + 2.6, GATES.car[1], PLOT.z1 - 0.3)
  buildPaths(ctx, terrain, path, parking)
  buildFence(ctx, terrain)
  buildLighting(ctx, terrain, path)
  // Path edges sink into the lawn, so only solid paving cuts it.
  const holes = [
    grow(house, 0.8),
    terrace,
    porch,
    steps(porch, 1),
    steps(terrace, -1),
    params.pool ? grow(poolRect(), 0.3) : patio,
  ]
  buildPlanting(ctx, terrain, holes)
}

/** Two low steps in front of the terrace (dir -1) or one in front of the porch (dir 1), plan area. */
function steps(r: Rect, dir: 1 | -1): Rect {
  return dir === 1 ? rect(r.u0 + 0.3, r.v1, r.u1 - 0.3, r.v1 + 0.35) : rect(2.2, r.v0 - 0.7, 6.2, r.v0)
}

function buildPool(ctx: BuildContext): void {
  const { ground } = ctx.levels
  const { x0, z0, x1, z1, depth, wall } = POOL
  const floor = ground - depth
  const rim = ground + 0.06
  const shell = [
    box(x0 - wall, floor - wall, z0 - wall, x1 + wall, floor, z1 + wall),
    box(x0 - wall, floor, z0 - wall, x1 + wall, ground, z0),
    box(x0 - wall, floor, z1, x1 + wall, ground, z1 + wall),
    box(x0 - wall, floor, z0, x0, ground, z1),
    box(x1, floor, z0, x1 + wall, ground, z1),
    ...subtract(grow(poolRect(), 0.3), [rect(x0, z0, x1, z1)]).map((r) => slab(r, ground, rim)),
  ]
  const area = (x1 - x0) * (z1 - z0)
  ctx.add({
    id: 'pool.shell',
    kind: 'pool',
    layer: 'landscape',
    ru: 'Чаша бассейна',
    en: 'Pool shell',
    material: 'pool-shell',
    description:
      'Самая глубокая яма на участке, поэтому её делают раньше террасы. Пустую чашу может вытолкнуть вверх высокая грунтовая вода.',
    geometry: shell,
    addedBy: 'land.pool',
    takeoff: [
      ...pair('pool-shell', 'work-pool', 1, 'один комплект', { Комплект: [1, 'компл.'] }),
      work(
        'work-excavation',
        rectArea(poolRect()) * (depth + wall - SIZE.topsoil),
        'площадь ямы × глубина от площадки',
        { Площадь: [rectArea(poolRect()), 'м²'], Глубина: [depth + wall - SIZE.topsoil, 'м'] },
      ),
    ],
    facts: {
      Размер: `${n(x1 - x0)} × ${n(z1 - z0)} × ${n(depth)} м`,
      Объём: `${n(area * (depth - 0.12), 0)} м³ воды`,
    },
  })
  ctx.add({
    id: 'pool.water',
    kind: 'pool',
    layer: 'landscape',
    ru: 'Вода в бассейне',
    en: 'Pool water',
    description: 'Бассейн заполняют только после ограждения: для маленьких детей опасна любая открытая вода.',
    geometry: [box(x0, floor, z0, x1, ground - 0.12, z1)],
    addedBy: 'land.pool',
  })
}

function buildPatio(ctx: BuildContext, r: Rect): void {
  const { ground, platform } = ctx.levels
  const top = ground + 0.02
  const volume = rectArea(r) * (top - platform)
  const kerb = 2 * (r.u1 - r.u0 + r.v1 - r.v0)
  const inner = grow(r, -0.08)
  ctx.add({
    id: 'landscape.patio',
    kind: 'paving',
    layer: 'landscape',
    ru: 'Гравийная площадка',
    en: 'Gravel patio',
    material: 'crushed-stone',
    description:
      'Место для отдыха в саду. Гравий пропускает дождь в грунт. Если включить бассейн в параметрах, площадки не будет.',
    geometry: [
      slab(inner, platform, top),
      ...subtract(r, [inner]).map((k) => slab(k, platform, top + 0.04)),
      box(r.u0 + 0.7, top, r.v0 + 0.5, r.u0 + 2.2, top + 0.42, r.v0 + 0.95),
      cyl(v3(r.u0 + 1.5, top, r.v0 + 1.5), v3(r.u0 + 1.5, top + 0.35, r.v0 + 1.5), 0.35),
    ],
    addedBy: 'land.pool',
    takeoff: [
      ...pair('crushed-stone', 'work-gravel-bed', volume, 'длина × ширина × толщина', {
        Площадь: [rectArea(r), 'м²'],
        Толщина: [top - platform, 'м'],
      }),
      material('kerb-stone', kerb, 'периметр', { Периметр: [kerb, 'м'] }),
    ],
    facts: { Размер: `${n(r.u1 - r.u0)} × ${n(r.v1 - r.v0)} м` },
  })
}

function buildPaving(ctx: BuildContext, terrace: Rect, porch: Rect, apron: Rect[]): void {
  const { add, levels, plan, facade } = ctx
  const y0 = levels.platform
  const paved = (parts: Rect[], top: number) => ({
    base: parts.map((r) => slab(r, y0, top - PAVER)),
    cover: parts.map((r) => slab(r, top - PAVER, top)),
  })
  const step = (r: Rect, tops: [number, number][], dir: 1 | -1): Primitive[] => {
    let z = dir === 1 ? r.v0 : r.v1
    return tops.map(([top, depth]) => {
      const next = z + dir * depth
      const b = slab(rect(r.u0, Math.min(z, next), r.u1, Math.max(z, next)), y0, top)
      z = next
      return b
    })
  }
  const lines = (base: Primitive[], cover: Primitive[], kerb: number, kerbText: string) => {
    const area = planArea(cover)
    const stone = volumeOf(base)
    return [
      material('concrete-paver', area, 'площадь мощения', { Площадь: [area, 'м²'] }),
      ...pair('crushed-stone', 'work-gravel-bed', stone, 'площадь × толщина основания', {
        Площадь: [area, 'м²'],
        Толщина: [stone / area, 'м'],
      }),
      ...(kerb ? [material('kerb-stone', kerb, kerbText, { Длина: [kerb, 'м'] })] : []),
      work('work-paving', area, 'площадь мощения', { Площадь: [area, 'м²'] }),
    ]
  }
  const op = 'land.terrace' as const
  const t = paved([terrace], TOP)
  const tSteps = step(
    steps(terrace, -1),
    [
      [-0.03, 0.35],
      [-0.17, 0.35],
    ],
    -1,
  )
  const kerb = terrace.u1 - terrace.u0 + 2 * (terrace.v1 - terrace.v0)
  add({
    id: 'landscape.terrace',
    kind: 'paving',
    layer: 'landscape',
    ru: 'Терраса',
    en: 'Terrace',
    material: 'concrete-paver',
    description:
      'Южная терраса продолжает гостиную. Она на 5 см ниже пола и имеет уклон от дома, иначе ливень зайдёт внутрь.',
    geometry: [...t.base, ...t.cover, ...tSteps],
    addedBy: op,
    takeoff: lines(t.base, t.cover, kerb, 'три открытые стороны'),
    facts: {
      Размер: `${n(terrace.u1 - terrace.u0, 1)} × ${n(terrace.v1 - terrace.v0, 1)} м`,
      Уклон: 'в модели не показан',
      Ступени: 'в объёме не учтены',
    },
  })
  const p = paved([porch], TOP)
  const posts = [porch.u0 + 0.1, porch.u1 - 0.1].map((x) =>
    cyl(v3(x, TOP, porch.v1 - 0.1), v3(x, 2.62, porch.v1 - 0.1), 0.04),
  )
  add({
    id: 'landscape.porch',
    kind: 'paving',
    layer: 'landscape',
    ru: 'Крыльцо с навесом',
    en: 'Porch with canopy',
    material: 'concrete-paver',
    description: 'Сухое место у входа. Навес бережёт дверь от солнца и дождя.',
    geometry: [
      ...p.base,
      ...p.cover,
      ...step(steps(porch, 1), [[-0.1, 0.35]], 1),
      ...posts,
      box(porch.u0, 2.62, plan.width + facade.total + 0.005, porch.u1, 2.72, porch.v1),
    ],
    addedBy: op,
    takeoff: lines(p.base, p.cover, 0, ''),
    facts: { Навес: 'не входит в смету: нет позиции в каталоге' },
  })
  const a = paved(apron, levels.ground + 0.05)
  const apronKerb = apron.reduce((s, r) => s + Math.max(r.u1 - r.u0, r.v1 - r.v0), 0)
  add({
    id: 'landscape.apron',
    kind: 'paving',
    layer: 'landscape',
    ru: 'Отмостка',
    en: 'Perimeter paving',
    material: 'concrete-paver',
    description: 'Полоса вокруг дома уводит дождь от стен. Без неё вода стекает по цоколю к фундаменту.',
    geometry: [...a.base, ...a.cover],
    addedBy: op,
    takeoff: lines(a.base, a.cover, apronKerb, 'длина наружного края'),
    facts: { Ширина: '0,80 м' },
  })
}

function buildPergola(ctx: BuildContext): void {
  const { axesX } = ctx.plan
  const [x0, x1] = [axesX[0]! + 0.2, axesX[1]! + 0.6]
  const [z0, z1] = [-3.35, -ctx.facade.total - 0.02]
  const y = 2.62
  const parts: Primitive[] = [x0, (x0 + x1) / 2, x1].map((x) =>
    box(x - 0.06, TOP, z0 - 0.06, x + 0.06, y, z0 + 0.06),
  )
  parts.push(
    box(x0 - 0.2, y, z0 - 0.06, x1 + 0.2, y + 0.16, z0 + 0.06),
    box(x0 - 0.2, y, z1 - 0.08, x1 + 0.2, y + 0.16, z1),
  )
  const count = Math.round((x1 - x0) / 0.3)
  for (let i = 0; i <= count; i++) {
    const x = x0 + ((x1 - x0) * i) / count
    parts.push(box(x - 0.025, y + 0.16, z0 - 0.35, x + 0.025, y + 0.28, z1))
  }
  ctx.add({
    id: 'landscape.pergola',
    kind: 'paving',
    layer: 'landscape',
    ru: 'Пергола',
    en: 'Pergola',
    material: 'engineered-wood',
    description:
      'Рейки дают тень на большое южное стекло. Снаружи тень работает лучше штор: солнце не успевает нагреть комнату.',
    geometry: parts,
    addedBy: 'land.terrace',
    facts: { Высота: `${n(y - TOP)} м`, Стоимость: 'не входит в смету: нет позиции в каталоге' },
  })
}

function buildPaths(ctx: BuildContext, terrain: Terrain, path: Rect, parking: Rect): void {
  const make = (id: string, ru: string, en: string, text: string, r: Rect) => {
    const cells: [number, number] =
      terrain.slope > 0 ? [2, Math.max(1, Math.ceil((r.v1 - r.v0) / 1.2))] : [1, 1]
    const area = rectArea(r)
    const kerb = 2 * (r.v1 - r.v0)
    ctx.add({
      id: `landscape.${id}`,
      kind: 'paving',
      layer: 'landscape',
      ru,
      en,
      material: 'concrete-paver',
      description: text,
      geometry: [
        gridSolid(
          r,
          ...cells,
          (x, z) => terrain.finished(x, z) + 0.05,
          (x, z) => terrain.finished(x, z) - 0.02,
        ),
      ],
      addedBy: 'land.paths',
      takeoff: [
        material('concrete-paver', area, 'длина × ширина', {
          Длина: [r.v1 - r.v0, 'м'],
          Ширина: [r.u1 - r.u0, 'м'],
        }),
        ...pair('crushed-stone', 'work-gravel-bed', area * 0.15, 'площадь × толщина основания', {
          Площадь: [area, 'м²'],
          Толщина: [0.15, 'м'],
        }),
        material('sand', area * 0.03, 'площадь × толщина', { Площадь: [area, 'м²'], Толщина: [0.03, 'м'] }),
        material('kerb-stone', kerb, 'две стороны × длина', { Длина: [r.v1 - r.v0, 'м'] }),
        work('work-paving', area, 'длина × ширина', {
          Длина: [r.v1 - r.v0, 'м'],
          Ширина: [r.u1 - r.u0, 'м'],
        }),
      ],
      facts: {
        Размер: `${n(r.u1 - r.u0, 1)} × ${n(r.v1 - r.v0, 1)} м`,
        Основание: 'щебень 0,15 м под плиткой, в модели скрыт',
      },
    })
  }
  make(
    'path',
    'Дорожка к входу',
    'Entrance path',
    'Ведёт от калитки к крыльцу. Трубы и кабели под ней кладут заранее, чтобы потом не ломать плитку.',
    path,
  )
  make(
    'parking',
    'Парковка',
    'Parking',
    'Место для двух машин. Основание толще, чем у дорожки: колёса продавливают слабый слой.',
    parking,
  )
}

function buildFence(ctx: BuildContext, terrain: Terrain): void {
  const border = grow(PLOT_RECT, -0.12)
  const y = terrain.natural
  const parts: Primitive[] = []
  let length = 0
  for (const [x0, z0, x1, z1] of fenceSpans(border)) {
    const span = Math.hypot(x1 - x0, z1 - z0)
    length += span
    const e = 0.08
    const r = x0 === x1 ? rect(x0 - e, z0, x0 + e, z1) : rect(x0, z0 - e, x1, z0 + e)
    parts.push(
      gridSolid(
        r,
        1,
        1,
        (x, z) => y(x, z) + 0.45,
        (x, z) => y(x, z) - 0.1,
      ),
    )
    const posts = Math.ceil(span / 2.5)
    for (let i = 0; i <= posts; i++) {
      const x = x0 + ((x1 - x0) * i) / posts
      const z = z0 + ((z1 - z0) * i) / posts
      parts.push(box(x - 0.03, y(x, z) + 0.45, z - 0.03, x + 0.03, y(x, z) + 1.6, z + 0.03))
    }
    for (const h of [0.62, 0.84, 1.06, 1.28, 1.5])
      parts.push(cyl(v3(x0, y(x0, z0) + h, z0), v3(x1, y(x1, z1) + h, z1), 0.02))
  }
  ctx.add({
    id: 'landscape.fence',
    kind: 'fence',
    layer: 'landscape',
    ru: 'Ограда участка',
    en: 'Boundary fence',
    material: 'metal-fence',
    description:
      'Низкий цоколь и металлические секции. Ограду ставят в конце, когда тяжёлая техника уже уехала.',
    geometry: parts,
    addedBy: 'land.fence',
    takeoff: pair('metal-fence', 'work-fence', length, 'периметр − ворота и калитка', {
      Длина: [length, 'м'],
    }),
    facts: { Высота: '1,60 м', Длина: `${n(length, 1)} м` },
  })
  const gate = ([x0, x1]: readonly [number, number]): Primitive[] => {
    const g = y(0, border.v1) + 0.08
    const z = border.v1
    const slats = Array.from({ length: 6 }, (_, i) =>
      box(x0 + 0.15, g + 0.08 + i * 0.25, z - 0.02, x1 - 0.15, g + 0.26 + i * 0.25, z + 0.02),
    )
    return [
      box(x0 + 0.03, g - 0.3, z - 0.08, x0 + 0.15, g + 1.65, z + 0.08),
      box(x1 - 0.15, g - 0.3, z - 0.08, x1 - 0.03, g + 1.65, z + 0.08),
      ...slats,
    ]
  }
  ctx.add({
    id: 'landscape.gate',
    kind: 'fence',
    layer: 'landscape',
    ru: 'Ворота и калитка',
    en: 'Gates',
    description: 'Въезд к парковке и вход к дорожке на тех же местах, где были временные ворота.',
    geometry: [...gate(GATES.wicket), ...gate(GATES.car)],
    addedBy: 'land.fence',
    facts: { Стоимость: 'полотна ворот не входят в смету' },
  })
}

function buildLighting(ctx: BuildContext, terrain: Terrain, path: Rect): void {
  const { plan, facade } = ctx
  const lamps: Primitive[] = []
  const line: ReturnType<typeof v3>[] = []
  const x = path.u0 - 0.25
  const count = 4
  for (let i = 0; i < count; i++) {
    const z = path.v0 + 0.4 + ((path.v1 - path.v0 - 0.8) * i) / (count - 1)
    const y = terrain.finished(x, z)
    lamps.push(
      cyl(v3(x, y - 0.1, z), v3(x, y + 0.6, z), 0.04),
      cyl(v3(x, y + 0.6, z), v3(x, y + 0.72, z), 0.06),
    )
    line.push(v3(x, y - 0.4, z))
  }
  const f = facade.total
  const walls = [plan.axesX[1]!, plan.axesX[2]!].map((wx) =>
    box(wx - 0.06, 1.95, -f - 0.1, wx + 0.06, 2.2, -f),
  )
  const cable = tube([v3(x, -0.4, plan.width + facade.offset + 0.1), ...line], 0.012)
  const length = runLength([cable])
  ctx.add({
    id: 'landscape.lights',
    kind: 'device',
    layer: 'landscape',
    ru: 'Наружные светильники',
    en: 'Garden lights',
    material: 'luminaire',
    description: 'Показывают дорожку и ступени в темноте. Кабель лежит в трубе под землёй и защищён УЗО.',
    geometry: [...lamps, ...walls, cable],
    addedBy: 'land.lighting',
    takeoff: [
      ...pair('luminaire', 'work-device', count + walls.length, 'столбики + настенные', {
        Столбики: [count, 'шт'],
        Настенные: [walls.length, 'шт'],
      }),
      ...pair('copper-cable', 'work-cabling', length, 'длина линии', { Длина: [length, 'м'] }),
      material('conduit', length, 'длина линии', { Длина: [length, 'м'] }),
    ],
    facts: { Количество: String(count + walls.length) },
  })
}

function buildPlanting(ctx: BuildContext, terrain: Terrain, holes: Rect[]): void {
  const { add, plan } = ctx
  const op = 'land.planting' as const
  const lawn = blanket(terrain.zone, holes, terrain.finished, terrain.graded, terrain.slope > 0)
  const lawnArea = planArea(lawn)
  add({
    id: 'landscape.lawn',
    kind: 'terrain',
    layer: 'landscape',
    ru: 'Газон на вернувшемся грунте',
    en: 'Lawn on returned topsoil',
    description:
      'Плодородный слой из отвала возвращают на место. Он нужен корням и защищает склон от размыва.',
    geometry: lawn,
    addedBy: op,
    takeoff: [
      work('work-backfill', lawnArea * SIZE.topsoil, 'площадь × толщина слоя', {
        Площадь: [lawnArea, 'м²'],
        Толщина: [SIZE.topsoil, 'м'],
      }),
    ],
    facts: { Площадь: `${n(lawnArea, 0)} м²`, 'Под дорожками': 'слой показан целым, в объёме учтён' },
  })
  const y = terrain.finished
  const trees: Primitive[] = []
  const olives: [number, number, number][] = [
    [-5.2, -7.5, 1.3],
    [16.9, -7.2, 1.4],
    [-5, 14.6, 1.25],
    [15.8, 15.6, 1.2],
  ]
  for (const [x, z, r] of olives) {
    const g = y(x, z)
    trees.push(
      cyl(v3(x, g - 0.1, z), v3(x, g + 1.5, z), 0.13, 0.08),
      sphere(x, g + 1.4 + r * 0.8, z, r),
      sphere(x + r * 0.7, g + 1.3 + r * 0.6, z + r * 0.3, r * 0.65),
      sphere(x - r * 0.6, g + 1.4 + r * 0.6, z - r * 0.4, r * 0.7),
    )
  }
  const cypresses: [number, number][] = [
    [-6.5, 0.5],
    [-6.5, 3],
    [-6.5, 5.5],
    [-6.5, 8],
    [21.4, -9.5],
    [21.4, 0.5],
  ]
  for (const [x, z] of cypresses) {
    const g = y(x, z)
    trees.push(
      cyl(v3(x, g - 0.1, z), v3(x, g + 0.4, z), 0.09),
      cyl(v3(x, g + 0.4, z), v3(x, g + 1.3, z), 0.3, 0.5),
      cyl(v3(x, g + 1.3, z), v3(x, g + 4.6, z), 0.5, 0.04),
    )
  }
  const treeCount = olives.length + cypresses.length
  add({
    id: 'landscape.trees',
    kind: 'plant',
    layer: 'landscape',
    ru: 'Оливы и кипарисы',
    en: 'Olive trees and cypresses',
    material: 'plant',
    description:
      'Деревья для сухого климата дают тень. Их сажают в стороне от дома и труб: корни ищут воду и влагу.',
    geometry: trees,
    addedBy: op,
    takeoff: pair('plant', 'work-planting', treeCount, 'количество', {
      Оливы: [olives.length, 'шт'],
      Кипарисы: [cypresses.length, 'шт'],
    }),
    facts: { Количество: String(treeCount) },
  })
  const beds: [number, number][] = []
  for (let i = 0; i < 9; i++) beds.push([plan.length - 4.6 + i * 0.55, -4.05])
  for (let i = 0; i < 6; i++) beds.push([-1.35, 6.2 + i * 0.6])
  for (let i = 0; i < 7 && plan.width + 2.9 + i * 0.7 < PLOT.z1 - 0.8; i++)
    beds.push([GATES.wicket[1] + 0.5, plan.width + 2.9 + i * 0.7])
  add({
    id: 'landscape.shrubs',
    kind: 'plant',
    layer: 'landscape',
    ru: 'Лаванда и розмарин',
    en: 'Lavender and rosemary',
    material: 'plant',
    description:
      'Невысокие растения, которым хватает мало воды. Газон рядом с ними требует её в несколько раз больше.',
    geometry: beds.map(([x, z]) => sphere(x, y(x, z) + 0.17, z, 0.26)),
    addedBy: op,
    takeoff: pair('plant', 'work-planting', beds.length, 'количество', { Количество: [beds.length, 'шт'] }),
    facts: { Количество: String(beds.length) },
  })
  const row = (points: [number, number][]) =>
    tube(
      points.map(([x, z]) => v3(x + 0.05, y(x, z) + 0.012, z - 0.28)),
      0.01,
    )
  const drip = [
    row(beds.slice(0, 9)),
    row(beds.slice(9, 15)),
    row(beds.slice(15)),
    tube(
      cypresses.slice(0, 4).map(([x, z]) => v3(x + 0.35, y(x, z) + 0.012, z)),
      0.01,
    ),
  ]
  const length = runLength(drip)
  add({
    id: 'landscape.irrigation',
    kind: 'pipe',
    layer: 'landscape',
    ru: 'Капельный полив',
    en: 'Drip irrigation',
    material: 'drip-irrigation',
    description: 'Подаёт воду по каплям прямо к корням. На жаре полив из шланга большей частью испаряется.',
    geometry: drip,
    addedBy: op,
    takeoff: pair('drip-irrigation', 'work-water-pipe', length, 'Σ длина линий', { Длина: [length, 'м'] }),
    facts: { Длина: `${n(length, 1)} м` },
  })
}
