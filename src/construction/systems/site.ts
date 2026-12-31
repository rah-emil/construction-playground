import type { Primitive } from '@/domain/geometry'
import { formatNumber as n } from '@/utils/units'
import type { BuildContext } from '../context'
import type { FoundationLayout } from '../elements/foundation-layout'
import { grow, rectArea, type Rect } from '../elements/rects'
import { box, cyl, sphere, tube, v3 } from '../elements/shapes'
import { equipment, material, work } from '../elements/takeoff'
import { blanket, PLOT_RECT, soilBodies, soilLook, waterBody, type Terrain } from '../elements/terrain'
import { SIZE } from '../params'

/** Natural plot and temporary site objects. */
export function buildSite(ctx: BuildContext, terrain: Terrain, foundation: FoundationLayout): void {
  buildNature(ctx, terrain, foundation)
  buildFence(ctx, terrain)
  buildFacilities(ctx, terrain)
}

/** Depth of the drawn block of soil below the stripped surface, m. */
export function soilDepth(ctx: BuildContext, terrain: Terrain, foundation: FoundationLayout): number {
  const piles = foundation.piles.length ? -foundation.piles[0]!.bottom + 0.8 : 0
  const water = ctx.env.site.groundwaterDepth + 1.5
  const cut = terrain.natural(0, terrain.platform.v1) - terrain.natural(0, ctx.plan.width / 2)
  return Math.max(5, cut + (piles || 3), water <= 10 ? water : 0)
}

function buildNature(ctx: BuildContext, terrain: Terrain, foundation: FoundationLayout): void {
  const { add, env } = ctx
  const bare = (x: number, z: number) => terrain.natural(x, z) - SIZE.topsoil
  const area = rectArea(PLOT_RECT)

  const wild: Primitive[] = []
  const spots: [number, number, number][] = [
    [-5, -8, 0.5],
    [-2, 3, 0.7],
    [1.5, -3, 0.45],
    [4, 7, 0.6],
    [6.5, 1.5, 0.4],
    [8, 12, 0.65],
    [10.5, 5, 0.5],
    [12, -6, 0.55],
    [14, 9, 0.7],
    [17, 1, 0.45],
    [19.5, -8, 0.6],
    [20, 13, 0.5],
    [2, 15, 0.6],
    [-6, 12, 0.5],
  ]
  for (const [x, z, r] of spots) {
    const y = terrain.natural(x, z)
    wild.push(sphere(x, y + r * 0.45, z, r), sphere(x + r * 0.8, y + r * 0.3, z + r * 0.4, r * 0.65))
  }
  add({
    id: 'nature.vegetation',
    kind: 'plant',
    layer: 'site',
    ru: 'Дикая растительность',
    en: 'Wild vegetation',
    material: 'plant',
    description:
      'Кустарник и сорная поросль. Их убирают до работ: корни и ветки гниют и оставляют пустоты под конструкциями.',
    geometry: wild,
    addedBy: 'site.clear',
    removedBy: 'site.clear',
  })
  add({
    id: 'terrain.topsoil',
    kind: 'terrain',
    layer: 'terrain',
    ru: 'Растительный слой',
    en: 'Topsoil',
    description:
      'Верхний слой с корнями и гумусом. Он сжимается и гниёт, поэтому под домом его снимают, а потом используют для сада.',
    geometry: blanket(PLOT_RECT, [], terrain.natural, bare),
    addedBy: 'site.clear',
    removedBy: 'earth.topsoil',
    takeoff: [
      work('work-site-clearing', area, 'длина участка × ширина участка', {
        Длина: [30, 'м'],
        Ширина: [30, 'м'],
      }),
    ],
    facts: {
      Толщина: `${n(SIZE.topsoil)} м`,
      Участок: `${n(area, 0)} м²`,
      Уклон: `${n(terrain.slope, 1)}° к югу`,
    },
  })
  const depth = soilDepth(ctx, terrain, foundation)
  for (const body of soilBodies(env.soil.layers, depth, terrain, null)) {
    add({
      id: `nature.soil.${body.index + 1}`,
      kind: 'soil-layer',
      layer: 'soil',
      ru: body.layer.name.ru,
      en: body.layer.name.en,
      description: `Слой грунта № ${body.index + 1} сверху. От грунта зависят глубина и тип фундамента, поэтому его исследуют до проекта.`,
      geometry: body.geometry,
      addedBy: 'site.clear',
      removedBy: 'earth.excavate',
      look: soilLook(body.layer),
      facts: { Профиль: env.soil.name.ru },
    })
  }
  const waterDepth = env.site.groundwaterDepth
  if (waterDepth < depth) {
    const water = {
      kind: 'groundwater',
      layer: 'water',
      ru: 'Грунтовые воды',
      en: 'Groundwater',
      description:
        'Ниже этого уровня поры грунта заполнены водой. Высокая вода усложняет котлован и давит на фундамент.',
      facts: {
        'Глубина от поверхности': `${n(waterDepth, 1)} м`,
        'Сезонный подъём': `${n(env.site.groundwaterRise, 1)} м`,
      },
    } as const
    add({
      ...water,
      id: 'nature.groundwater',
      geometry: waterBody(terrain, waterDepth, depth, null),
      addedBy: 'site.clear',
      removedBy: 'earth.excavate',
    })
    add({
      ...water,
      id: 'earth.groundwater',
      geometry: waterBody(terrain, waterDepth, depth, foundation.soilLevels),
      addedBy: 'earth.excavate',
      facts: { ...water.facts, Схема: 'в котловане вода показана откачанной' },
    })
  }
}

