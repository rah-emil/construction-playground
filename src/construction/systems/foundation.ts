import type { Primitive } from '@/domain/geometry'
import { CONSUMPTION } from '@/catalog/units'
import { formatNumber as n } from '@/utils/units'
import type { BuildContext } from '../context'
import { FOUNDATION_SIZES, UNDER, type FoundationLayout } from '../elements/foundation-layout'
import { cage, mesh, RebarSet } from '../elements/rebar'
import { grow, rect, rectArea, subtract } from '../elements/rects'
import { box, cyl, slab, tube, v3, volumeOf } from '../elements/shapes'
import { byRate, concrete, equipment, formwork, material, pair, work, type Inputs } from '../elements/takeoff'
import { SIZE } from '../params'

const TEACHING = 'учебное допущение, не расчёт'

const TYPE_TEXT = {
  raft: {
    ru: 'Плита с рёбрами',
    beams: 'Рёбра плиты',
    en: 'Raft ribs',
    why: 'Плита распределяет вес дома на всю площадь, рёбра усиливают её под колоннами и стенами.',
  },
  strip: {
    ru: 'Ленточный фундамент',
    beams: 'Фундаментные ленты',
    en: 'Strip footings',
    why: 'Лента передаёт вес на грунт вдоль осей. Здесь траншея залита целиком, без уширения внизу.',
  },
  pad: {
    ru: 'Столбчатый фундамент',
    beams: 'Связевые балки',
    en: 'Tie beams',
    why: 'Балки связывают отдельные подушки, чтобы колонны не смещались независимо друг от друга.',
  },
  pile: {
    ru: 'Свайный фундамент',
    beams: 'Ростверк и оголовки',
    en: 'Grillage and pile caps',
    why: 'Ростверк собирает нагрузку каркаса и передаёт её на сваи.',
  },
} as const

export function buildFoundation(ctx: BuildContext, f: FoundationLayout): void {
  buildUnderlayers(ctx, f)
  buildFormwork(ctx, f)
  buildRebar(ctx, f)
  buildConcrete(ctx, f)
  if (f.pads.length) buildPads(ctx, f)
  if (f.piles.length) buildPiles(ctx, f)
  buildSideProtection(ctx, f)
}

function buildUnderlayers(ctx: BuildContext, f: FoundationLayout): void {
  const { add } = ctx
  const layer = (from: number, to: number) => f.regions.map((r) => slab(r.rect, r.under - to, r.under - from))
  const area = f.regions.reduce((sum, r) => sum + rectArea(r.rect), 0)
  const m1 = UNDER.membrane
  const m2 = m1 + UNDER.blinding
  const gravel = layer(m2, m2 + f.gravel)
  const byThickness = (t: number): Inputs => ({ Площадь: [area, 'м²'], Толщина: [t, 'м'] })
  add({
    id: 'foundation.gravel',
    kind: 'foundation',
    layer: 'foundation',
    ru: 'Щебёночная подготовка',
    en: 'Gravel bed',
    material: 'crushed-stone',
    description:
      'Уплотнённый щебень выравнивает основание и не даёт воде подниматься по порам. Без уплотнения он осядет вместе с домом.',
    geometry: gravel,
    addedBy: 'fnd.gravel',
    takeoff: [
      ...pair(
        'crushed-stone',
        'work-gravel-bed',
        volumeOf(gravel),
        'площадь основания × толщина',
        byThickness(f.gravel),
      ),
      material('geotextile', area, 'площадь основания', { Площадь: [area, 'м²'] }),
      equipment('eq-plate-compactor', Math.max(1, area / 150), 'площадь ÷ выработка, не меньше 1 дня', {
        Площадь: [area, 'м²'],
        Выработка: [150, 'м²/день'],
      }),
    ],
    facts: { Толщина: `${n(f.gravel)} м (${TEACHING})`, Объём: `${n(volumeOf(gravel), 1)} м³` },
  })
  const blinding = layer(m1, m2)
  add({
    id: 'foundation.blinding',
    kind: 'foundation',
    layer: 'foundation',
    ru: 'Бетонная подготовка',
    en: 'Blinding concrete',
    material: 'lean-concrete',
    description:
      'Тонкий слой тощего бетона даёт чистое ровное место для мембраны и арматуры. Без него фиксаторы тонут в щебне.',
    geometry: blinding,
    addedBy: 'fnd.blinding',
    takeoff: pair(
      'lean-concrete',
      'work-lean-concrete',
      volumeOf(blinding),
      'площадь основания × толщина',
      byThickness(UNDER.blinding),
    ),
    facts: { Толщина: `${n(UNDER.blinding)} м`, Арматура: 'нет, слой не несущий' },
  })
  add({
    id: 'foundation.membrane',
    kind: 'membrane',
    layer: 'waterproofing',
    ru: 'Мембрана под фундаментом',
    en: 'Under-slab membrane',
    material: 'bitumen-membrane',
    description:
      'Отсекает влагу грунта от бетона. Под готовым домом её уже не заменить, поэтому швы проверяют до арматуры.',
    geometry: layer(0, m1),
    addedBy: 'fnd.membrane',
    takeoff: [
      material('bitumen-membrane', area, 'площадь основания, один слой', { Площадь: [area, 'м²'] }),
      byRate('bitumen-primer', area, CONSUMPTION.bitumenPrimerPerM2, 'Площадь'),
      work('work-membrane', area, 'площадь основания', { Площадь: [area, 'м²'] }),
    ],
    facts: { Площадь: `${n(area, 1)} м²`, 'Не учтено': 'нахлёсты и вертикальные участки у рёбер' },
  })
}

