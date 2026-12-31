import type { BoxPrimitive } from '@/domain/geometry'
import type { MaterialId } from '@/catalog/ids'
import { CONSUMPTION } from '@/catalog/units'
import { formatNumber as n } from '@/utils/units'
import type { BuildContext } from '../context'
import { rect, rectArea, subtract } from '../elements/rects'
import { box, faceArea } from '../elements/shapes'
import { byRate, material, work } from '../elements/takeoff'
import { externalOpenings, facingBox } from '../plan'
import { FRAME } from './openings'

/** One layer on all four facades, from depth d0 to d1 outside the masonry. Corners belong to south and north. */
function skin(ctx: BuildContext, d0: number, d1: number): BoxPrimitive[] {
  const top = ctx.levels.parapetTop
  return ctx.plan.walls.flatMap((wall) => {
    const extra = wall.axis === 'x' ? d1 : d0
    return subtract(
      rect(-extra, 0, wall.length + extra, top),
      wall.openings.map((o) => rect(o.u0, o.y0, o.u1, o.y1)),
    ).map((r) => facingBox(wall, r.u0, r.u1, r.v0, r.v1, -d1, -d0))
  })
}

export function buildFacade(ctx: BuildContext): void {
  const { add, plan, levels, params, facade: f } = ctx
  const { length: L, width: W } = plan
  const openings = externalOpenings(plan).reduce(
    (s, { opening: o }) => s + rectArea(rect(o.u0, o.y0, o.u1, o.y1)),
    0,
  )
  // One area for all layers: the gross size of the frame. Corners outside it are part of the waste.
  const gross = 2 * (L + W) * levels.parapetTop
  const area = gross - openings
  const formula = 'периметр каркаса × высота до верха парапета − проёмы'
  const inputs: { [k: string]: [number, string] } = {
    Периметр: [2 * (L + W), 'м'],
    Высота: [levels.parapetTop, 'м'],
    Проёмы: [openings, 'м²'],
  }

  if (f.insulated) {
    const id: MaterialId = params.wallInsulation
    add({
      id: 'facade.insulation',
      kind: 'insulation',
      layer: 'insulation',
      ru: 'Утеплитель фасада',
      en: 'Facade insulation',
      material: id,
      description:
        'Сплошная тёплая оболочка снаружи закрывает и блоки, и холодные бетонные колонны. Поэтому зимой у колонн не мокнут углы.',
      geometry: skin(ctx, 0, f.first),
      addedBy: 'fac.insulation',
      takeoff: [
        material(id, area * f.first, `(${formula}) × толщина`, { ...inputs, Толщина: [f.first, 'м'] }),
        byRate('etics-adhesive', area, CONSUMPTION.eticsAdhesivePerM2 / 2, 'Площадь фасада'),
        work('work-insulation', area, formula, inputs),
      ],
      facts: { Толщина: `${n(f.first)} м`, Площадь: `${n(area, 1)} м²`, Дюбели: 'отдельно не посчитаны' },
    })
  } else {
    add({
      id: 'facade.levelling',
      kind: 'facade-layer',
      layer: 'facade',
      ru: 'Выравнивающая штукатурка фасада',
      en: 'Levelling render',
      material: 'cement-plaster',
      description:
        'Этот вариант фасада без утеплителя: цемент только выравнивает стену. Дому понадобится больше энергии зимой и летом.',
      geometry: skin(ctx, 0, f.first),
      addedBy: 'fac.insulation',
      takeoff: [
        byRate('cement-plaster', area, CONSUMPTION.cementPlasterPerM2Mm * f.first * 1000, 'Площадь фасада'),
        work('work-plaster', area, formula, inputs),
      ],
      facts: { Толщина: `${n(f.first * 1000, 0)} мм`, Утеплитель: 'нет' },
    })
  }
  add({
    id: 'facade.basecoat',
    kind: 'facade-layer',
    layer: 'facade',
    ru: 'Армирующий слой с сеткой',
    en: 'Reinforced base coat',
    material: 'etics-adhesive',
    description:
      'Клей с утопленной сеткой держит удары и перепады температуры. Без сетки по фасаду быстро пойдут трещины.',
    geometry: skin(ctx, f.first, f.first + f.base),
    addedBy: 'fac.basecoat',
    takeoff: [
      byRate('etics-adhesive', area, CONSUMPTION.eticsAdhesivePerM2 / 2, 'Площадь фасада'),
      byRate('fibreglass-mesh', area, CONSUMPTION.meshPerM2, 'Площадь фасада'),
      work('work-plaster', area, formula, inputs),
    ],
    facts: { Толщина: `${n(f.base * 1000, 0)} мм` },
  })
  // Outer reveals and sills belong to the finish coat.
  const s = 0.012
  const reveals = externalOpenings(plan).flatMap(({ wall, opening: o }) => {
    const y0 = o.y0 === 0 ? FRAME.threshold : o.y0
    const [d0, d1] = [-f.total, FRAME.from]
    return [
      facingBox(wall, o.u0, o.u0 + s, y0 + s, o.y1, d0, d1),
      facingBox(wall, o.u1 - s, o.u1, y0 + s, o.y1, d0, d1),
      facingBox(wall, o.u0 + s, o.u1 - s, o.y1 - s, o.y1, d0, d1),
      facingBox(wall, o.u0, o.u1, y0, y0 + s, d0 - 0.03, d1),
    ]
  })
  const revealArea = faceArea(reveals)
  const total = area + revealArea
  add({
    id: 'facade.finish',
    kind: 'facade-layer',
    layer: 'facade',
    ru: 'Декоративная штукатурка',
    en: 'Finish render',
    material: 'facade-render',
    description:
      'Цветной слой защищает фасад от дождя и солнца. Светлый тон меньше греется, это важно на юге.',
    geometry: [...skin(ctx, f.first + f.base, f.total), ...reveals],
    addedBy: 'fac.finish',
    takeoff: [
      byRate(
        'facade-render',
        total,
        CONSUMPTION.facadeRenderPerM2Mm * f.finish * 1000,
        'Площадь фасада и откосов',
      ),
      work('work-facade', total, 'фасад без проёмов + откосы', {
        Фасад: [area, 'м²'],
        Откосы: [revealArea, 'м²'],
      }),
    ],
    facts: { Площадь: `${n(total, 1)} м²`, 'Общая толщина снаружи': `${n(f.total, 3)} м` },
  })
  const [p0, p1] = [f.plinth - 0.01, f.plinth]
  const y0 = levels.ground - 0.05
  const height = -y0
  add({
    id: 'facade.plinth',
    kind: 'facade-layer',
    layer: 'facade',
    ru: 'Отделка цоколя',
    en: 'Plinth render',
    material: 'facade-render',
    description: 'Плотный слой у земли защищает утеплитель цоколя от брызг, лопат и газонокосилки.',
    geometry: [
      box(-p1, y0, -p1, L + p1, 0, -p0),
      box(-p1, y0, W + p0, L + p1, 0, W + p1),
      box(-p1, y0, -p0, -p0, 0, W + p0),
      box(L + p0, y0, -p0, L + p1, 0, W + p0),
    ],
    addedBy: 'fac.finish',
    takeoff: [
      byRate('facade-render', 2 * (L + W) * height, CONSUMPTION.facadeRenderPerM2Mm * 10, 'Площадь цоколя'),
      work('work-facade', 2 * (L + W) * height, 'периметр × высота', {
        Периметр: [2 * (L + W), 'м'],
        Высота: [height, 'м'],
      }),
    ],
  })
}
