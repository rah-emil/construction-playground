import type { Primitive } from '@/domain/geometry'
import { formatNumber as n } from '@/utils/units'
import type { BuildContext } from '../context'
import { box, cyl, sphere, tube, v3 } from '../elements/shapes'
import { material, pair, work } from '../elements/takeoff'
import { SIZE } from '../params'
import { roomById, type Opening } from '../plan'
import type { BathLayout, HouseLayout } from './layout'

const F = 0.15 // finished floor
const FACE = 0.03 // plaster and tile in front of the masonry

export function buildFitout(ctx: BuildContext, layout: HouseLayout): void {
  buildInternalDoors(ctx)
  for (const bath of layout.baths) buildBath(ctx, bath)
  buildKitchen(ctx, layout)
  buildFurniture(ctx, layout)
}

function buildInternalDoors(ctx: BuildContext): void {
  const { add, plan } = ctx
  for (const p of plan.partitions) {
    for (const o of p.openings.filter((x: Opening) => x.kind === 'internal-door')) {
      const room = roomById(plan, o.roomId as Parameters<typeof roomById>[1])
      const e = SIZE.plaster + 0.004
      const j = 0.04
      const make = (u0: number, u1: number, y0: number, y1: number, v0: number, v1: number) =>
        p.axis === 'x' ? box(u0, y0, v0, u1, y1, v1) : box(v0, y0, u0, v1, y1, u1)
      const mid = (p.v0 + p.v1) / 2
      const handle = o.u1 - j - 0.08
      add({
        id: `door.${room.id}`,
        kind: 'door',
        layer: 'openings',
        ru: `Дверь: ${room.name.ru.toLowerCase()}`,
        en: `Door: ${room.name.en}`,
        material: 'internal-door',
        description:
          'Закрывает звук и запах. Под дверью оставляют щель: через неё воздух из комнат идёт к вытяжке.',
        geometry: [
          make(o.u0, o.u0 + j, F, o.y1, p.v0 - e, p.v1 + e),
          make(o.u1 - j, o.u1, F, o.y1, p.v0 - e, p.v1 + e),
          make(o.u0 + j, o.u1 - j, o.y1 - j, o.y1, p.v0 - e, p.v1 + e),
          make(o.u0 + j + 0.003, o.u1 - j - 0.003, F + 0.01, o.y1 - j - 0.003, mid - 0.02, mid + 0.02),
          make(handle - 0.06, handle + 0.06, F + 0.94, F + 0.96, mid + 0.02, mid + 0.07),
          make(handle - 0.06, handle + 0.06, F + 0.94, F + 0.96, mid - 0.07, mid - 0.02),
        ],
        addedBy: 'fit.doors',
        takeoff: pair('internal-door', 'work-door', 1, 'количество', { Количество: [1, 'шт'] }),
        facts: { Проём: `${n(o.u1 - o.u0)} × ${n(o.y1 - F)} м` },
      })
    }
  }
}

