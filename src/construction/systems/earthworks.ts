import type { SoilLayer, SoilType } from '@/domain/environment'
import type { Primitive } from '@/domain/geometry'
import { formatNumber as n } from '@/utils/units'
import type { BuildContext } from '../context'
import type { FoundationLayout } from '../elements/foundation-layout'
import { grow, rect, rectArea } from '../elements/rects'
import { box, cyl, slab, tube, v3, volumeOf } from '../elements/shapes'
import { equipment, material, pair, work } from '../elements/takeoff'
import {
  blanket,
  FILL_LOOK,
  fillBody,
  PLOT_RECT,
  POOL,
  poolRect,
  soilBodies,
  soilLook,
  type EarthVolumes,
  type Terrain,
} from '../elements/terrain'
import { SIZE } from '../params'
import { soilDepth } from './site'

export function buildEarthworks(
  ctx: BuildContext,
  terrain: Terrain,
  foundation: FoundationLayout,
  earth: EarthVolumes,
): void {
  buildTopsoil(ctx, terrain)
  buildSetOut(ctx, terrain)
  buildPit(ctx, terrain, foundation, earth)
  buildPitWater(ctx, foundation)
  buildRingElectrode(ctx, foundation)
  buildBackfill(ctx, foundation)
}

function buildTopsoil(ctx: BuildContext, terrain: Terrain): void {
  const area = rectArea(terrain.zone)
  const volume = area * terrain.strip
  ctx.add({
    id: 'terrain.topsoil-rest',
    kind: 'terrain',
    layer: 'terrain',
    ru: 'Нетронутый растительный слой',
    en: 'Remaining topsoil',
    description: 'Вне зоны работ верхний слой оставляют: техника не должна уплотнять будущий сад.',
    geometry: blanket(terrain, PLOT_RECT, [terrain.zone], terrain.natural, terrain.bare),
    addedBy: 'earth.topsoil',
  })
  const [x, z, r] = [-4.9, 14.6, 2.2]
  const y = terrain.natural(x, z - r)
  ctx.add({
    id: 'earth.topsoil-heap',
    kind: 'excavation',
    layer: 'earthworks',
    ru: 'Отвал растительного грунта',
    en: 'Topsoil heap',
    description:
      'Плодородный слой хранят отдельно и возвращают в сад. Под дом его класть нельзя: он проседает.',
    geometry: [cyl(v3(x, y, z), v3(x, y + 1.7, z), r, 0.5)],
    addedBy: 'earth.topsoil',
    removedBy: 'land.planting',
    takeoff: [
      work('work-topsoil', volume, 'площадь зоны работ × толщина слоя', {
        Площадь: [area, 'м²'],
        Толщина: [terrain.strip, 'м'],
      }),
      equipment('eq-excavator', volume / 25, 'объём ÷ производительность', {
        Объём: [volume, 'м³'],
        Производительность: [25, 'м³/ч'],
      }),
    ],
    facts: {
      'Толщина слоя': `${n(terrain.strip)} м`,
      'Снято грунта': `${n(volume, 1)} м³`,
      Схема: 'отвал показан условно, меньше настоящего',
    },
  })
}

