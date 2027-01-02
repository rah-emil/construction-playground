/** Power from the pole at the street to the board: overhead line, mast, meter cabinet, main cable. */
import type { Vec3 } from '@/domain/geometry'
import { formatNumber as n } from '@/utils/units'
import type { BuildContext } from '../context'
import { box, cyl, runLength, sphere, tube, v3 } from '../elements/shapes'
import { material, pair } from '../elements/takeoff'
import type { Terrain } from '../elements/terrain'
import { PLOT } from '../params'
import { roomById } from '../plan'
import type { HouseLayout } from './layout'

/** Teaching sizes, m: the grid operator sets the real ones. */
const POLE = { height: 8, buried: 1.4, x: -0.8, toBorder: 0.5 }
const MAST_ABOVE_PARAPET = 1.5
const SAG = 0.3
/** Box with the main breaker under the meter cabinet, m. The supply cable leaves it, the solar cable comes into it. */
export const SUPPLY_BOX = { y0: 0.72, y1: 1.045, half: 0.18, depth: 0.16, cableY: 0.95 }
/** The meter cabinet on the north wall, m. */
export const METER_CABINET = { y0: 1.05, y1: 1.7, half: 0.24, depth: 0.19 }
const CABLE_Y = SUPPLY_BOX.cableY

/** A hanging wire: a parabola between two points. */
function hanging(from: Vec3, to: Vec3, sag: number): Vec3[] {
  const steps = 12
  return Array.from({ length: steps + 1 }, (_, i) => {
    const k = i / steps
    return v3(
      from.x + (to.x - from.x) * k,
      from.y + (to.y - from.y) * k - 4 * sag * k * (1 - k),
      from.z + (to.z - from.z) * k,
    )
  })
}

