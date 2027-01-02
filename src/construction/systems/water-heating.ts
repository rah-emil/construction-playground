/**
 * Devices beside the solar water heater: the cold water tank, the pressure set, the electric heater inside the hot
 * tank and its switch in the corridor. Water goes from the street to the cold tank, then through the pump to the
 * manifold. The straight pipe from the street to the manifold stays as a closed bypass.
 */
import type { Primitive, Vec3 } from '@/domain/geometry'
import { formatNumber as n } from '@/utils/units'
import type { BuildContext } from '../context'
import { box, cyl, runLength, tube, v3 } from '../elements/shapes'
import { material, pair, type Inputs } from '../elements/takeoff'
import { facingBox, facingPoint, roomById, roomSides, type Plan } from '../plan'
import { waterBreakerBottom } from './board'
import type { HouseLayout } from './layout'
import type { RoofSurfaces } from './roof'

const COLD_TANK = { radius: 0.4, height: 1.05 } as const
const SWITCH_Y = 1.05
/** Depth of a chase in the wall and radius of a cable, as for the lines to the rooms, m. */
const CHASE = 0.008
const R = 0.0055
const PIPE = 0.014
const noLine = { 'В смете': 'нет отдельной строки' }

/** Plan positions. The plinths are cast before the waterproofing, so `solar.ts` needs them as well. */
export function waterDevices(plan: Plan, heaterX: number) {
  const x = heaterX + 2.75
  return {
    coldTank: { x, z: plan.width - 2.6, plinth: 0.45 },
    pump: { x, z: plan.width - 1.6, plinth: 0.28 },
  }
}

export interface HeaterPlace {
  /** West end of the collectors. */
  x: number
  tankY: number
  tankZ: number
  /** Tops of the plinths. */
  coldBase: number
  pumpBase: number
}

