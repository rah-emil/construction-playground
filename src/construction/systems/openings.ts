import type { Primitive } from '@/domain/geometry'
import { formatNumber as n } from '@/utils/units'
import type { BuildContext } from '../context'
import { cyl } from '../elements/shapes'
import { material, pair, work } from '../elements/takeoff'
import {
  externalOpenings,
  facingBox,
  facingPoint,
  roomById,
  type ExternalWall,
  type Opening,
  type RoomId,
} from '../plan'

/** Frame depth range measured from the outer face of the masonry. */
export const FRAME = { from: 0.08, to: 0.15, profile: 0.06, threshold: 0.12 } as const
const SEAL = 0.012

function windowParts(
  wall: ExternalWall,
  o: Opening,
): { frame: Primitive[]; glass: Primitive[]; panes: number } {
  const { from, to, profile: p } = FRAME
  const y0 = (o.y0 === 0 ? FRAME.threshold : o.y0) + SEAL
  const [u0, u1, y1] = [o.u0 + SEAL, o.u1 - SEAL, o.y1 - SEAL]
  const frame: Primitive[] = [
    facingBox(wall, u0, u0 + p, y0, y1, from, to),
    facingBox(wall, u1 - p, u1, y0, y1, from, to),
    facingBox(wall, u0 + p, u1 - p, y0, y0 + p, from, to),
    facingBox(wall, u0 + p, u1 - p, y1 - p, y1, from, to),
  ]
  const panes = Math.max(1, Math.round((u1 - u0) / 1.1))
  const step = (u1 - u0 - 2 * p) / panes
  const glass: Primitive[] = []
  for (let i = 0; i < panes; i++) {
    const a = u0 + p + i * step
    if (i > 0) frame.push(facingBox(wall, a - p / 2, a + p / 2, y0 + p, y1 - p, from, to))
    glass.push(
      facingBox(
        wall,
        a + (i ? p / 2 : 0),
        a + step - (i < panes - 1 ? p / 2 : 0),
        y0 + p,
        y1 - p,
        from + 0.022,
        from + 0.048,
      ),
    )
  }
  if (o.kind === 'slider')
    frame.push(facingBox(wall, u0 + p + step - 0.05, u0 + p + step - 0.03, 1.05, 1.35, to, to + 0.03))
  return { frame, glass, panes }
}