function buildFormwork(ctx: BuildContext, f: FoundationLayout): void {
  const { add, plan } = ctx
  const { length: L, width: W } = plan
  const y0 = f.beamUnder
  const height = -y0
  const t = 0.02
  const geometry: Primitive[] = [
    box(-t, y0, -t, L + t, 0, 0),
    box(-t, y0, W, L + t, 0, W + t),
    box(-t, y0, 0, 0, 0, W),
    box(L, y0, 0, L + t, 0, W),
  ]
  const stud = (x: number, z: number, dx: number, dz: number) => {
    const sx = x + dx * 0.045
    const sz = z + dz * 0.045
    geometry.push(box(sx - 0.025, y0, sz - 0.025, sx + 0.025, 0, sz + 0.025))
    geometry.push(
      cyl(v3(x + dx * 0.07, -0.08, z + dz * 0.07), v3(x + dx * 0.55, y0 + 0.02, z + dz * 0.55), 0.02),
    )
  }
  const alongX = Math.round(L / 1.5)
  const alongZ = Math.round(W / 1.5)
  for (let i = 0; i <= alongX; i++)
    for (const [z, d] of [
      [0, -1],
      [W, 1],
    ] as const)
      stud((L * i) / alongX, z, 0, d)
  for (let i = 0; i <= alongZ; i++)
    for (const [x, d] of [
      [0, -1],
      [L, 1],
    ] as const)
      stud(x, (W * i) / alongZ, d, 0)
  const perimeter = 2 * (L + W)
  add({
    id: 'formwork.foundation',
    kind: 'formwork',
    layer: 'formwork',
    ru: 'Опалубка фундамента',
    en: 'Foundation formwork',
    material: 'formwork-plywood',
    description:
      'Щиты держат жидкий бетон, который давит в стороны как вода. Слабый подкос — и край плиты уходит в котлован.',
    geometry,
    addedBy: 'fnd.formwork',
    removedBy: 'fnd.strip',
    takeoff: formwork(perimeter * height, 'периметр × высота борта', {
      Периметр: [perimeter, 'м'],
      Высота: [height, 'м'],
    }),
    facts: { 'Высота борта': `${n(height)} м`, 'Внутренние рёбра': 'бетонируются в грунт, без щитов' },
  })
  if (!f.pads.length) return
  const side = FOUNDATION_SIZES.pedestal
  const top = f.pads[0]!.top
  add({
    id: 'formwork.pedestals',
    kind: 'formwork',
    layer: 'formwork',
    ru: 'Опалубка подколонников',
    en: 'Pedestal formwork',
    material: 'formwork-plywood',
    description: 'Короба для коротких столбов между подушкой и балкой.',
    geometry: f.pads.flatMap(({ pedestal: i }) => {
      const o = grow(i, t)
      return [
        box(o.u0, top, o.v0, o.u1, y0, i.v0),
        box(o.u0, top, i.v1, o.u1, y0, o.v1),
        box(o.u0, top, i.v0, i.u0, y0, i.v1),
        box(i.u1, top, i.v0, o.u1, y0, i.v1),
      ]
    }),
    addedBy: 'fnd.formwork',
    removedBy: 'fnd.pour',
    takeoff: formwork(f.pads.length * 4 * side * (y0 - top), 'количество × 4 стороны × ширина × высота', {
      Количество: [f.pads.length, 'шт'],
      Ширина: [side, 'м'],
      Высота: [y0 - top, 'м'],
    }),
    facts: { Подушки: 'бетонируются в грунт, без щитов' },
  })
}