/** Gates in the north border: a wicket at the path and a car gate at the parking. */
export const GATES = { wicket: [2.6, 4.2], car: [7.6, 13] } as const

/** Straight parts of the border without the gates: x0, z0, x1, z1. */
export function fenceSpans(r: Rect): [number, number, number, number][] {
  return [
    [r.u0, r.v0, r.u1, r.v0],
    [r.u0, r.v0, r.u0, r.v1],
    [r.u1, r.v0, r.u1, r.v1],
    [r.u0, r.v1, GATES.wicket[0], r.v1],
    [GATES.wicket[1], r.v1, GATES.car[0], r.v1],
    [GATES.car[1], r.v1, r.u1, r.v1],
  ]
}

function buildFence(ctx: BuildContext, terrain: Terrain): void {
  const { add } = ctx
  const border = grow(PLOT_RECT, -0.15)
  const height = 2
  const fence: Primitive[] = []
  let length = 0
  for (const [x0, z0, x1, z1] of fenceSpans(border)) {
    const span = Math.hypot(x1 - x0, z1 - z0)
    length += span
    const posts = Math.ceil(span / 3)
    for (let i = 0; i <= posts; i++) {
      const x = x0 + ((x1 - x0) * i) / posts
      const z = z0 + ((z1 - z0) * i) / posts
      const y = terrain.natural(x, z)
      fence.push(cyl(v3(x, y - 0.2, z), v3(x, y + height, z), 0.03))
    }
    for (const h of [0.15, 0.6, 1.05, 1.5, 1.95]) {
      fence.push(cyl(v3(x0, terrain.natural(x0, z0) + h, z0), v3(x1, terrain.natural(x1, z1) + h, z1), 0.015))
    }
  }
  const perimeter = 2 * (border.u1 - border.u0 + border.v1 - border.v0)
  const gates = GATES.wicket[1] - GATES.wicket[0] + GATES.car[1] - GATES.car[0]
  add({
    id: 'site.fence',
    kind: 'site-object',
    layer: 'site',
    ru: 'Временное ограждение',
    en: 'Temporary fence',
    material: 'temporary-fence',
    description:
      'Не пускает посторонних к котловану и технике. Без него на площадку легко зайдёт, например, ребёнок.',
    geometry: fence,
    addedBy: 'site.fence',
    removedBy: 'land.fence',
    takeoff: [
      material('temporary-fence', length, 'периметр − ворота', {
        Периметр: [perimeter, 'м'],
        Ворота: [gates, 'м'],
      }),
      work('work-fence', length, 'периметр − ворота', { Периметр: [perimeter, 'м'], Ворота: [gates, 'м'] }),
    ],
    facts: { Высота: `${n(height)} м`, Длина: `${n(length, 1)} м` },
  })
  const gate = ([x0, x1]: readonly [number, number]): Primitive[] => {
    const z = border.v1
    const y = terrain.natural(0, z)
    return [
      cyl(v3(x0, y - 0.2, z), v3(x0, y + 2.1, z), 0.05),
      cyl(v3(x1, y - 0.2, z), v3(x1, y + 2.1, z), 0.05),
      box(x0 + 0.08, y + 0.1, z - 0.02, x1 - 0.08, y + 1.95, z + 0.02),
    ]
  }
  add({
    id: 'site.gate',
    kind: 'site-object',
    layer: 'site',
    ru: 'Временные ворота и калитка',
    en: 'Temporary gates',
    description: 'Отдельные въезд для машин и вход для людей: так меньше риск наезда.',
    geometry: [...gate(GATES.wicket), ...gate(GATES.car)],
    addedBy: 'site.fence',
    removedBy: 'land.fence',
    facts: { 'Проезд для машин': `${n(GATES.car[1] - GATES.car[0])} м` },
  })
}