export function buildOpenings(ctx: BuildContext): void {
  const { add, plan, levels } = ctx
  const seals: Primitive[] = []
  const thresholds: Primitive[] = []
  let sealLength = 0
  for (const { wall, opening: o } of externalOpenings(plan)) {
    const width = o.u1 - o.u0
    const height = o.y1 - o.y0
    const room = roomById(plan, o.roomId as RoomId)
    const bottom = o.y0 === 0 ? FRAME.threshold : o.y0
    const { from, to } = FRAME
    seals.push(
      facingBox(wall, o.u0, o.u0 + SEAL, bottom, o.y1, from, to),
      facingBox(wall, o.u1 - SEAL, o.u1, bottom, o.y1, from, to),
      facingBox(wall, o.u0 + SEAL, o.u1 - SEAL, bottom, bottom + SEAL, from, to),
      facingBox(wall, o.u0 + SEAL, o.u1 - SEAL, o.y1 - SEAL, o.y1, from, to),
    )
    sealLength += 2 * (width + o.y1 - bottom)
    if (o.y0 === 0) thresholds.push(facingBox(wall, o.u0, o.u1, 0, FRAME.threshold, 0, 0.25))
    if (o.kind === 'external-door') {
      const p = FRAME.profile
      const [u0, u1, y0, y1] = [o.u0 + SEAL, o.u1 - SEAL, bottom + SEAL, o.y1 - SEAL]
      add({
        id: 'door.entrance',
        kind: 'door',
        layer: 'openings',
        ru: 'Входная дверь',
        en: 'Entrance door',
        material: 'external-door',
        description:
          'Утеплённая дверь с порогом и замком. Щель под порогом продувается и пропускает воду с крыльца.',
        geometry: [
          facingBox(wall, u0, u0 + p, y0, y1, from, to),
          facingBox(wall, u1 - p, u1, y0, y1, from, to),
          facingBox(wall, u0 + p, u1 - p, y1 - p, y1, from, to),
          facingBox(wall, u0 + p, u1 - p, y0, y1 - p, from + 0.01, to - 0.005),
          cyl(
            facingPoint(wall, u1 - p - 0.1, levels.finishedFloor + 0.85, from - 0.04),
            facingPoint(wall, u1 - p - 0.1, levels.finishedFloor + 1.25, from - 0.04),
            0.012,
          ),
        ],
        addedBy: 'windows.doors',
        takeoff: pair('external-door', 'work-door', 1, 'количество', { Количество: [1, 'шт'] }),
        facts: { Проём: `${n(width)} × ${n(height)} м` },
      })
      continue
    }
    const { frame, glass, panes } = windowParts(wall, o)
    const slider = o.kind === 'slider'
    add({
      id: `window.${o.id}`,
      kind: 'window',
      layer: 'openings',
      ru: `${slider ? 'Раздвижная дверь' : 'Окно'}: ${room.name.ru.toLowerCase()}`,
      en: `${slider ? 'Sliding door' : 'Window'}: ${room.name.en}`,
      material: 'aluminium-window',
      description: slider
        ? 'Большое стекло на террасу даёт свет и выход в сад. Летом ему нужна тень: через него в дом входит много солнца.'
        : 'Даёт свет и воздух. Через стекло и раму тепло уходит быстрее, чем через стену, поэтому важны площадь и сторона света.',
      geometry: [...frame, ...glass],
      addedBy: 'windows.frames',
      takeoff: [
        material('aluminium-window', width * height, 'ширина проёма × высота проёма', {
          Ширина: [width, 'м'],
          Высота: [height, 'м'],
        }),
        work('work-window', width * height, 'ширина проёма × высота проёма', {
          Ширина: [width, 'м'],
          Высота: [height, 'м'],
        }),
      ],
      facts: { Проём: `${n(width)} × ${n(height)} м`, Створок: String(panes), Помещение: room.name.ru },
    })
  }
  add({
    id: 'window.sealing',
    kind: 'membrane',
    layer: 'openings',
    ru: 'Герметизация примыканий',
    en: 'Perimeter sealing',
    material: 'sealant',
    description:
      'Пена утепляет щель, герметик закрывает её от воды и ветра. Без этого вокруг хорошего окна сквозит и мокнет стена.',
    geometry: seals,
    addedBy: 'windows.sealing',
    takeoff: [
      material('sealant', sealLength, 'Σ периметр рам', { Периметр: [sealLength, 'м'] }),
      material('pu-foam', sealLength, 'Σ периметр рам', { Периметр: [sealLength, 'м'] }),
      work('work-sealing', sealLength, 'Σ периметр рам', { Периметр: [sealLength, 'м'] }),
    ],
    facts: { 'Ширина шва': '12 мм', Длина: `${n(sealLength, 1)} м` },
  })
  const volume = thresholds.reduce((s, b) => s + (b.type === 'box' ? b.size.x * b.size.y * b.size.z : 0), 0)
  add({
    id: 'window.thresholds',
    kind: 'insulation',
    layer: 'openings',
    ru: 'Тёплые пороги',
    en: 'Insulated thresholds',
    material: 'xps',
    description:
      'Прочный утеплитель под рамами дверей. Без него холод идёт от бетонной плиты прямо к полу у стекла.',
    geometry: thresholds,
    addedBy: 'windows.frames',
    takeoff: [material('xps', volume, 'Σ ширина × высота × толщина стены', { Объём: [volume, 'м³'] })],
    facts: { Монтаж: 'работа учтена в установке окон' },
  })
}