export function buildWaterHeating(
  ctx: BuildContext,
  layout: HouseLayout,
  roof: RoofSurfaces,
  place: HeaterPlace,
): void {
  const { add, plan, levels } = ctx
  const tech = roomById(plan, 'technical')
  const { manifoldZ: mz, entryZ, panelZ } = layout.technical
  const { coldTank: cold, pump } = waterDevices(plan, place.x)
  const op = 'solar.thermal' as const
  /** A point above the finished roof. */
  const above = (x: number, z: number, h: number) => v3(x, roof.top(x, z) + h, z)

  const tankTop = place.coldBase + COLD_TANK.height
  add({
    id: 'water.cold-tank',
    kind: 'appliance',
    layer: 'plumbing',
    ru: 'Бак холодной воды',
    en: 'Cold water storage tank',
    material: 'cold-water-tank',
    description:
      'Запас на день без воды в уличной трубе. Бак ничего не греет. Вода заходит сверху через поплавковый клапан: набралось до отметки, и он закрылся. Крышка плотная, стенки не пропускают свет, иначе в воде растут водоросли.',
    geometry: [
      cyl(v3(cold.x, place.coldBase, cold.z), v3(cold.x, tankTop, cold.z), COLD_TANK.radius),
      cyl(v3(cold.x, tankTop, cold.z), v3(cold.x, tankTop + 0.06, cold.z), 0.22, 0.18),
      // The overflow.
      tube(
        [
          v3(cold.x + COLD_TANK.radius - 0.02, tankTop - 0.08, cold.z),
          v3(cold.x + COLD_TANK.radius + 0.06, tankTop - 0.08, cold.z),
          v3(cold.x + COLD_TANK.radius + 0.06, place.coldBase, cold.z),
        ],
        PIPE,
      ),
    ],
    addedBy: op,
    takeoff: pair('cold-water-tank', 'work-device', 1, 'количество', { Количество: [1, 'шт'] }),
    facts: {
      Объём: 'около 500 л, условно',
      Вес: 'полный бак весит более 500 кг: место задаёт конструктор',
    },
  })

  const by = place.pumpBase
  add({
    id: 'water.pump',
    kind: 'appliance',
    layer: 'plumbing',
    ru: 'Насос с гидробаком',
    en: 'Pressure set: pump and vessel',
    material: 'pressure-set',
    description:
      'Его часто принимают за компрессор. Он ничего не греет, а создаёт напор: бак стоит всего на несколько метров выше душа, и сама вода давит слабо. Открыли кран, давление упало, насос включился. Синий гидробак держит немного воды под давлением, чтобы насос реже включался при мелкой утечке.',
    geometry: [
      // The vessel lies, the motor stands on it.
      cyl(v3(pump.x - 0.18, by + 0.15, pump.z), v3(pump.x + 0.14, by + 0.15, pump.z), 0.12),
      box(pump.x - 0.12, by, pump.z - 0.1, pump.x - 0.08, by + 0.06, pump.z + 0.1),
      box(pump.x + 0.06, by, pump.z - 0.1, pump.x + 0.1, by + 0.06, pump.z + 0.1),
      cyl(v3(pump.x - 0.16, by + 0.34, pump.z), v3(pump.x + 0.08, by + 0.34, pump.z), 0.07),
      cyl(v3(pump.x, by + 0.26, pump.z), v3(pump.x, by + 0.3, pump.z), 0.04),
      // The pressure switch.
      box(pump.x + 0.09, by + 0.28, pump.z - 0.04, pump.x + 0.17, by + 0.38, pump.z + 0.04),
    ],
    addedBy: op,
    takeoff: pair('pressure-set', 'work-device', 1, 'количество', { Количество: [1, 'шт'] }),
    facts: { Питание: 'своя линия от щита', 'Без света': 'не работает: тогда открывают перемычку' },
  })
  add({
    id: 'water.pump-cover',
    kind: 'device',
    layer: 'plumbing',
    ru: 'Навес над насосом',
    en: 'Pump cover',
    look: { color: '#a7b0b6', pattern: 'metal' },
    description:
      'Закрывает насос от солнца и дождя. Навес помогает, только если инструкция разрешает насосу улицу. Иначе насос ставят в доме.',
    geometry: [
      box(pump.x - 0.27, by + 0.48, pump.z - 0.22, pump.x + 0.27, by + 0.5, pump.z + 0.22),
      box(pump.x - 0.27, by, pump.z - 0.22, pump.x - 0.255, by + 0.48, pump.z + 0.22),
      // The east side stays open: the pump needs air and can be seen.
      box(pump.x + 0.245, by, pump.z - 0.22, pump.x + 0.27, by + 0.48, pump.z - 0.195),
      box(pump.x + 0.245, by, pump.z + 0.195, pump.x + 0.27, by + 0.48, pump.z + 0.22),
    ],
    addedBy: op,
    facts: noLine,
  })

  // Water: the riser from the street pipe, the suction and the way back to the manifold along the north parapet.
  const riserX = tech.x0 + 0.16
  const fillX = cold.x + 0.34
  const fillZ = cold.z + cold.plinth + 0.05
  const backX = tech.x0 + 0.2
  const backZ = entryZ - 0.07
  const pipes = [
    tube(
      [
        v3(riserX, 0.75, entryZ),
        above(riserX, entryZ, 0.04),
        above(fillX, entryZ, 0.04),
        above(fillX, fillZ, 0.04),
        v3(fillX, tankTop - 0.08, fillZ),
        v3(cold.x + 0.2, tankTop - 0.08, cold.z + 0.33),
      ],
      PIPE,
    ),
    tube(
      [
        v3(cold.x, place.coldBase + 0.12, cold.z + COLD_TANK.radius - 0.03),
        v3(cold.x, by + 0.15, pump.z - 0.1),
      ],
      PIPE,
    ),
    tube(
      [
        v3(pump.x, by + 0.15, pump.z + 0.1),
        v3(pump.x, by + 0.15, pump.z + 0.34),
        above(pump.x, backZ, 0.13),
        above(backX, backZ, 0.13),
        above(backX, mz + 0.2, 0.13),
        v3(backX, 0.92, mz + 0.2),
      ],
      PIPE,
    ),
  ]
  const length = runLength(pipes)
  add({
    id: 'water.roof-pipes',
    kind: 'pipe',
    layer: 'plumbing',
    ru: 'Трубы холодной воды на крышу и обратно',
    en: 'Cold water pipes to the roof and back',
    material: 'pex-pipe',
    look: { color: '#3b82c4', pattern: 'plain' },
    description:
      'По одной трубе уличная вода поднимается в бак, по другой насос отдаёт её в коллектор дома. Отсюда же получает холодную воду бак горячей. Трубы на крыше утепляют и закрывают от солнца.',
    geometry: pipes,
    addedBy: op,
    takeoff: [
      ...pair('pex-pipe', 'work-water-pipe', length, 'Σ длина труб', { Длина: [length, 'м'] }),
      material('pipe-insulation', length, 'длина труб', { Длина: [length, 'м'] }),
    ],
    facts: { Длина: `${n(length, 1)} м` },
  })
  add({
    id: 'water.bypass',
    kind: 'device',
    layer: 'plumbing',
    ru: 'Кран мимо бака',
    en: 'Bypass valve',
    look: { color: '#c0392b', pattern: 'plain' },
    description:
      'Обычно закрыт: дом пьёт из бака через насос. Сломался насос или пропал свет, кран открывают, и уличная вода идёт в дом напрямую. Второй корпус рядом — обратный клапан: он не пускает воду из дома обратно в улицу.',
    geometry: [
      box(riserX - 0.03, 0.72, entryZ - 0.16, riserX + 0.03, 0.78, entryZ - 0.09),
      box(riserX - 0.008, 0.78, entryZ - 0.13, riserX + 0.008, 0.81, entryZ - 0.12),
      box(riserX - 0.008, 0.81, entryZ - 0.2, riserX + 0.008, 0.82, entryZ - 0.11),
      cyl(v3(riserX, 0.75, entryZ - 0.33), v3(riserX, 0.75, entryZ - 0.25), 0.028),
    ],
    addedBy: op,
    facts: { ...noLine, Положение: 'закрыт' },
  })

  add({
    id: 'water.tank-valve',
    kind: 'device',
    layer: 'plumbing',
    ru: 'Кран воды из бака',
    en: 'Stop valve of the stored water',
    look: { color: '#c0392b', pattern: 'plain' },
    description:
      'Обычно открыт. При протечке в доме мало закрыть главный кран: насос продолжит качать запас с крыши. Закройте и этот кран, и новая вода в дом не пойдёт. Остаток из труб и бака горячей воды ещё может вытечь.',
    geometry: [
      box(backX - 0.03, 1, mz + 0.17, backX + 0.03, 1.07, mz + 0.23),
      box(backX + 0.03, 1.027, mz + 0.192, backX + 0.05, 1.043, mz + 0.208),
      // The handle lies along the pipe: open.
      box(backX + 0.05, 1.02, mz + 0.192, backX + 0.06, 1.12, mz + 0.208),
    ],
    addedBy: op,
    facts: { ...noLine, Положение: 'открыт' },
  })

  const capY = place.tankY - 0.08
  add({
    id: 'solar.heater',
    kind: 'device',
    layer: 'solar',
    ru: 'Электрический нагреватель бака',
    en: 'Electric immersion heater',
    look: { color: '#d9482b', pattern: 'plain' },
    description:
      'Вот что греет воду зимой. Снаружи виден только колпак, под ним термостат и контакты, а сам нагреватель сидит внутри бака, как кипятильник. Его и включают выключателем в доме.',
    geometry: [cyl(v3(place.x + 0.05, capY, place.tankZ), v3(place.x + 0.11, capY, place.tankZ), 0.07)],
    addedBy: op,
    facts: { Мощность: 'около 3 кВт, типично для Кипра', 'В смете': 'внутри позиции «бак горячей воды»' },
  })

  // The switch beside the door of the technical room, on the corridor side.
  const corridorSide = roomSides(plan, roomById(plan, 'corridor')).find((s) => s.side === 'north')!
  const door = corridorSide.openings.find((o) => o.id === 'door-technical')!
  const su = door.u1 + 0.29
  const plate = (half: number, y0: number, y1: number, d0: number, d1: number) =>
    facingBox(corridorSide, su - half, su + half, y0, y1, d0, d1)
  add({
    id: 'device.water-heater',
    kind: 'device',
    layer: 'electrical',
    ru: 'Выключатель нагрева воды',
    en: 'Water heater switch',
    material: 'water-heater-switch',
    description:
      'Включает электрический нагреватель в баке на крыше, и больше ничего. Разрывает оба провода, фазу и ноль. Горит лампочка, значит выключатель включён. Греет ли бак в эту минуту, решает термостат.',
    geometry: [
      plate(0.04, SWITCH_Y - 0.04, SWITCH_Y + 0.04, 0.0175, 0.0295),
      plate(0.018, SWITCH_Y - 0.026, SWITCH_Y + 0.016, 0.0295, 0.035),
    ],
    addedBy: 'fit.electrical',
    takeoff: pair('water-heater-switch', 'work-device', 1, 'количество', { Количество: [1, 'шт'] }),
    facts: { Место: 'коридор, у двери технического помещения' },
  })
  add({
    id: 'device.water-heater-lamp',
    kind: 'device',
    layer: 'electrical',
    ru: 'Лампочка выключателя',
    en: 'Switch neon lamp',
    look: { color: '#e03131', pattern: 'plain' },
    description: 'Светится, пока включён выключатель. В модели она красная всегда, чтобы её было видно.',
    geometry: [plate(0.009, SWITCH_Y + 0.022, SWITCH_Y + 0.03, 0.0295, 0.032)],
    addedBy: 'fit.electrical',
    facts: { 'В смете': 'внутри позиции «выключатель нагрева воды»' },
  })

  // Cables in the walls and above the ceiling, below the lines to the rooms and the data lines.
  const east = roomSides(plan, tech).find((s) => s.side === 'east')!
  const south = roomSides(plan, tech).find((s) => s.side === 'south')!
  const top = levels.beamBottom - 0.0435
  const riseZ = mz - 0.15
  const heaterX = tech.x0 + 0.32
  const pumpX = tech.x0 + 0.35
  const overPipes = Math.max(roof.top(heaterX, riseZ), roof.top(place.x, place.tankZ)) + 0.17
  const underPipes = Math.max(roof.top(pumpX, riseZ), roof.top(place.x + 1.05, place.tankZ)) + 0.045
  const leave = (line: 'heater' | 'pump', y: number): Vec3[] => {
    const start = waterBreakerBottom(east, panelZ, line)
    return [start, { ...start, y }, facingPoint(east, start.z, y, CHASE)]
  }
  const inWall = (u: number, y: number) => facingPoint(south, u, y, CHASE)
  const contact = (u: number) => facingPoint(corridorSide, u, SWITCH_Y, 0.012)
  const heaterLine = leave('heater', 1.17)
  const [toSwitch, fromSwitch] = [su + 0.012, su - 0.012]
  const aside = south.face + south.dir * 0.06
  const heaterCable = [
    tube(
      [
        ...heaterLine,
        v3(heaterLine[2]!.x, 1.17, inWall(toSwitch, 0).z),
        inWall(toSwitch, 1.17),
        inWall(toSwitch, SWITCH_Y),
        contact(toSwitch),
      ],
      R,
    ),
    tube(
      [
        contact(fromSwitch),
        inWall(fromSwitch, SWITCH_Y),
        inWall(fromSwitch, top),
        v3(fromSwitch, top, aside),
        v3(heaterX, top, aside),
        v3(heaterX, top, riseZ),
        v3(heaterX, overPipes, riseZ),
      ],
      R,
    ),
  ]
  const pumpLine = leave('pump', 1.2)
  const pumpRise = panelZ - 1.05
  const pumpCable = [
    tube(
      [
        ...pumpLine,
        facingPoint(east, pumpRise, 1.2, CHASE),
        facingPoint(east, pumpRise, top, CHASE),
        v3(pumpX, top, pumpRise),
        v3(pumpX, top, riseZ),
        v3(pumpX, underPipes, riseZ),
      ],
      R,
    ),
  ]
  const cable = (id: string, ru: string, en: string, text: string, geometry: Primitive[], onRoof = false) => {
    const metres = runLength(geometry)
    const inputs: Inputs = { Длина: [metres, 'м'] }
    add({
      id,
      kind: 'cable',
      layer: 'electrical',
      ru,
      en,
      material: 'copper-cable',
      description: text,
      geometry,
      addedBy: onRoof ? op : 'mep.cables',
      takeoff: [
        ...pair('copper-cable', 'work-cabling', metres, 'длина трассы', inputs),
        material('conduit', metres, 'длина трассы', inputs),
      ],
      facts: { Длина: `${n(metres, 1)} м`, Сечение: 'подбирает электрик по нагрузке' },
    })
  }
  cable(
    'cable.water-heater',
    'Линия нагревателя воды',
    'Water heater line',
    'Идёт от своего автомата в щите к выключателю у двери, а от него на крышу к баку. Других приборов на ней нет: нагреватель берёт много тока и часами.',
    heaterCable,
  )
  cable(
    'cable.water-pump',
    'Линия насоса',
    'Pump line',
    'Отдельная линия от щита к насосу на крыше. Выключатель нагрева воды её не трогает: вода в кранах есть всегда, греем мы её или нет.',
    pumpCable,
  )
  const stand = place.x + 0.065
  const pumpEntry = pump.x - 0.15
  cable(
    'cable.water-roof',
    'Кабели на крыше: бак и насос',
    'Roof cables: heater and pump',
    'Последние метры к нагревателю и к насосу. На крыше кабель кладут в трубу, стойкую к солнцу, а у бака в термостойкой оболочке.',
    [
      tube(
        [
          v3(heaterX, overPipes, riseZ),
          v3(stand, overPipes, riseZ),
          v3(stand, overPipes, place.tankZ),
          v3(stand, capY - 0.06, place.tankZ),
        ],
        R,
      ),
      tube(
        [
          v3(pumpX, underPipes, riseZ),
          v3(pumpX, underPipes, place.tankZ),
          v3(pumpEntry, underPipes, place.tankZ),
          v3(pumpEntry, underPipes, pump.z + pump.plinth + 0.04),
          v3(pumpEntry, by + 0.34, pump.z + pump.plinth + 0.04),
          v3(pumpEntry, by + 0.34, pump.z + 0.05),
        ],
        R,
      ),
    ],
    true,
  )
}