function buildFacilities(ctx: BuildContext, terrain: Terrain): void {
  const { add } = ctx
  // Facilities stand on natural ground along the east border.
  const place = (x0: number, z0: number, x1: number, z1: number, h: number) => {
    const y = terrain.natural(x0, z1) + 0.12
    const legs = [x0 + 0.15, x1 - 0.15].flatMap((x) =>
      [z0 + 0.15, z1 - 0.15].map((z) =>
        box(x - 0.12, terrain.natural(x, z) - 0.05, z - 0.12, x + 0.12, y, z + 0.12),
      ),
    )
    return { y, parts: [...legs, box(x0, y, z0, x1, y + h, z1)] }
  }
  const temporary = {
    kind: 'site-object',
    layer: 'site',
    addedBy: 'site.facilities',
    removedBy: 'handover.cleanup',
  } as const
  const cabin = place(19.45, 12, 21.95, 17, 2.5)
  add({
    ...temporary,
    id: 'site.cabin',
    ru: 'Бытовка',
    en: 'Site cabin',
    description:
      'Место для чертежей, переодевания и отдыха. Без него документы и люди остаются под солнцем и дождём.',
    geometry: [
      ...cabin.parts,
      box(19.41, cabin.y + 0.1, 13, 19.45, cabin.y + 2.1, 13.9),
      box(19.41, cabin.y + 1, 14.6, 19.45, cabin.y + 1.9, 16),
    ],
    takeoff: [
      work('work-temporary-facilities', 1, 'один комплект на весь срок стройки', { Комплект: [1, 'компл.'] }),
      equipment('eq-crane', 3, 'установка и вывоз бытовки и контейнера', { Время: [3, 'ч'] }),
    ],
    facts: { Размер: '5,0 × 2,5 × 2,5 м' },
  })
  add({
    ...temporary,
    id: 'site.store',
    ru: 'Складской контейнер',
    en: 'Storage container',
    description: 'Закрытый сухой склад. Мешки со смесями и инструмент без него портятся и пропадают.',
    geometry: place(19.5, 5, 21.9, 11, 2.4).parts,
    facts: { Размер: '6,0 × 2,4 × 2,4 м', Стоимость: 'входит в комплект временных сооружений' },
  })
  add({
    ...temporary,
    id: 'site.toilet',
    ru: 'Туалетная кабина',
    en: 'Portable toilet',
    description: 'Санитарный минимум для бригады, пока канализации ещё нет.',
    geometry: place(20.6, 3, 21.8, 4.2, 2.3).parts,
  })
  const y = terrain.natural(0, 17.9)
  add({
    ...temporary,
    id: 'site.power-water',
    ru: 'Временные щит и вода',
    en: 'Temporary power and water',
    description:
      'Щит с защитой от утечки тока и бак с водой. Без них нельзя включить инструмент и ухаживать за бетоном.',
    geometry: [
      cyl(v3(16.2, y - 0.3, 17.9), v3(16.2, y + 2.2, 17.9), 0.05),
      box(15.95, y + 1.1, 17.95, 16.45, y + 1.8, 18.2),
      cyl(v3(17.7, y - 0.1, 17.7), v3(17.7, y + 1.5, 17.7), 0.6),
      tube([v3(16.2, y + 2.2, 17.9), v3(17.8, y + 2.1, 17.2), v3(19.5, cabin.y + 2.52, 16.5)], 0.012),
    ],
    facts: { 'Бак для воды': '1,7 м³' },
  })
  const pallets: Primitive[] = []
  for (const [x, z] of [
    [-6.4, 6],
    [-6.4, 7.6],
    [-6.4, 9.2],
    [-4.9, 6.8],
  ] as const) {
    const base = terrain.natural(x, z)
    pallets.push(
      box(x - 0.6, base - 0.1, z - 0.5, x + 0.6, base + 0.14, z + 0.5),
      box(x - 0.55, base + 0.14, z - 0.45, x + 0.55, base + 1.15, z + 0.45),
    )
  }
  add({
    ...temporary,
    id: 'site.pallets',
    ru: 'Поддоны с материалами',
    en: 'Material pallets',
    removedBy: 'fin.plaster',
    description:
      'Запас блоков и смесей на ровном месте вне зоны техники. Материал посчитан в тех работах, где он используется.',
    geometry: pallets,
  })
}
