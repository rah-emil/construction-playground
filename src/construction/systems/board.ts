/** The distribution board without its cover: the supply comes in below, the lines to the rooms leave above. */
import type { MaterialLook } from '@/domain/catalog'
import type { Primitive, Vec3 } from '@/domain/geometry'
import type { BuildContext } from '../context'
import { pair } from '../elements/takeoff'
import { facingBox, facingPoint, type RoomSide } from '../plan'

/** Half of the gap between the two rows and the width of one breaker, m. */
const GAP = 0.013
const BREAKER = 0.018
const PER_GROUP = 9
/** Depth of all conductors from the wall, m. */
const WIRE = 0.05
/** Heights of the devices from below, m. */
const Y = { main: [1.31, 1.39], busbar: 1.43, rcd: [1.47, 1.55], comb: 1.6, breaker: [1.64, 1.72] } as const
const COPPER: MaterialLook = { color: '#b8692e', pattern: 'metal' }

export type LineGroup = 'sockets' | 'lights'

/** Sockets are in the northern half, lights in the southern one. Numbers grow to the north in both. */
function breakerU(panelZ: number, group: LineGroup, index: number): number {
  const fromMiddle = GAP + BREAKER * ((group === 'sockets' ? index : PER_GROUP - 1 - index) + 0.5)
  return panelZ + (group === 'sockets' ? fromMiddle : -fromMiddle)
}

/** The place where the line of a room starts. */
export const breakerTop = (wall: RoomSide, panelZ: number, group: LineGroup, index: number): Vec3 =>
  facingPoint(wall, breakerU(panelZ, group, index), Y.breaker[1], WIRE)

/** The place where the supply cable ends. */
export const mainSwitch = (wall: RoomSide, panelZ: number): Vec3 => facingPoint(wall, panelZ, Y.main[0], WIRE)

/** Lines of the water heater and the pump: devices of their own on the lower rail, beside the main switch, towards the north. */
const WATER = { heater: 0.065, pump: 0.09 } as const

/** The place where one of these lines starts, at the lower edge of its device. */
export const waterBreakerBottom = (wall: RoomSide, panelZ: number, line: keyof typeof WATER): Vec3 =>
  facingPoint(wall, panelZ + WATER[line], Y.main[0], WIRE)