function buildSetOut(ctx: BuildContext, terrain: Terrain): void {
  const { plan, levels } = ctx
  const { length: L, width: W, axesX, axesZ } = plan
  const d = 1.4
  const geometry: Primitive[] = []
  const heightAt = (x: number, z: number) => Math.max(0.15, terrain.natural(x, z) + 0.45)
  const post = (x: number, z: number, y: number) =>
    geometry.push(
      box(x - 0.03, Math.min(terrain.natural(x, z), levels.platform) - 0.3, z - 0.03, x + 0.03, y, z + 0.03),
    )
  for (const x of axesX) {
    for (const z of [-d, W + d]) {
      const y = heightAt(x, z)
      post(x - 0.55, z, y)
      post(x + 0.55, z, y)
      geometry.push(box(x - 0.6, y - 0.13, z + 0.03, x + 0.6, y, z + 0.055))
    }
  }
  for (const z of axesZ) {
    for (const x of [-d, L + d]) {
      const y = heightAt(x, z + 0.55)
      post(x, z - 0.55, y)
      post(x, z + 0.55, y)
      geometry.push(box(x + 0.03, y - 0.13, z - 0.6, x + 0.055, y, z + 0.6))
    }
  }
  ctx.add({
    id: 'setout.boards',
    kind: 'set-out',
    layer: 'site',
    ru: 'Обноска',
    en: 'Batter boards',
    description:
      'Доски вне котлована хранят положение осей. Если вбить колышки в самом котловане, экскаватор их снесёт.',
    geometry,
    addedBy: 'earth.setout',
    removedBy: 'fnd.pour',
    takeoff: [work('work-setting-out', 1, 'вынос всех осей и отметки ±0,000', { Комплект: [1, 'компл.'] })],
    facts: {
      'Отступ от крайних осей': `${n(d + SIZE.column / 2)} м`,
      Осей: String(axesX.length + axesZ.length),
    },
  })
  ctx.add({
    id: 'setout.axes',
    kind: 'set-out',
    layer: 'site',
    ru: 'Шнуры по осям',
    en: 'Axis strings',
    description: 'Пересечения шнуров показывают центры колонн. Диагонали прямоугольника должны быть равны.',
    geometry: [
      ...axesX.map((x) =>
        cyl(v3(x, heightAt(x, -d) + 0.01, -d), v3(x, heightAt(x, W + d) + 0.01, W + d), 0.004),
      ),
      ...axesZ.map((z) =>
        cyl(v3(-d, heightAt(-d, z + 0.55) + 0.02, z), v3(L + d, heightAt(L + d, z + 0.55) + 0.02, z), 0.004),
      ),
    ],
    addedBy: 'earth.setout',
    removedBy: 'fnd.pour',
    facts: { 'Диагональ по осям': `${n(Math.hypot(axesX[3]! - axesX[0]!, axesZ[2]! - axesZ[0]!), 3)} м` },
  })
}