function buildBath(ctx: BuildContext, b: BathLayout): void {
  const { add } = ctx
  const name = b.room.name
  const x = (d: number) => b.wallX + b.dir * (FACE + d)
  const across = (d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) =>
    box(x(d0), F + y0, z0, x(d1), F + y1, z1)
  const base = { kind: 'sanitary', layer: 'furniture', addedBy: 'fit.sanitary' } as const
  const count = { Количество: [1, 'шт'] as [number, string] }
  add({
    ...base,
    id: `sanitary.toilet.${b.id}`,
    ru: `Унитаз: ${name.ru.toLowerCase()}`,
    en: `Toilet: ${name.en}`,
    material: 'toilet',
    description:
      'Стоит прямо над выпуском канализации. Внутри всегда остаётся вода: этот затвор не пускает запах из трубы.',
    geometry: [
      across(0, 0.17, 0.38, 0.8, b.toiletZ - 0.19, b.toiletZ + 0.19),
      across(0.02, 0.45, 0, 0.36, b.toiletZ - 0.12, b.toiletZ + 0.12),
      cyl(v3(x(0.44), F + 0.3, b.toiletZ), v3(x(0.44), F + 0.42, b.toiletZ), 0.15, 0.19),
      across(0.17, 0.44, 0.36, 0.42, b.toiletZ - 0.18, b.toiletZ + 0.18),
    ],
    takeoff: pair('toilet', 'work-sanitary', 1, 'количество', count),
  })
  add({
    ...base,
    id: `sanitary.basin.${b.id}`,
    ru: `Раковина: ${name.ru.toLowerCase()}`,
    en: `Washbasin: ${name.en}`,
    material: 'washbasin',
    description: 'Раковина с тумбой, смесителем и зеркалом. Сифон под ней держит воду и не пускает запах.',
    geometry: [
      across(0, 0.42, 0.3, 0.78, b.basinZ - 0.26, b.basinZ + 0.26),
      across(0, 0.45, 0.78, 0.88, b.basinZ - 0.28, b.basinZ + 0.28),
      cyl(v3(x(0.08), F + 0.88, b.basinZ), v3(x(0.08), F + 1.04, b.basinZ), 0.015),
      cyl(v3(x(0.08), F + 1.03, b.basinZ), v3(x(0.2), F + 1.03, b.basinZ), 0.012),
      across(0, 0.02, 1.15, 1.95, b.basinZ - 0.26, b.basinZ + 0.26),
    ],
    takeoff: pair('washbasin', 'work-sanitary', 1, 'количество', count),
  })
  const [x0, x1] = [Math.max(b.tray.x0, b.room.x0 + FACE), Math.min(b.tray.x1, b.room.x1 - FACE)]
  const [z0, z1] = [b.tray.z0, b.tray.z1 - FACE - 0.055] // clear of a column behind the tiles
  add({
    ...base,
    id: `sanitary.shower.${b.id}`,
    ru: `Душ: ${name.ru.toLowerCase()}`,
    en: `Shower: ${name.en}`,
    material: 'shower-set',
    description:
      'Поддон, стекло и смеситель. Вода попадает и на стены, поэтому гидроизоляция здесь поднята до 2 м.',
    geometry: [
      box(x0, F + 0.001, z0, x1, F + 0.04, z1),
      box((x0 + x1) / 2 - 0.35, F + 0.04, z0, (x0 + x1) / 2 + 0.35, F + 2, z0 + 0.01),
      cyl(v3(x(0.05), F + 0.9, b.showerZ), v3(x(0.05), F + 2.05, b.showerZ), 0.012),
      across(0, 0.07, 1.02, 1.1, b.showerZ - 0.12, b.showerZ + 0.12),
      cyl(v3(x(0.05), F + 2.05, b.showerZ), v3(x(0.35), F + 2.05, b.showerZ), 0.01),
      cyl(v3(x(0.35), F + 2.02, b.showerZ), v3(x(0.35), F + 2.05, b.showerZ), 0.11),
    ],
    takeoff: [
      material('shower-set', 1, 'количество', { Комплект: [1, 'компл.'] }),
      work('work-sanitary', 1, 'количество', count),
    ],
  })
}

function buildKitchen(ctx: BuildContext, layout: HouseLayout): void {
  const { add, plan } = ctx
  const { x0, z, sinkX, hobX, fridge } = layout.kitchen
  const back = z - 0.035
  const front = back - 0.6
  const end = fridge[0]
  const length = end - x0
  const units: Primitive[] = [
    box(x0, F + 0.001, front + 0.06, end, F + 0.1, back),
    box(x0, F + 0.1, front, end, F + 0.86, back),
    box(x0, F + 0.86, front - 0.02, end, F + 0.9, back),
    box(x0, F + 1.45, back - 0.35, hobX - 0.32, F + 2.15, back),
    box(hobX + 0.32, F + 1.45, back - 0.35, end, F + 2.15, back),
  ]
  const doors = Math.round(length / 0.6)
  for (let i = 0; i < doors; i++) {
    const a = x0 + (length * i) / doors
    units.push(box(a + 0.008, F + 0.12, front - 0.018, a + length / doors - 0.008, F + 0.84, front))
  }
  add({
    id: 'kitchen.units',
    kind: 'furniture',
    layer: 'furniture',
    ru: 'Кухонный гарнитур',
    en: 'Kitchen units',
    material: 'kitchen-unit',
    description: 'Шкафы стоят у стены с водой и канализацией. Поэтому место кухни решают ещё до бетона.',
    geometry: units,
    addedBy: 'fit.kitchen',
    takeoff: pair('kitchen-unit', 'work-kitchen', length, 'длина вдоль стены без холодильника', {
      Длина: [length, 'м'],
    }),
    facts: { Длина: `${n(length)} м` },
  })
  const tech = roomById(plan, 'technical')
  const wz = tech.z0 + 0.75
  add({
    id: 'kitchen.appliances',
    kind: 'appliance',
    layer: 'furniture',
    ru: 'Бытовая техника',
    en: 'Appliances',
    description:
      'Холодильник, плита с вытяжкой, мойка и стиральная машина. У мощных приборов отдельные линии от щита.',
    geometry: [
      box(fridge[0] + 0.01, F + 0.001, back - 0.64, fridge[1], F + 1.95, back),
      box(hobX - 0.29, F + 0.9, front + 0.05, hobX + 0.29, F + 0.91, back - 0.05),
      box(hobX - 0.3, F + 1.55, back - 0.5, hobX + 0.3, F + 1.65, back),
      box(hobX - 0.15, F + 1.65, back - 0.42, hobX + 0.15, F + 2.2, back - 0.05),
      box(sinkX - 0.28, F + 0.9, front + 0.1, sinkX + 0.28, F + 0.906, back - 0.12),
      tube(
        [v3(sinkX, F + 0.9, back - 0.08), v3(sinkX, F + 1.18, back - 0.08), v3(sinkX, F + 1.18, back - 0.26)],
        0.012,
      ),
      box(tech.x0 + 0.03, F + 0.001, wz - 0.3, tech.x0 + 0.63, F + 0.85, wz + 0.3),
      cyl(v3(tech.x0 + 0.63, F + 0.45, wz), v3(tech.x0 + 0.645, F + 0.45, wz), 0.17),
    ],
    addedBy: 'fit.kitchen',
    facts: { Стоимость: 'техника не входит в смету' },
  })
}