function buildRebar(ctx: BuildContext, f: FoundationLayout): void {
  const { add, plan } = ctx
  const { length: L, width: W, columns } = plan
  const cover = 0.05
  const raft = f.type === 'raft'
  const d = raft ? 12 : 10
  const rebar = { kind: 'rebar', layer: 'rebar', material: 'rebar-b500', addedBy: 'fnd.rebar' } as const
  const slabSet = new RebarSet()
  mesh(slabSet, rect(0, 0, L, W), -f.slabThickness + cover, d, 0.2, cover)
  if (raft) mesh(slabSet, rect(0, 0, L, W), -cover - 0.02, d, 0.2, cover)
  add({
    ...rebar,
    id: 'rebar.foundation-slab',
    ru: 'Сетки плиты',
    en: 'Slab reinforcement mesh',
    description:
      'Бетон хорошо сжимается, но плохо растягивается: растяжение берёт сталь. Без сетки плита может треснуть насквозь.',
    geometry: slabSet.primitives,
    takeoff: slabSet.takeoff(L * W),
    facts: {
      ...slabSet.facts(),
      Сетка: `Ø${d} шаг 200 мм, слоёв: ${raft ? 2 : 1} (${TEACHING})`,
      'Защитный слой': '50 мм',
    },
  })
  const beamSet = new RebarSet()
  for (const line of f.beamLines)
    cage(beamSet, line, f.beamUnder, 0, {
      main: 16,
      perFace: f.beamWidth >= 0.5 ? 4 : 3,
      stirrup: 8,
      spacing: 0.25,
      cover,
    })
  add({
    ...rebar,
    id: 'rebar.foundation-beams',
    ru: `Каркасы: ${TYPE_TEXT[f.type].beams.toLowerCase()}`,
    en: 'Foundation beam cages',
    description:
      'Продольные стержни работают на изгиб, хомуты держат их и не дают бетону срезаться у колонн.',
    geometry: beamSet.primitives,
    takeoff: beamSet.takeoff(f.beamLines.reduce((s, b) => s + (b.u1 - b.u0) * (b.v1 - b.v0), 0)),
    facts: { ...beamSet.facts(), Стержни: `Ø16, хомуты Ø8 шаг 250 мм (${TEACHING})` },
  })
  const starters = new RebarSet()
  for (const c of columns) {
    const pad = f.pads.find((p) => p.columnId === c.id)
    const foot = (pad ? pad.under : f.beamUnder) + cover + 0.05
    // Feet turn towards the middle of the house, so they stay inside the concrete.
    const turn = c.x < L / 2 ? 0.25 : -0.25
    for (const [dx, dz] of [
      [-1, -1],
      [0, -1],
      [1, -1],
      [1, 0],
      [1, 1],
      [0, 1],
      [-1, 1],
      [-1, 0],
    ] as const) {
      const [x, z] = [c.x + dx * 0.08, c.z + dz * 0.08]
      starters.bar(16, v3(x + turn, foot, z), v3(x, foot, z), v3(x, 0.8, z))
    }
  }
  add({
    ...rebar,
    id: 'rebar.starters',
    ru: 'Выпуски под колонны',
    en: 'Column starter bars',
    description:
      'Стержни торчат из фундамента, чтобы связать его с колоннами. Забытый выпуск потом сверлят и вклеивают.',
    geometry: starters.primitives,
    takeoff: starters.takeoff(columns.length * SIZE.column ** 2),
    facts: { ...starters.facts(), Выпуск: `0,80 м над плитой, 8 Ø16 на колонну (${TEACHING})` },
  })

  // Bonding: steel of the foundation gets the same potential as the earthing bar.
  const y = f.beamUnder + 0.14
  const e = 0.2
  const [bx, bz] = [1.05, W - 0.32]
  const loop = 2 * (L + W - 4 * e)
  const lead = Math.abs(W - e - bz) + (0.35 - y)
  add({
    id: 'earthing.bonding',
    kind: 'cable',
    layer: 'electrical',
    ru: 'Уравнивание потенциалов в фундаменте',
    en: 'Foundation equipotential bonding',
    material: 'earthing-conductor',
    description:
      'Проводник соединяет арматуру с заземляющей шиной: при аварии на металле дома не появится опасной разницы напряжений. После бетонирования добавить его нельзя.',
    geometry: [
      tube([v3(e, y, e), v3(L - e, y, e), v3(L - e, y, W - e), v3(e, y, W - e), v3(e, y, e)], 0.007),
      tube([v3(bx, y, W - e), v3(bx, y, bz), v3(bx, 0.35, bz)], 0.007),
    ],
    addedBy: 'fnd.earthing',
    takeoff: pair('earthing-conductor', 'work-earthing', loop + lead, 'контур в бетоне + вывод к шине', {
      Контур: [loop, 'м'],
      Вывод: [lead, 'м'],
    }),
    facts: { Длина: `${n(loop + lead, 1)} м`, Важно: 'сам заземлитель — кольцо в грунте' },
  })
}