export function buildPowerSupply(ctx: BuildContext, layout: HouseLayout, board: Vec3, terrain: Terrain) {
  const { add, plan, levels, facade } = ctx
  const { meterX: x } = layout.technical
  // Along the inner face of the north wall, then along the wall of the board.
  const wallZ = roomById(plan, 'technical').z1 - 0.03
  const op = 'ug.connections' as const
  const face = plan.width + facade.total
  const poleZ = PLOT.z1 - POLE.toBorder
  const base = terrain.finished(POLE.x, poleZ)
  const top = base + POLE.height
  const hook = v3(POLE.x, top - 0.35, poleZ - 0.16)
  add({
    id: 'power.pole',
    kind: 'device',
    layer: 'electrical',
    ru: 'Опора уличной линии',
    en: 'Distribution pole',
    description:
      'Держит провода низкого напряжения вдоль улицы. Она принадлежит сети и стоит здесь ещё до стройки.',
    geometry: [
      cyl(v3(POLE.x, base - POLE.buried, poleZ), v3(POLE.x, top, poleZ), 0.13, 0.09),
      cyl(v3(POLE.x, top - 0.35, poleZ), hook, 0.025),
    ],
    addedBy: 'site.clear',
    look: { color: '#7a5a3c', pattern: 'wood' },
    facts: { Чья: 'сети (EAC)', Высота: `${n(POLE.height)} м (учебная)` },
  })
  const lineY = top - 0.2
  const ends = [PLOT.x0 + 0.1, PLOT.x1 - 0.1].map((end) =>
    v3(end, lineY - 0.012 * Math.abs(end - POLE.x), poleZ),
  )
  add({
    id: 'power.street-line',
    kind: 'cable',
    layer: 'electrical',
    ru: 'Уличная линия',
    en: 'Overhead street line',
    description:
      'Низкое напряжение, 230/400 В. От неё питаются дома вдоль улицы. Провода линии показаны одним жгутом.',
    geometry: [
      ...ends.map((end) => tube([v3(POLE.x, lineY, poleZ), end], 0.022)),
      // The jumper that feeds the house.
      tube([v3(POLE.x, lineY, poleZ), v3(POLE.x, lineY, hook.z), hook], 0.014),
    ],
    addedBy: 'site.clear',
    look: { color: '#2b2f33', pattern: 'plain' },
    facts: { Чья: 'сети (EAC)' },
  })
  const mastZ = face + 0.09
  const mastTop = levels.parapetTop + MAST_ABOVE_PARAPET
  const head = v3(x, mastTop - 0.12, mastZ + 0.06)
  const cabinet = METER_CABINET
  const service = tube(hanging(hook, head, SAG), 0.016)
  const length = runLength([service])
  add({
    id: 'power.connection',
    kind: 'cable',
    layer: 'electrical',
    ru: 'Воздушный ввод',
    en: 'Overhead service line',
    description:
      'Провод от опоры к дому. До счётчика это линия сети, и общий выключатель в доме её не отключает: она под напряжением всегда.',
    geometry: [service],
    addedBy: op,
    look: { color: '#2b2f33', pattern: 'plain' },
    facts: {
      Длина: `${n(length, 1)} м`,
      Чья: 'сети (EAC), до счётчика',
      'В смете': 'нет: цену называет EAC',
    },
  })
  add({
    id: 'power.mast',
    kind: 'device',
    layer: 'electrical',
    ru: 'Стойка ввода',
    en: 'Service mast',
    description:
      'Труба на стене поднимает провод выше крыши и двора и прячет его до шкафа. Верх загнут вниз, чтобы внутрь не тёк дождь.',
    geometry: [
      cyl(v3(x, cabinet.y1, mastZ), v3(x, mastTop, mastZ), 0.03),
      sphere(x, mastTop, mastZ, 0.05),
      cyl(v3(x, mastTop, mastZ), head, 0.03),
      ...[2.2, levels.parapetTop - 0.3].map((y) =>
        box(x - 0.07, y, face + 0.001, x + 0.07, y + 0.05, mastZ - 0.03),
      ),
    ],
    addedBy: op,
    look: { color: '#8a949c', pattern: 'metal' },
    facts: { Высота: `${n(MAST_ABOVE_PARAPET)} м над парапетом (учебная)`, 'В смете': 'нет' },
  })
  add({
    id: 'power.meter',
    kind: 'device',
    layer: 'electrical',
    ru: 'Шкаф счётчика',
    en: 'Meter cabinet',
    description:
      'Стоит снаружи, чтобы показания сняли без хозяина. Здесь граница: до счётчика линия сети, после него — ваша.',
    geometry: [
      box(x - cabinet.half, cabinet.y0, face + 0.001, x + cabinet.half, cabinet.y1, face + cabinet.depth),
      box(x - 0.09, 1.42, face + cabinet.depth, x + 0.09, 1.58, face + cabinet.depth + 0.006),
    ],
    addedBy: op,
    look: { color: '#c9cfd3', pattern: 'metal' },
    facts: { Место: 'северная стена у входа', 'В смете': 'нет' },
  })
  const { y0, y1, half, depth } = SUPPLY_BOX
  add({
    id: 'power.breaker',
    kind: 'device',
    layer: 'electrical',
    ru: 'Вводной автомат у счётчика',
    en: 'Main breaker at the meter',
    description:
      'Первый аппарат после счётчика, уже ваш. Он отключает весь дом вместе с кабелем до щита. Линию электропанелей он не отключает: у неё в этой же коробке свой автомат.',
    geometry: [
      box(x - half, y0, face + 0.001, x + half, y1, face + depth),
      box(x - 0.13, 0.84, face + depth, x - 0.05, 0.96, face + depth + 0.02),
    ],
    addedBy: op,
    look: { color: '#aeb7bd', pattern: 'metal' },
    facts: { Место: 'под шкафом счётчика', 'В смете': 'нет отдельной строки' },
  })
  // It is laid before the plaster, the cabinet comes at the end.
  const main = tube(
    [
      v3(x, CABLE_Y, face),
      v3(x, CABLE_Y, wallZ),
      v3(board.x, CABLE_Y, wallZ),
      v3(board.x, CABLE_Y, board.z),
      board,
    ],
    0.012,
  )
  const mainLength = runLength([main])
  add({
    id: 'cable.supply',
    kind: 'cable',
    layer: 'electrical',
    ru: 'Кабель от счётчика к щиту',
    en: 'Main supply cable',
    material: 'copper-cable',
    description:
      'Через него идёт весь ток дома, поэтому он самый толстый. Проходит сквозь стену рядом со шкафом счётчика.',
    geometry: [main],
    addedBy: 'mep.cables',
    takeoff: [
      ...pair('copper-cable', 'work-cabling', mainLength, 'длина от счётчика до щита', {
        Длина: [mainLength, 'м'],
      }),
      material('conduit', mainLength, 'длина кабеля', { Длина: [mainLength, 'м'] }),
    ],
    facts: { Длина: `${n(mainLength, 1)} м`, Сечение: 'подбирает электрик по нагрузке' },
  })
}