function buildFurniture(ctx: BuildContext, layout: HouseLayout): void {
  const { plan } = ctx
  const L = plan.length
  const add = (id: string, ru: string, en: string, geometry: Primitive[]) =>
    ctx.add({
      id: `furniture.${id}`,
      kind: 'furniture',
      layer: 'furniture',
      ru,
      en,
      geometry,
      addedBy: 'handover.cleanup',
      description:
        'Мебель показывает масштаб комнаты и проходы. Её расстановку продумывают раньше розеток и выключателей.',
      facts: { Стоимость: 'мебель не входит в смету' },
    })
  const y = F + 0.001
  const living = roomById(plan, 'living')
  const sx = living.x0 + 0.9
  add('sofa', 'Диван и столик', 'Sofa and table', [
    box(sx, y, 2.6, sx + 2.4, y + 0.42, 3.5),
    box(sx, y + 0.42, 3.28, sx + 2.4, y + 0.82, 3.5),
    box(sx - 0.18, y, 2.6, sx, y + 0.6, 3.5),
    box(sx + 2.4, y, 2.6, sx + 2.58, y + 0.6, 3.5),
    box(sx + 0.6, y + 0.3, 1.5, sx + 1.8, y + 0.34, 2.1),
    box(sx + 0.65, y, 1.55, sx + 0.7, y + 0.3, 2.05),
    box(sx + 1.7, y, 1.55, sx + 1.75, y + 0.3, 2.05),
  ])
  const tx = (layout.kitchen.x0 + layout.kitchen.x1) / 2
  const chair = (x: number, z: number, d: number) => [
    box(x - 0.21, y + 0.42, z - 0.21, x + 0.21, y + 0.46, z + 0.21),
    box(x - 0.21, y + 0.46, z + d * 0.21 - 0.02, x + 0.21, y + 0.88, z + d * 0.21 + 0.02),
    box(x - 0.17, y, z - 0.17, x + 0.17, y + 0.42, z + 0.17),
  ]
  add('dining', 'Обеденный стол', 'Dining table', [
    box(tx - 0.95, y + 0.71, 1.65, tx + 0.95, y + 0.75, 2.55),
    box(tx - 0.8, y, 2.02, tx - 0.7, y + 0.71, 2.18),
    box(tx + 0.7, y, 2.02, tx + 0.8, y + 0.71, 2.18),
    ...[-0.6, 0, 0.6].flatMap((d) => [...chair(tx + d, 1.4, -1), ...chair(tx + d, 2.8, 1)]),
  ])
  const bed = (x0: number, z0: number, x1: number, z1: number, head: 'west' | 'south') => {
    const pillow =
      head === 'west'
        ? [box(x0 + 0.12, y + 0.5, z0 + 0.1, x0 + 0.5, y + 0.6, z1 - 0.1)]
        : [box(x0 + 0.1, y + 0.5, z0 + 0.12, x1 - 0.1, y + 0.6, z0 + 0.5)]
    const board =
      head === 'west' ? box(x0, y, z0, x0 + 0.07, y + 1, z1) : box(x0, y, z0, x1, y + 1, z0 + 0.07)
    const [a, b] = head === 'west' ? [x0 + 0.07, z0] : [x0, z0 + 0.07]
    return [board, box(a, y, b, x1, y + 0.3, z1), box(a, y + 0.3, b, x1, y + 0.5, z1), ...pillow]
  }
  const b1 = roomById(plan, 'bedroom-1')
  const doorEnd = plan.partitions[0]!.openings.find((o) => o.roomId === 'bedroom-1')!.u1
  const wx = Math.max(doorEnd + 0.15, L - 3.35)
  add('bedroom-1', 'Кровать и шкаф', 'Bed and wardrobe', [
    ...bed(b1.x0 + 0.035, 1.4, b1.x0 + 2.1, 3.2, 'west'),
    box(wx, y, b1.z1 - 0.62, L - 1.85, y + 2, b1.z1 - 0.035),
  ])
  const b2 = roomById(plan, 'bedroom-2')
  add('bedroom-2', 'Кровать и шкаф', 'Bed and wardrobe', [
    ...bed(b2.x1 - 1.65, b2.z0 + 0.035, b2.x1 - 0.35, b2.z0 + 2.05, 'south'),
    box(b2.x0 + 0.035, y, b2.z0 + 1.35, b2.x0 + 0.6, y + 2, b2.z0 + 2.45),
  ])
  const b3 = roomById(plan, 'bedroom-3')
  const width3 = Math.min(b3.x1 - 0.15, b3.x0 + 3) - (b3.x0 + 1.35)
  add('bedroom-3', 'Кровать и шкаф', 'Bed and wardrobe', [
    ...bed(b3.x0 + 0.035, b3.z1 - 1.5, b3.x0 + 2.05, b3.z1 - 0.3, 'west'),
    box(b3.x0 + 1.3, y, b3.z0 + 0.035, b3.x0 + 1.3 + width3, y + 2, b3.z0 + 0.6),
  ])
  const hall = roomById(plan, 'hall')
  add('hall', 'Шкаф в прихожей', 'Hall wardrobe', [
    box(hall.x0 + 0.035, y, hall.z0 + 0.3, hall.x0 + 0.45, y + 2, hall.z0 + 1.7),
  ])
}