function buildConcrete(ctx: BuildContext, f: FoundationLayout): void {
  const { add, plan } = ctx
  const { length: L, width: W } = plan
  const text = TYPE_TEXT[f.type]
  const raft = f.type === 'raft'
  const t = f.slabThickness
  add({
    id: 'foundation.slab',
    kind: 'concrete-slab',
    layer: 'foundation',
    ru: raft ? 'Фундаментная плита' : 'Плита пола по грунту',
    en: raft ? 'Raft slab' : 'Ground slab',
    material: 'ready-mix-concrete',
    description: raft
      ? text.why
      : 'Плита держит пол и лежит на подготовке. Вес каркаса идёт не через неё, а через фундамент под осями.',
    geometry: [box(0, -t, 0, L, 0, W)],
    addedBy: 'fnd.pour',
    takeoff: concrete(L * W * t, 'длина × ширина × толщина', {
      Длина: [L, 'м'],
      Ширина: [W, 'м'],
      Толщина: [t, 'м'],
    }),
    facts: {
      Тип: text.ru,
      Размер: `${n(L)} × ${n(W)} × ${n(t)} м`,
      Объём: `${n(L * W * t, 1)} м³`,
      Размеры: TEACHING,
    },
  })
  const depth = -t - f.beamUnder
  const area = f.beamRects.reduce((s, r) => s + rectArea(r), 0)
  add({
    id: 'foundation.beams',
    kind: 'foundation',
    layer: 'foundation',
    ru: text.beams,
    en: text.en,
    material: 'ready-mix-concrete',
    description: text.why,
    geometry: f.beamRects.map((r) => slab(r, f.beamUnder, -t)),
    addedBy: 'fnd.pour',
    takeoff: concrete(area * depth, 'площадь в плане × высота ниже плиты', {
      'Площадь в плане': [area, 'м²'],
      Высота: [depth, 'м'],
    }),
    facts: {
      Ширина: `${n(f.beamWidth)} м`,
      'Низ бетона': `${n(f.beamUnder)} м`,
      Объём: `${n(area * depth, 1)} м³`,
      Размеры: TEACHING,
    },
  })
  // The sheet goes around the starter bars.
  const columnArea = plan.columns.length * SIZE.column ** 2
  add({
    id: 'foundation.curing',
    kind: 'membrane',
    layer: 'foundation',
    ru: 'Влажное укрытие плиты',
    en: 'Curing cover',
    material: 'pe-membrane',
    description:
      'Плёнка и полив не дают бетону высохнуть раньше, чем он наберёт прочность. На жаре без ухода поверхность быстро трескается.',
    geometry: subtract(
      rect(0, 0, L, W),
      plan.columns.map((c) => c.rect),
    ).map((r) => slab(r, 0.002, 0.012)),
    addedBy: 'fnd.cure',
    removedBy: 'fnd.strip',
    takeoff: pair('pe-membrane', 'work-curing', L * W - columnArea, 'площадь плиты − места колонн', {
      Плита: [L * W, 'м²'],
      'Места колонн': [columnArea, 'м²'],
    }),
    facts: { Срок: 'около 7 дней, учебное значение' },
  })
}