function buildPit(
  ctx: BuildContext,
  terrain: Terrain,
  foundation: FoundationLayout,
  earth: EarthVolumes,
): void {
  const { add, env, levels, params } = ctx
  const depth = soilDepth(ctx, terrain, foundation)
  const pit = foundation.soilLevels
  for (const body of soilBodies(env.soil.layers, depth, terrain, pit)) {
    add({
      id: `earth.soil.${body.index + 1}`,
      kind: 'soil-layer',
      layer: 'soil',
      ru: body.layer.name.ru,
      en: body.layer.name.en,
      description:
        'Грунт после планировки и выемки. Дно котлована принимают до бетона: рыхлое место потом даст осадку.',
      geometry: body.geometry,
      addedBy: 'earth.excavate',
      ...(params.pool ? { removedBy: 'land.pool' as const } : {}),
      look: soilLook(body.layer),
      facts: { Профиль: env.soil.name.ru },
    })
  }
  if (params.pool) {
    for (const body of soilBodies(env.soil.layers, depth, terrain, [...pit, poolPit(ctx)])) {
      add({
        id: `earth.soil-pool.${body.index + 1}`,
        kind: 'soil-layer',
        layer: 'soil',
        ru: body.layer.name.ru,
        en: body.layer.name.en,
        description: 'Грунт с выемкой под чашу бассейна.',
        geometry: body.geometry,
        addedBy: 'land.pool',
        look: soilLook(body.layer),
        facts: { Профиль: env.soil.name.ru },
      })
    }
  }

  const total = earth.pit + earth.cut
  const back = volumeOf(backfillBoxes(foundation, levels.platform))
  // Local mineral soil is used first, the rest is bought. Weak, dirty and swelling soils do not go under a house.
  const top = soilUnderTopsoil(env.soil.layers, terrain.strip)
  const own = UNFIT_FILL.has(top) ? 0 : Math.min(earth.fill, Math.max(0, total - back))
  const removed = Math.max(0, total - back - own)
  buildFill(ctx, terrain, foundation, earth.fill, own)
  add({
    id: 'earth.pit',
    kind: 'excavation',
    layer: 'earthworks',
    ru: 'Котлован и траншеи',
    en: 'Excavation pit',
    description:
      'Выемка до прочного грунта под подготовку и бетон. Рыхлое или неровное дно приводит к неравномерной осадке.',
    geometry: pit.map((r) => slab(r.rect, r.under - 0.01, r.under)),
    addedBy: 'earth.excavate',
    takeoff: [
      work('work-excavation', total, 'Σ площадь части котлована × глубина + срезка склона', {
        'Котлован и траншеи': [earth.pit, 'м³'],
        'Срезка склона': [earth.cut, 'м³'],
      }),
      work(
        'work-soil-removal',
        removed,
        'выемка − обратная засыпка − местный грунт в подсыпке, не меньше 0',
        {
          Выемка: [total, 'м³'],
          'Обратная засыпка': [back, 'м³'],
          'Местный грунт в подсыпке': [own, 'м³'],
        },
      ),
      equipment('eq-excavator', total / 20, 'объём ÷ производительность', {
        Объём: [total, 'м³'],
        Производительность: [20, 'м³/ч'],
      }),
      equipment('eq-truck', removed / 10, 'объём вывоза ÷ производительность', {
        Объём: [removed, 'м³'],
        Производительность: [10, 'м³/ч'],
      }),
    ],
    facts: {
      'Глубина от площадки': `${n(levels.platform - Math.min(...pit.map((r) => r.under)))} м`,
      Объём: `${n(total, 1)} м³ в плотном теле, без разрыхления`,
      'Подсыпка площадки': `${n(earth.fill, 1)} м³`,
    },
  })
  const [x, z, r] = [20, -5.4, 2.1]
  const y = terrain.natural(x, z - r)
  add({
    id: 'earth.spoil-heap',
    kind: 'excavation',
    layer: 'earthworks',
    ru: 'Отвал грунта для засыпки',
    en: 'Spoil heap',
    description:
      'Часть вынутого грунта оставляют для обратной засыпки. Отвал держат дальше от бровки, чтобы стенка не обрушилась.',
    geometry: [cyl(v3(x, y, z), v3(x, y + 1.9, z), r, 0.4)],
    addedBy: 'earth.excavate',
    removedBy: 'ug.backfill',
    facts: { 'Нужно для засыпки': `${n(back, 1)} м³`, Схема: 'отвал показан условно' },
  })
}