/** Final papers: a folder on the dining table and tags on tested equipment. */
export function buildHandover(ctx: BuildContext, layout: HouseLayout): void {
  const { plan } = ctx
  const tech = roomById(plan, 'technical')
  const tx = (layout.kitchen.x0 + layout.kitchen.x1) / 2
  const y = F + 0.752
  const { panelZ, manifoldZ } = layout.technical
  const floor = plan.length * plan.width
  ctx.add({
    id: 'handover.documents',
    kind: 'device',
    layer: 'furniture',
    ru: 'Папка с документами и бирки',
    en: 'Handover documents and tags',
    description:
      'Протоколы испытаний, схемы, инструкции и ключи. Бирки на щите и коллекторе показывают, что система проверена.',
    geometry: [
      box(tx - 0.16, y, 1.95, tx + 0.16, y + 0.05, 2.2),
      box(tx + 0.22, y, 1.98, tx + 0.4, y + 0.012, 2.1),
      sphere(tx + 0.5, y + 0.02, 2.05, 0.02),
      // On the side of the board case: its front is open.
      box(tech.x1 - 0.12, 1.7, panelZ - 0.224, tech.x1 - 0.04, 1.85, panelZ - 0.22),
      box(tech.x0 + 0.241, 0.7, manifoldZ - 0.05, tech.x0 + 0.245, 0.82, manifoldZ + 0.05),
    ],
    addedBy: 'handover.tests',
    takeoff: [work('work-testing', 1, 'один комплект испытаний и документов', { Комплект: [1, 'компл.'] })],
    facts: { Состав: 'протоколы воды, электрики, вентиляции; схемы; гарантии' },
  })
  ctx.add({
    id: 'handover.doormat',
    kind: 'device',
    layer: 'furniture',
    ru: 'Коврик у входа',
    en: 'Doormat',
    description: 'Знак того, что дом убран и готов к жизни. Уборка входит в эту операцию.',
    geometry: [
      box(
        plan.rooms.find((r) => r.id === 'hall')!.x0 + 0.65,
        F + 0.0006,
        plan.width - 1,
        plan.rooms.find((r) => r.id === 'hall')!.x0 + 1.4,
        F + 0.012,
        plan.width - 0.5,
      ),
    ],
    addedBy: 'handover.cleanup',
    takeoff: [
      work('work-cleanup', floor, 'длина дома × ширина дома', {
        Длина: [plan.length, 'м'],
        Ширина: [plan.width, 'м'],
      }),
    ],
  })
}