function buildPads(ctx: BuildContext, f: FoundationLayout): void {
  const { padSide, padHeight, pedestal } = FOUNDATION_SIZES
  const count = f.pads.length
  const first = f.pads[0]!
  const height = f.beamUnder - first.top
  const volume = count * (padSide ** 2 * padHeight + pedestal ** 2 * height)
  ctx.add({
    id: 'foundation.pads',
    kind: 'foundation',
    layer: 'foundation',
    ru: 'Подушки под колонны',
    en: 'Pad footings',
    material: 'ready-mix-concrete',
    description:
      'Подушка расширяет опору колонны, чтобы давление на грунт стало меньше. На слабом грунте такой площади может не хватить.',
    geometry: f.pads.flatMap((p) => [slab(p.rect, p.under, p.top), slab(p.pedestal, p.top, f.beamUnder)]),
    addedBy: 'fnd.pour',
    takeoff: concrete(volume, 'количество × (сторона² × высота подушки + сторона² × высота подколонника)', {
      Количество: [count, 'шт'],
      'Сторона подушки': [padSide, 'м'],
      'Высота подушки': [padHeight, 'м'],
      'Сторона подколонника': [pedestal, 'м'],
      'Высота подколонника': [height, 'м'],
    }),
    facts: {
      Подушка: `${n(padSide)} × ${n(padSide)} × ${n(padHeight)} м`,
      'Низ бетона': `${n(first.under)} м`,
      Размеры: TEACHING,
    },
  })
  const fill = f.padFill.map((c) => slab(c.rect, c.y0, c.y1))
  ctx.add({
    id: 'foundation.pad-fill',
    kind: 'foundation',
    layer: 'foundation',
    ru: 'Засыпка над подушками',
    en: 'Fill above pads',
    material: 'crushed-stone',
    description:
      'Подушки бетонируют раньше, засыпают щебнем с уплотнением и только потом льют балки и плиту. В модели всё это одна операция.',
    geometry: fill,
    addedBy: 'fnd.pour',
    takeoff: pair(
      'crushed-stone',
      'work-backfill',
      volumeOf(fill),
      'объём над подушками − подколонники − балки',
      { Объём: [volumeOf(fill), 'м³'] },
    ),
  })
  const set = new RebarSet()
  for (const p of f.pads) mesh(set, p.rect, p.under + 0.05, 12, 0.15, 0.05)
  ctx.add({
    id: 'rebar.pads',
    kind: 'rebar',
    layer: 'rebar',
    ru: 'Сетки подушек',
    en: 'Pad footing meshes',
    material: 'rebar-b500',
    description: 'Подушка изгибается под колонной, как консоль: растянут её низ, там и лежит сетка.',
    geometry: set.primitives,
    addedBy: 'fnd.rebar',
    takeoff: set.takeoff(count * padSide ** 2),
    facts: { ...set.facts(), Сетка: `Ø12 шаг 150 мм (${TEACHING})` },
  })
}