function buildPitWater(ctx: BuildContext, foundation: FoundationLayout): void {
  const { add, levels, adjustments } = ctx
  const { pit: p, ringLevel } = foundation
  const x = p.u1 - 0.3
  const z = p.v0 + 0.3
  const top = levels.platform + 0.06
  add({
    id: 'earth.sump',
    kind: 'site-object',
    layer: 'earthworks',
    ru: 'Приямок с насосом',
    en: 'Sump and pump',
    description:
      'Собирает дождевую воду из котлована. Раскисшее дно теряет прочность, и его приходится снимать заново.',
    geometry: [
      box(x - 0.22, ringLevel, z - 0.22, x + 0.22, ringLevel + 0.08, z + 0.22),
      cyl(v3(x, ringLevel + 0.08, z), v3(x, ringLevel + 0.4, z), 0.1),
      tube(
        [
          v3(x, ringLevel + 0.4, z),
          v3(x, top + 0.2, z),
          v3(p.u1 + 0.6, top, z - 0.5),
          v3(p.u1 + 1.3, top, z - 1.4),
        ],
        0.03,
      ),
    ],
    addedBy: 'earth.drainage',
    removedBy: 'ug.backfill',
    takeoff: [work('work-drainage', 3, 'длина временного водоотвода', { Длина: [3, 'м'] })],
  })
  if (!adjustments.drainage) return
  const ring = grow(p, -0.3)
  const y = ringLevel + 0.08
  const loop = [
    v3(ring.u0, y + 0.06, ring.v1),
    v3(ring.u1, y + 0.03, ring.v1),
    v3(ring.u1, y, ring.v0 + 0.6),
    v3(ring.u1 - 0.6, y, ring.v0),
    v3(ring.u0, y + 0.03, ring.v0),
    v3(ring.u0, y + 0.06, ring.v1 - 0.12),
  ]
  const length = 2 * (ring.u1 - ring.u0 + ring.v1 - ring.v0)
  add({
    id: 'earth.drain-pipe',
    kind: 'pipe',
    layer: 'earthworks',
    ru: 'Кольцевой дренаж',
    en: 'Perimeter drain',
    material: 'drainage-pipe',
    description:
      'Труба с отверстиями в геотекстиле отводит воду от фундамента. Без неё в плотном грунте вода стоит у стен.',
    geometry: [tube(loop, 0.05)],
    addedBy: 'earth.drainage',
    takeoff: [
      material('drainage-pipe', length, '2 × (длина кольца + ширина кольца)', {
        Длина: [ring.u1 - ring.u0, 'м'],
        Ширина: [ring.v1 - ring.v0, 'м'],
      }),
      material('geotextile', length * 1.2, 'длина трубы × ширина обёртки', {
        Длина: [length, 'м'],
        Ширина: [1.2, 'м'],
      }),
      work('work-drainage', length, 'длина трубы', { Длина: [length, 'м'] }),
    ],
    facts: { Диаметр: '100 мм', Длина: `${n(length, 1)} м`, Выпуск: 'условно не показан' },
  })
}

/** Lead of the ring electrode: outside corner of the technical room, on the way to the main earthing bar. */
export const EARTH_LEAD_X = 0.75

function buildRingElectrode(ctx: BuildContext, foundation: FoundationLayout): void {
  const W = ctx.plan.width
  const r = grow(foundation.pit, -0.12)
  const y = foundation.ringLevel + 0.02
  const x = EARTH_LEAD_X
  const ring = 2 * (r.u1 - r.u0 + r.v1 - r.v0)
  const zUp = W + 0.3
  const lead = r.v1 - zUp + (0.35 - y) + (zUp - (W - 0.32))
  ctx.add({
    id: 'earthing.ring',
    kind: 'cable',
    layer: 'electrical',
    ru: 'Кольцевой заземлитель',
    en: 'Ring earth electrode',
    material: 'earthing-conductor',
    description:
      'Голый проводник лежит прямо в грунте и отводит опасный ток в землю. В бетоне за мембраной он работал бы плохо.',
    geometry: [
      tube(
        [v3(r.u0, y, r.v0), v3(r.u1, y, r.v0), v3(r.u1, y, r.v1), v3(r.u0, y, r.v1), v3(r.u0, y, r.v0)],
        0.008,
      ),
      tube([v3(x, y, r.v1), v3(x, y, zUp), v3(x, 0.35, zUp), v3(x, 0.35, W - 0.32)], 0.008),
    ],
    addedBy: 'earth.ring-electrode',
    takeoff: pair('earthing-conductor', 'work-earthing', ring + lead, 'периметр кольца + вывод в дом', {
      Кольцо: [ring, 'м'],
      Вывод: [lead, 'м'],
    }),
    facts: { Длина: `${n(ring + lead, 1)} м`, Вывод: 'в техническое помещение, к главной заземляющей шине' },
  })
}

/** Soils that must not be reused as fill under the house. */
const UNFIT_FILL: ReadonlySet<SoilType> = new Set(['organic', 'fill', 'soft-saturated', 'expansive-clay'])

function soilUnderTopsoil(layers: SoilLayer[], strip: number): SoilType {
  let bottom = 0
  return layers.find((layer) => (bottom += layer.thickness) > strip + 1e-6)!.soil
}

