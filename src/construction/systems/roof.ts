import type { Primitive } from '@/domain/geometry'
import { CONSUMPTION } from '@/catalog/units'
import { formatNumber as n } from '@/utils/units'
import type { BuildContext } from '../context'
import { grow, rect, rectArea, type Rect } from '../elements/rects'
import { box, cyl, gridSolid, v3, volumeOf, type Surface } from '../elements/shapes'
import { byRate, equipment, material, pair, work } from '../elements/takeoff'
import { SIZE } from '../params'
import { masonry, WALL_BLOCK } from './walls'

const FALL = 0.015
const VAPOUR = 0.004
const GRAVEL = 0.05
/** Thickness of the parapet cap, m. */
export const COPING = 0.04

export interface RoofSurfaces {
  /** Inside the parapets. */
  inner: Rect
  drains: { x: number; z: number }[]
  /** Top of the screed to falls, insulation, waterproofing and gravel. */
  screed: Surface
  insulation: Surface
  membrane: Surface
  top: Surface
  membraneThickness: number
}

export function roofSurfaces(ctx: BuildContext): RoofSurfaces {
  const { plan, levels, params } = ctx
  const inner = grow(rect(0, 0, plan.length, plan.width), -SIZE.parapet)
  const mid = plan.width / 2
  const drains = [
    { x: inner.u0 + 0.35, z: mid },
    { x: inner.u1 - 0.35, z: mid },
  ]
  const membraneThickness = params.roofCover === 'bitumen' ? 0.01 : 0.005
  const screed: Surface = (x, z) =>
    levels.roofSlabTop + 0.03 + FALL * Math.min(...drains.map((d) => Math.hypot(x - d.x, z - d.z)))
  const insulation: Surface = (x, z) => screed(x, z) + VAPOUR + params.roofInsulationThickness
  const membrane: Surface = (x, z) => insulation(x, z) + membraneThickness
  return {
    inner,
    drains,
    screed,
    insulation,
    membrane,
    top: (x, z) => membrane(x, z) + GRAVEL,
    membraneThickness,
  }
}