export function buildBoard({ add }: BuildContext, wall: RoomSide, pz: number): void {
  const part = (u0: number, u1: number, y0: number, y1: number, d0: number, d1: number) =>
    facingBox(wall, pz + u0, pz + u1, y0, y1, d0, d1)
  const device = (u: number, width: number, [y0, y1]: readonly [number, number]): Primitive[] => [
    part(u - width / 2, u + width / 2, y0, y1, 0.036, 0.09),
    // The lever.
    part(u - width / 6, u + width / 6, y0 + 0.03, y1 - 0.03, 0.09, 0.1),
  ]
  const groups: LineGroup[] = ['sockets', 'lights']
  const places = groups.map((group) =>
    Array.from({ length: PER_GROUP }, (_, i) => breakerU(pz, group, i) - pz),
  )
  const half = GAP + (BREAKER * PER_GROUP) / 2
  const common = { kind: 'electrical-panel', layer: 'electrical', addedBy: 'mep.cables' } as const
  const included = { 'В смете': 'внутри позиции «щит»' }
  add({
    ...common,
    id: 'electrical.panel',
    ru: 'Электрический щит',
    en: 'Distribution board',
    material: 'distribution-board',
    description:
      'Здесь ток от счётчика делится на линии: снизу входит один толстый кабель, сверху уходят отдельные линии к розеткам и свету, а снизу ещё две на крышу: к нагревателю воды и насосу. Крышка снята, чтобы была видна схема. В жизни её снимает только электрик.',
    geometry: [
      part(-0.22, 0.22, 1.25, 1.95, 0.02, 0.03),
      part(-0.22, -0.21, 1.25, 1.95, 0.03, 0.13),
      part(0.21, 0.22, 1.25, 1.95, 0.03, 0.13),
      // Rails that carry the devices.
      ...[Y.main, Y.rcd, Y.breaker].map(([y0, y1]) =>
        part(-0.2, 0.2, (y0 + y1) / 2 - 0.0175, (y0 + y1) / 2 + 0.0175, 0.03, 0.035),
      ),
    ],
    takeoff: pair('distribution-board', 'work-panel', 1, 'количество', { Количество: [1, 'шт'] }),
    facts: { Место: 'техническое помещение', Высота: 'низ 1,10 м от пола' },
  })
  add({
    ...common,
    id: 'panel.main',
    ru: 'Главный выключатель щита',
    en: 'Main switch',
    look: { color: '#4b5563', pattern: 'plain' },
    description:
      'Сюда приходит кабель от счётчика. Выключатель снимает напряжение со всех линий сразу, но обычно ни от перегрузки, ни от утечки не защищает.',
    geometry: device(0, 0.072, Y.main),
    facts: included,
  })
  const strip = (u0: number, u1: number, y: number) => part(u0, u1, y - 0.006, y + 0.006, 0.044, 0.056)
  const link = (u: number, y0: number, y1: number, width = 0.01) =>
    part(u - width / 2, u + width / 2, y0, y1, 0.047, 0.053)
  add({
    ...common,
    id: 'panel.busbar',
    ru: 'Медные шины щита',
    en: 'Busbars',
    look: COPPER,
    description:
      'Здесь один ток расходится на много линий. Нижняя шина ведёт от главного выключателя к двум УЗО и к линиям нагрева воды и насоса, верхние раздают ток автоматам. Показана только фаза: нулевые провода не нарисованы.',
    geometry: [
      link(0, Y.main[1], Y.busbar - 0.006),
      strip(-half - 0.01, half + 0.01, Y.busbar),
      ...[half, -half].flatMap((u) => [
        link(u, Y.busbar + 0.006, Y.rcd[0]),
        link(u, Y.rcd[1], Y.comb - 0.006),
      ]),
      ...places.flatMap((row) => [
        strip(Math.min(...row) - 0.005, Math.max(...row) + 0.005, Y.comb),
        ...row.map((u) => link(u, Y.comb + 0.006, Y.breaker[0], 0.006)),
      ]),
      ...Object.values(WATER).map((u) => link(u, Y.main[1], Y.busbar - 0.006, 0.006)),
    ],
    facts: included,
  })
  add({
    ...common,
    id: 'panel.rcd',
    ru: 'УЗО',
    en: 'Residual current devices',
    look: { color: '#2f6fb0', pattern: 'plain' },
    description:
      'Сравнивают, сколько тока ушло и сколько вернулось, и отключают при утечке. Слева УЗО розеток, справа УЗО света: если сработает одно, вторая половина линий продолжит работать.',
    geometry: [half, -half].flatMap((u) => device(u, 0.072, Y.rcd)),
    facts: { Количество: '2 (учебная схема)', ...included },
  })
  add({
    ...common,
    id: 'panel.breakers',
    ru: 'Автоматы линий',
    en: 'Circuit breakers',
    look: { color: '#e08a3c', pattern: 'plain' },
    description:
      'У каждой линии свой автомат: он отключает её при перегрузке и коротком замыкании. Отсюда начинаются медные линии. Девять слева ведут к розеткам комнат, девять справа к свету.',
    geometry: places.flatMap((row) => row.flatMap((u) => device(u, BREAKER - 0.002, Y.breaker))),
    facts: { Количество: `${2 * PER_GROUP}: по две линии на комнату`, ...included },
  })
  add({
    ...common,
    id: 'panel.water',
    ru: 'Автоматы нагрева воды и насоса',
    en: 'RCBOs of the heater and the pump',
    look: { color: '#8f5bb5', pattern: 'plain' },
    description:
      'Две линии на крышу: к нагревателю в баке и к насосу. Каждый аппарат совмещает автомат и УЗО (RCBO), поэтому неисправный нагреватель не отключит розетки дома.',
    geometry: Object.values(WATER).flatMap((u) => device(u, BREAKER - 0.002, Y.main)),
    facts: { Количество: '2 (учебная схема)', ...included },
  })
  add({
    ...common,
    id: 'panel.earth',
    ru: 'Шина заземления',
    en: 'Earth bar',
    look: { color: '#4d8c2a', pattern: 'metal' },
    description:
      'Сюда сходятся жёлто-зелёные защитные провода всех линий. В модели показана сама шина, провода к ней не нарисованы.',
    geometry: [part(-0.185, -0.065, 1.335, 1.347, 0.036, 0.056)],
    facts: included,
  })
}