function buildFill(
  ctx: BuildContext,
  terrain: Terrain,
  foundation: FoundationLayout,
  volume: number,
  own: number,
): void {
  const pit = foundation.soilLevels
  const geometry = fillBody(terrain, pit)
  if (volume < 0.01 || !geometry.length) return
  const base = {
    kind: 'soil-layer',
    layer: 'soil',
    ru: 'Подсыпка из минерального грунта',
    en: 'Mineral fill',
    look: FILL_LOOK,
  } as const
  const bought = volume - own
  ctx.add({
    ...base,
    id: 'earth.platform-fill',
    description:
      'Заменяет снятую почву и выравнивает площадку. Его кладут слоями и уплотняют: органика под домом сгниёт и осядет.',
    geometry,
    addedBy: 'earth.excavate',
    ...(ctx.params.pool ? { removedBy: 'land.pool' as const } : {}),
    takeoff: [
      ...(bought > 0.01
        ? [
            material('crushed-stone', bought, 'объём подсыпки − местный грунт', {
              Подсыпка: [volume, 'м³'],
              'Местный грунт': [own, 'м³'],
            }),
          ]
        : []),
      work('work-backfill', volume, 'Σ площадь × высота от снятой почвы до площадки, без котлована', {
        Объём: [volume, 'м³'],
      }),
      equipment('eq-plate-compactor', volume / 12, 'объём ÷ выработка', {
        Объём: [volume, 'м³'],
        Выработка: [12, 'м³/день'],
      }),
    ],
    facts: {
      Объём: `${n(volume, 1)} м³`,
      'Из местного грунта': `${n(own, 1)} м³`,
      Привозной: `${n(bought, 1)} м³ щебня`,
    },
  })
  if (!ctx.params.pool) return
  ctx.add({
    ...base,
    id: 'earth.fill-pool',
    description: 'Та же подсыпка с выемкой под чашу бассейна.',
    geometry: fillBody(terrain, [...pit, poolPit(ctx)]),
    addedBy: 'land.pool',
  })
}

const poolPit = (ctx: BuildContext) => ({
  rect: poolRect(),
  under: ctx.levels.ground - POOL.depth - POOL.wall,
})

/** Working strip minus the layers on the foundation sides. */
function backfillBoxes(foundation: FoundationLayout, top: number) {
  const { pit: p, ringLevel } = foundation
  const h = grow(p, -(SIZE.pitMargin - 0.005 - SIZE.plinthInsulation))
  return [
    rect(p.u0, p.v0, p.u1, h.v0),
    rect(p.u0, h.v1, p.u1, p.v1),
    rect(p.u0, h.v0, h.u0, h.v1),
    rect(h.u1, h.v0, p.u1, h.v1),
  ].map((r) => slab(r, ringLevel, top))
}

function buildBackfill(ctx: BuildContext, foundation: FoundationLayout): void {
  const top = ctx.levels.platform
  const geometry = backfillBoxes(foundation, top)
  const volume = volumeOf(geometry)
  const height = top - foundation.ringLevel
  const area = volume / height
  // Pads rise above the bottom of the strip only inside their own fill, so nothing is subtracted here.
  ctx.add({
    id: 'earth.backfill',
    kind: 'excavation',
    layer: 'earthworks',
    ru: 'Обратная засыпка',
    en: 'Backfill',
    description:
      'Грунт возвращают в пазухи слоями с уплотнением. Рыхлая засыпка осядет вместе с отмосткой и трубами.',
    geometry,
    addedBy: 'ug.backfill',
    takeoff: [
      work('work-backfill', volume, 'площадь пазух × высота', {
        'Площадь пазух': [area, 'м²'],
        Высота: [height, 'м'],
      }),
      equipment('eq-plate-compactor', area / 60, 'площадь пазух ÷ выработка', {
        Площадь: [area, 'м²'],
        Выработка: [60, 'м²/день'],
      }),
    ],
    facts: { Объём: `${n(volume, 1)} м³`, Слои: 'по 0,2 м, учебное значение' },
  })
}