export function buildRoof(ctx: BuildContext, s: RoofSurfaces): void {
  const { add, plan, levels, params } = ctx
  const { length: L, width: W } = plan
  const p = SIZE.parapet
  const y0 = levels.roofSlabTop
  const y1 = levels.parapetTop
  const area = rectArea(s.inner)
  const [nx, nz] = [20, 12]
  const layer = (top: Surface, bottom: Surface) => [gridSolid(s.inner, nx, nz, top, bottom)]
  const ringLength = 2 * (L + W) - 4 * p
  const block = WALL_BLOCK[params.wallBlock]

  add({
    id: 'parapet',
    kind: 'wall',
    layer: 'roof',
    ru: 'Парапет',
    en: 'Parapet',
    material: block.id,
    description:
      'Бортик по краю плоской крыши. К нему поднимают гидроизоляцию, иначе дождь уйдёт под ковёр у края.',
    geometry: [
      box(0, y0, 0, L, y1, p),
      box(0, y0, W - p, L, y1, W),
      box(0, y0, p, p, y1, W - p),
      box(L - p, y0, p, L, y1, W - p),
    ],
    addedBy: 'roof.parapet',
    takeoff: masonry(ctx, ringLength * (y1 - y0), p, 'длина по оси × высота', {
      Длина: [ringLength, 'м'],
      Высота: [y1 - y0, 'м'],
    }),
    facts: { Высота: `${n(y1 - y0)} м`, Толщина: `${n(p)} м` },
  })

  const falls = layer(s.screed, () => y0)
  const fallsVolume = volumeOf(falls)
  add({
    id: 'roof.falls',
    kind: 'roof-layer',
    layer: 'roof',
    ru: 'Стяжка с уклоном',
    en: 'Screed to falls',
    material: 'cement-screed',
    description:
      'Даже плоская крыша имеет уклон к воронкам. Без него стоят лужи, и любая мелкая щель начинает течь.',
    geometry: falls,
    addedBy: 'roof.falls',
    takeoff: [
      material('cement-screed', fallsVolume, 'площадь × средняя толщина', {
        Площадь: [area, 'м²'],
        'Средняя толщина': [fallsVolume / area, 'м'],
      }),
      work('work-roof-screed', area, 'длина × ширина между парапетами', {
        Длина: [L - 2 * p, 'м'],
        Ширина: [W - 2 * p, 'м'],
      }),
    ],
    facts: {
      Уклон: `${n(FALL * 100, 1)} % (учебное значение)`,
      'Средняя толщина': `${n(fallsVolume / area, 3)} м`,
    },
  })
  add({
    id: 'roof.drains',
    kind: 'device',
    layer: 'roof',
    ru: 'Кровельные воронки',
    en: 'Roof drains',
    material: 'roof-drain',
    description:
      'Самые низкие точки крыши. Вторая воронка помогает, если засорилась одна, но от затопления не гарантирует: пропускную способность и аварийный перелив рассчитывает проектировщик.',
    geometry: s.drains.flatMap((d) => {
      const y = s.top(d.x, d.z)
      return [
        cyl(v3(d.x, y0 + 0.002, d.z), v3(d.x, y, d.z), 0.05),
        cyl(v3(d.x, y, d.z), v3(d.x, y + 0.05, d.z), 0.11, 0.06),
      ]
    }),
    addedBy: 'roof.falls',
    takeoff: [material('roof-drain', 2, 'количество', { Количество: [2, 'шт'] })],
    facts: { 'Площадь на одну воронку': `${n(area / 2, 0)} м²`, Монтаж: 'работа учтена в кровельном ковре' },
  })
  add({
    id: 'roof.vapour',
    kind: 'membrane',
    layer: 'waterproofing',
    ru: 'Пароизоляция',
    en: 'Vapour barrier',
    material: 'vapour-barrier',
    description:
      'Не пускает влажный воздух комнат в утеплитель. Иначе зимой вода соберётся под холодным ковром.',
    geometry: layer((x, z) => s.screed(x, z) + VAPOUR, s.screed),
    addedBy: 'roof.vapour',
    takeoff: pair('vapour-barrier', 'work-membrane', area, 'площадь между парапетами', {
      Площадь: [area, 'м²'],
    }),
  })
  if (params.roofInsulationThickness > 0) {
    const t = params.roofInsulationThickness
    add({
      id: 'roof.insulation',
      kind: 'insulation',
      layer: 'insulation',
      ru: 'Утеплитель кровли',
      en: 'Roof insulation',
      material: 'xps',
      description:
        'Держит тепло зимой и прохладу летом: на Кипре крыша греется сильнее стен. Прочные плиты не мнутся под гравием.',
      geometry: layer(s.insulation, (x, z) => s.screed(x, z) + VAPOUR),
      addedBy: 'roof.insulation',
      takeoff: [
        material('xps', area * t, 'площадь × толщина', { Площадь: [area, 'м²'], Толщина: [t, 'м'] }),
        work('work-insulation', area, 'площадь между парапетами', { Площадь: [area, 'м²'] }),
      ],
      facts: { Толщина: `${n(t)} м` },
    })
  }

  const bitumen = params.roofCover === 'bitumen'
  const layers = bitumen ? 2 : 1
  const upstand = 0.3
  const i = s.inner
  const t = s.membraneThickness
  const high = Math.max(
    ...[
      [i.u0, i.v0],
      [L / 2, i.v0],
      [i.u1, i.v0],
    ].map(([x, z]) => s.membrane(x!, z!)),
  )
  const up = Math.min(high + upstand, y1 - 0.02)
  const strips: Primitive[] = [
    box(i.u0, high, i.v0, i.u1, up, i.v0 + t),
    box(i.u0, high, i.v1 - t, i.u1, up, i.v1),
    box(i.u0, high, i.v0 + t, i.u0 + t, up, i.v1 - t),
    box(i.u1 - t, high, i.v0 + t, i.u1, up, i.v1 - t),
  ]
  const innerPerimeter = 2 * (i.u1 - i.u0 + i.v1 - i.v0)
  const coverArea = area + innerPerimeter * upstand
  const inputs: { [k: string]: [number, string] } = {
    Площадь: [area, 'м²'],
    'Длина парапета': [innerPerimeter, 'м'],
    'Подъём на парапет': [upstand, 'м'],
  }
  add({
    id: 'roof.membrane',
    kind: 'roof-layer',
    layer: 'waterproofing',
    ru: 'Гидроизоляционный ковёр',
    en: 'Roof waterproofing',
    material: bitumen ? 'bitumen-membrane' : 'pvc-membrane',
    description: bitumen
      ? 'Два слоя битумного материала со смещёнными швами. Протекают обычно не поля, а примыкания: воронки, парапет, трубы.'
      : 'Один слой ПВХ-мембраны, швы сварены горячим воздухом. Ковёр тонкий, поэтому его берегут от проколов.',
    geometry: [...layer(s.membrane, s.insulation), ...strips],
    addedBy: 'roof.membrane',
    takeoff: [
      material(
        bitumen ? 'bitumen-membrane' : 'pvc-membrane',
        coverArea * layers,
        '(площадь + длина парапета × подъём) × число слоёв',
        { ...inputs, Слоёв: [layers, 'шт'] },
      ),
      ...(bitumen ? [byRate('bitumen-primer', coverArea, CONSUMPTION.bitumenPrimerPerM2, 'Площадь')] : []),
      work('work-roof-membrane', coverArea, 'площадь + длина парапета × подъём', inputs),
    ],
    facts: { Слоёв: String(layers), 'Подъём на парапет': `${n(upstand)} м` },
  })
  const gravelArea = area
  add({
    id: 'roof.gravel',
    kind: 'roof-layer',
    layer: 'roof',
    ru: 'Гравийная засыпка',
    en: 'Gravel ballast',
    material: 'roof-gravel',
    description:
      'Закрывает ковёр от солнца и прижимает его при ветре. Слой добавляет вес, который учитывают в расчёте плиты.',
    geometry: layer(s.top, s.membrane),
    addedBy: 'roof.protection',
    takeoff: [
      material('roof-gravel', gravelArea * GRAVEL, 'площадь × толщина', {
        Площадь: [gravelArea, 'м²'],
        Толщина: [GRAVEL, 'м'],
      }),
      material('geotextile', gravelArea, 'площадь разделительного слоя', { Площадь: [gravelArea, 'м²'] }),
      work('work-roof-protection', gravelArea, 'площадь между парапетами', { Площадь: [gravelArea, 'м²'] }),
      equipment('eq-crane', 2, 'подъём материалов на крышу', { Время: [2, 'ч'] }),
    ],
    facts: { Толщина: `${n(GRAVEL)} м` },
  })
  // The cap overhangs the finished facade outside and the upstand inside.
  const out = ctx.facade.total + 0.03
  const inn = p + 0.03
  const copingLength = 2 * (L + W)
  add({
    id: 'roof.coping',
    kind: 'roof-layer',
    layer: 'roof',
    ru: 'Крышка парапета',
    en: 'Parapet coping',
    material: 'parapet-coping',
    description:
      'Закрывает верх парапета и край утеплителя. Капельник отводит воду от стены, иначе на фасаде появятся тёмные потёки.',
    geometry: [
      box(-out, y1, -out, L + out, y1 + COPING, inn),
      box(-out, y1, W - inn, L + out, y1 + COPING, W + out),
      box(-out, y1, inn, inn, y1 + COPING, W - inn),
      box(L - inn, y1, inn, L + out, y1 + COPING, W - inn),
    ],
    addedBy: 'roof.protection',
    takeoff: [
      material('parapet-coping', copingLength, 'периметр каркаса', { Длина: [L, 'м'], Ширина: [W, 'м'] }),
    ],
    facts: { Монтаж: 'работа учтена в защитном слое' },
  })
}