function buildPiles(ctx: BuildContext, f: FoundationLayout): void {
  const { pileLength: length, pileRadius: r } = FOUNDATION_SIZES
  const count = f.piles.length
  ctx.add({
    id: 'foundation.piles',
    kind: 'foundation',
    layer: 'foundation',
    ru: 'Буронабивные сваи',
    en: 'Bored piles',
    material: 'ready-mix-concrete',
    description:
      'Сваи проходят слабый слой и передают вес глубже. Их бурят до подготовки, поэтому они появляются раньше плиты.',
    geometry: f.piles.map((p) => cyl(v3(p.x, p.bottom, p.z), v3(p.x, p.top, p.z), r)),
    addedBy: 'fnd.gravel',
    takeoff: [
      ...concrete(count * Math.PI * r * r * length, 'количество × π × r² × длина', {
        Количество: [count, 'шт'],
        Радиус: [r, 'м'],
        Длина: [length, 'м'],
      }),
      work('work-pile', count * length, 'количество × длина', {
        Количество: [count, 'шт'],
        Длина: [length, 'м'],
      }),
      equipment('eq-piling-rig', count / 5, 'количество ÷ выработка', {
        Количество: [count, 'шт'],
        Выработка: [5, 'шт/день'],
      }),
    ],
    facts: {
      Диаметр: '400 мм',
      Длина: `${n(length)} м (${TEACHING})`,
      'Грунт из скважин': 'в вывоз не включён',
    },
  })
  const set = new RebarSet()
  for (const p of f.piles) {
    for (let i = 0; i < 6; i++) {
      const x = p.x + 0.13 * Math.cos((i * Math.PI) / 3)
      const z = p.z + 0.13 * Math.sin((i * Math.PI) / 3)
      set.bar(14, v3(x, p.bottom + 0.1, z), v3(x, p.top + 0.4, z))
    }
  }
  ctx.add({
    id: 'rebar.piles',
    kind: 'rebar',
    layer: 'rebar',
    ru: 'Каркасы свай',
    en: 'Pile cages',
    material: 'rebar-b500',
    description: 'Каркас связывает сваю с ростверком и держит изгиб, например при землетрясении.',
    geometry: set.primitives,
    addedBy: 'fnd.gravel',
    takeoff: set.takeoff(count * Math.PI * r * r),
    facts: {
      ...set.facts(),
      Стержни: `6 Ø14 на сваю (${TEACHING})`,
      'Не показано': 'спираль каркаса, в массу не входит',
    },
  })
}

function buildSideProtection(ctx: BuildContext, f: FoundationLayout): void {
  const { add, plan } = ctx
  const { length: L, width: W } = plan
  const ring = (d0: number, d1: number): Primitive[] => [
    box(-d1, f.beamUnder, -d1, L + d1, 0, -d0),
    box(-d1, f.beamUnder, W + d0, L + d1, 0, W + d1),
    box(-d1, f.beamUnder, -d0, -d0, 0, W + d0),
    box(L + d0, f.beamUnder, -d0, L + d1, 0, W + d0),
  ]
  const perimeter = 2 * (L + W)
  const height = -f.beamUnder
  const area = perimeter * height
  const inputs: Inputs = { Периметр: [perimeter, 'м'], Высота: [height, 'м'] }
  const wp = 0.005
  const ti = SIZE.plinthInsulation
  add({
    id: 'plinth.waterproofing',
    kind: 'membrane',
    layer: 'waterproofing',
    ru: 'Гидроизоляция боковых граней',
    en: 'Side waterproofing',
    material: 'bitumen-membrane',
    description:
      'Битумный слой закрывает торец бетона от влажной засыпки. Его соединяют с мембраной под плитой, иначе вода найдёт шов.',
    geometry: ring(0, wp),
    addedBy: 'ug.waterproof',
    takeoff: [
      material('bitumen-membrane', area, 'периметр × высота', inputs),
      byRate('bitumen-primer', area, CONSUMPTION.bitumenPrimerPerM2, 'Площадь'),
      work('work-waterproofing', area, 'периметр × высота', inputs),
    ],
    facts: { Площадь: `${n(area, 1)} м²` },
  })
  add({
    id: 'plinth.insulation',
    kind: 'insulation',
    layer: 'insulation',
    ru: 'Утеплитель цоколя',
    en: 'Plinth insulation',
    material: 'xps',
    description:
      'Экструдированный пенополистирол почти не впитывает воду, поэтому подходит для грунта. Он закрывает холодный край плиты и бережёт гидроизоляцию.',
    geometry: ring(wp, wp + ti),
    addedBy: 'ug.insulate',
    takeoff: [
      material('xps', area * ti, 'периметр × высота × толщина', { ...inputs, Толщина: [ti, 'м'] }),
      byRate('etics-adhesive', area, CONSUMPTION.eticsAdhesivePerM2 / 2, 'Площадь'),
      work('work-insulation', area, 'периметр × высота', inputs),
    ],
    facts: { Толщина: `${n(ti)} м` },
  })
}
