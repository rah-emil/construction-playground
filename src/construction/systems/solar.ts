import type { Primitive } from '@/domain/geometry'
import { degToRad, formatNumber as n } from '@/utils/units'
import type { BuildContext } from '../context'
import { rect } from '../elements/rects'
import { box, cyl, gridSolid, runLength, slab, tube, v3 } from '../elements/shapes'
import { equipment, material, pair, work } from '../elements/takeoff'
import { roomById } from '../plan'
import type { HouseLayout } from './layout'
import { METER_CABINET, SUPPLY_BOX } from './power-supply'
import { COPING, type RoofSurfaces } from './roof'
import { buildWaterHeating, waterDevices } from './water-heating'

const PV = {
  width: 1.72,
  height: 1.13,
  tilt: 15,
  perRow: 6,
  gap: 0.04,
  thickness: 0.035,
  clear: 0.22,
} as const
/** Heights of the devices on the front of the box beside the meter, and the depth of the contactor, m. */
const PV_BREAKER = { y0: 0.84, y1: 0.96 } as const
const CONTACTOR = { y0: 0.74, y1: 0.82, depth: 0.04 } as const
const COLLECTOR = { width: 1, length: 2, tilt: 40, thickness: 0.08, clear: 0.2 } as const

export function buildSolar(ctx: BuildContext, layout: HouseLayout, roof: RoofSurfaces): void {
  const { add, plan, params, facade, levels } = ctx
  const L = plan.length
  // Upstands cross the waterproofing: they start on the screed and end above the gravel.
  const supports: Primitive[] = []
  const foot = (x: number, z: number, size = 0.1) => {
    const top = roof.top(x, z) + 0.05
    supports.push(slab(rect(x - size, z - size, x + size, z + size), roof.screed(x, z) + 0.005, top))
    return top
  }

  // PV rows face the terrace side. Fewer modules fill the southern rows first.
  const rows = Math.ceil(params.pvPanels / PV.perRow)
  const rowStart = [0.8, 2.45, plan.axesZ[1]!]
  const depth = PV.height * Math.cos(degToRad(PV.tilt))
  const rise = PV.height * Math.sin(degToRad(PV.tilt))
  const x0 = (L - PV.perRow * (PV.width + PV.gap)) / 2
  const modules: Primitive[] = []
  const frames: Primitive[] = []
  for (let r = 0; r < rows; r++) {
    const count = Math.floor(params.pvPanels / rows) + (r < params.pvPanels % rows ? 1 : 0)
    const z0 = rowStart[r]!
    const base = roof.top(L / 2, z0) + PV.clear
    for (let i = 0; i < count; i++) {
      const x = x0 + i * (PV.width + PV.gap)
      const top = (_x: number, z: number) => base + PV.thickness + ((z - z0) * rise) / depth
      modules.push(
        gridSolid(rect(x, z0, x + PV.width, z0 + depth), 1, 1, top, (a, z) => top(a, z) - PV.thickness),
      )
    }
    for (let i = 0; i <= count; i++) {
      const x = x0 + i * (PV.width + PV.gap) - PV.gap / 2
      const front = foot(x, z0 + 0.12, 0.09)
      const back = foot(x, z0 + depth - 0.12, 0.09)
      const at = (z: number) => base + ((z - z0) * rise) / depth - 0.015
      frames.push(
        cyl(v3(x, front, z0 + 0.12), v3(x, at(z0 + 0.12), z0 + 0.12), 0.015),
        cyl(v3(x, back, z0 + depth - 0.12), v3(x, at(z0 + depth - 0.12), z0 + depth - 0.12), 0.015),
        cyl(v3(x, at(z0), z0), v3(x, at(z0 + depth), z0 + depth), 0.015),
      )
    }
  }

  // Thermosiphon heater: the tank stands higher than the collectors.
  const tech = roomById(plan, 'technical')
  const cx = Math.max(1.1, tech.x0 + 0.7)
  const cz = plan.width - 2.75
  const cDepth = COLLECTOR.length * Math.cos(degToRad(COLLECTOR.tilt))
  const cRise = COLLECTOR.length * Math.sin(degToRad(COLLECTOR.tilt))
  const cBase = roof.top(cx + 1, cz) + COLLECTOR.clear
  const heaterFeet = [cx + 0.1, cx + 1.95].flatMap((x) =>
    [cz + 0.12, cz + cDepth, cz + cDepth + 0.55].map((z) => ({ x, z, top: foot(x, z) })),
  )
  const water = waterDevices(plan, cx)
  const coldBase = foot(water.coldTank.x, water.coldTank.z, water.coldTank.plinth)
  const pumpBase = foot(water.pump.x, water.pump.z, water.pump.plinth)
  add({
    id: 'solar.supports',
    kind: 'device',
    layer: 'solar',
    ru: 'Опоры оборудования на крыше',
    en: 'Solar supports',
    material: 'ready-mix-concrete',
    description:
      'Бетонные тумбы ставят до гидроизоляции, и ковёр заводят на них. Если сверлить готовую крышу, она почти наверняка потечёт.',
    geometry: supports,
    addedBy: 'solar.supports',
    takeoff: pair('ready-mix-concrete', 'work-concreting', supportVolume(supports), 'Σ сторона² × высота', {
      Количество: [supports.length, 'шт'],
      Объём: [supportVolume(supports), 'м³'],
    }),
    facts: {
      Количество: String(supports.length),
      Нагрузка: 'бак с водой весит сотни килограммов: его место задаёт конструктор',
    },
  })

  const plates: Primitive[] = [0, 1].map((i) => {
    const x = cx + i * (COLLECTOR.width + 0.05)
    const top = (_x: number, z: number) => cBase + COLLECTOR.thickness + ((z - cz) * cRise) / cDepth
    return gridSolid(
      rect(x, cz, x + COLLECTOR.width, cz + cDepth),
      1,
      1,
      top,
      (a, z) => top(a, z) - COLLECTOR.thickness,
    )
  })
  const op = 'solar.thermal' as const
  add({
    id: 'solar.collector',
    kind: 'solar-panel',
    layer: 'solar',
    ru: 'Солнечные коллекторы',
    en: 'Solar thermal collectors',
    material: 'solar-collector',
    description:
      'Чёрная пластина под стеклом греет воду для душа и кухни. Это не электричество: коллектор даёт только тепло.',
    geometry: plates,
    addedBy: op,
    takeoff: [
      material('solar-collector', 2, 'количество', { Количество: [2, 'шт'] }),
      work('work-solar-thermal', 1, 'один комплект', { Комплект: [1, 'компл.'] }),
      equipment('eq-crane', 2, 'подъём бака и панелей', { Время: [2, 'ч'] }),
    ],
    facts: { Площадь: '4,0 м²', Наклон: `${COLLECTOR.tilt}° (учебное значение)` },
  })
  const tankY = cBase + cRise + 0.38
  const tankZ = cz + cDepth + 0.27
  const legs = heaterFeet.map((f) => {
    const collector = f.z < cz + cDepth - 0.01
    return cyl(
      v3(f.x, f.top, f.z),
      v3(f.x, collector ? cBase + ((f.z - cz) * cRise) / cDepth : tankY - 0.2, f.z),
      0.02,
    )
  })
  add({
    id: 'solar.tank',
    kind: 'appliance',
    layer: 'solar',
    ru: 'Бак горячей воды',
    en: 'Hot water tank',
    material: 'hot-water-tank',
    description:
      'Хранит нагретую воду до вечера. Бак выше коллекторов, и вода ходит по кругу сама, без насоса.',
    geometry: [
      cyl(v3(cx + 0.1, tankY, tankZ), v3(cx + 1.95, tankY, tankZ), 0.27),
      ...legs,
      tube(
        [
          v3(cx + 0.02, cBase + cRise, cz + cDepth - 0.03),
          v3(cx + 0.02, tankY + 0.1, tankZ),
          v3(cx + 0.12, tankY + 0.1, tankZ),
        ],
        0.015,
      ),
      tube(
        [
          v3(cx + 2.1, cBase + 0.1, cz + 0.05),
          v3(cx + 2.1, cBase + 0.1 + cRise, cz + cDepth),
          v3(cx + 2.1, tankY - 0.1, tankZ),
          v3(cx + 1.93, tankY - 0.1, tankZ),
        ],
        0.015,
      ),
    ],
    addedBy: op,
    takeoff: [material('hot-water-tank', 1, 'количество', { Количество: [1, 'шт'] })],
    facts: { Объём: '300 л, условно', Резерв: 'внутри электрический нагреватель на пасмурные дни' },
  })
  // Pipes go down along the west wall of the technical room to the manifold.
  const mz = layout.technical.manifoldZ
  const pipes = [-0.05, 0.05].map((d) =>
    tube(
      [
        v3(cx + 0.5 + d, tankY - 0.25, tankZ),
        v3(cx + 0.5 + d, roof.top(cx, tankZ) + 0.12, tankZ),
        v3(tech.x0 + 0.2, roof.top(cx, tankZ) + 0.12, mz + d),
        v3(tech.x0 + 0.2, 0.92, mz + d),
      ],
      0.014,
    ),
  )
  const length = runLength(pipes)
  add({
    id: 'solar.pipes',
    kind: 'pipe',
    layer: 'solar',
    ru: 'Трубы к водонагревателю',
    en: 'Solar water pipes',
    material: 'pex-pipe',
    description:
      'Холодная вода идёт в бак, горячая возвращается в дом. Трубы на крыше утепляют: зимой тепло теряется, летом вода перегревается. Это трубы между баком и домом; годится ли пластик у самого бака, смотрят в инструкции водонагревателя. В контуре коллектора обычный PEX не ставят.',
    geometry: pipes,
    addedBy: op,
    takeoff: [
      ...pair('pex-pipe', 'work-water-pipe', length, 'Σ длина двух труб', { Длина: [length, 'м'] }),
      material('pipe-insulation', length, 'длина труб', { Длина: [length, 'м'] }),
    ],
    facts: { Длина: `${n(length, 1)} м` },
  })

  buildWaterHeating(ctx, layout, roof, { x: cx, tankY, tankZ, coldBase, pumpBase })

  if (params.pvPanels === 0) return
  add({
    id: 'solar.pv',
    kind: 'solar-panel',
    layer: 'solar',
    ru: 'Солнечные электропанели',
    en: 'PV modules',
    material: 'pv-module',
    description:
      'Превращают свет в электричество. Тень даже на одной панели снижает выработку, поэтому ряды раздвигают.',
    geometry: [...modules, ...frames],
    addedBy: 'solar.pv',
    takeoff: [
      ...pair('pv-module', 'work-pv', params.pvPanels, 'количество из параметров дома', {
        Количество: [params.pvPanels, 'шт'],
      }),
      equipment('eq-crane', 1, 'подъём панелей', { Время: [1, 'ч'] }),
    ],
    facts: {
      Количество: String(params.pvPanels),
      'Размер панели': '1,72 × 1,13 м',
      Наклон: `${PV.tilt}° (учебное значение)`,
    },
  })
  // The inverter hangs outside on the north wall, beside the meter and clear of its cabinet: in the shade at
  // noon all year, with air around it and a short cable to the breaker of the modules.
  const { meterX } = layout.technical
  const face = plan.width + facade.total
  const u = meterX + METER_CABINET.half + 0.37
  // Low enough to reach both switches from the ground, and under the deck of the scaffold.
  const inverter = { y0: 1, y1: 1.43 }
  const dcSwitch = { y0: 1.53, y1: 1.65 }
  const acSwitch = { y0: 0.83, y1: 0.93 }
  /** The cables run along the outside of the wall, clear of the cap of the parapet. */
  const cableZ = face + 0.06
  const at = (y: number) => v3(u, y, cableZ)
  const onWall = (half: number, y0: number, y1: number, d0: number, d1: number) =>
    box(u - half, y0, face + d0, u + half, y1, face + d1)
  add({
    id: 'solar.inverter',
    kind: 'device',
    layer: 'solar',
    ru: 'Инвертор',
    en: 'PV inverter',
    material: 'pv-inverter',
    look: { color: '#f1f3f4', pattern: 'plain' },
    description:
      'Делает из постоянного тока панелей обычный ток розетки. Сверху в него входит кабель с крыши, снизу выходит кабель к счётчику. При отключении сети он сам останавливается, чтобы не ударить током ремонтников. В доме без солнечных панелей такого прибора нет.',
    geometry: [
      onWall(0.17, inverter.y0, inverter.y1, 0.02, 0.17),
      onWall(0.06, inverter.y0 + 0.26, inverter.y0 + 0.34, 0.17, 0.174),
    ],
    addedBy: 'solar.pv',
    takeoff: pair('pv-inverter', 'work-device', 1, 'количество', { Количество: [1, 'шт'] }),
  })
  const noLine = { 'В смете': 'нет отдельной строки' }
  add({
    id: 'solar.inverter-light',
    kind: 'device',
    layer: 'solar',
    ru: 'Индикатор инвертора',
    en: 'Inverter status light',
    look: { color: '#2fb344', pattern: 'plain' },
    description:
      'По нему видно, работает ли инвертор. Цвет и мигание у каждой модели свои: таблица есть в её инструкции.',
    geometry: [onWall(0.05, inverter.y0 + 0.17, inverter.y0 + 0.19, 0.17, 0.176)],
    addedBy: 'solar.pv',
    facts: noLine,
  })
  add({
    id: 'solar.isolators',
    kind: 'device',
    layer: 'solar',
    ru: 'Выключатели инвертора',
    en: 'DC and AC isolators',
    look: { color: '#d9b32c', pattern: 'plain' },
    description:
      'Верхний отключает постоянный ток с крыши, нижний переменный ток к счётчику. Перед снятием инвертора электрик отключает обе стороны. Кабель с крыши до верхнего выключателя днём всё равно под напряжением.',
    geometry: [dcSwitch, acSwitch].flatMap(({ y0, y1 }) => [
      onWall(0.05, y0, y1, 0.005, 0.12),
      onWall(0.012, y0 + 0.03, y1 - 0.03, 0.12, 0.135),
    ]),
    addedBy: 'solar.pv',
    facts: noLine,
  })
  const acX = meterX + 0.1
  // Along the wall below the cabinet and into the box at the contactor, which comes before the breaker.
  const acY = CONTACTOR.y0 + 0.04
  const ac = [
    tube([at(inverter.y0), at(acSwitch.y1)], 0.008),
    tube([at(acSwitch.y0), at(acY), v3(acX, acY, cableZ)], 0.008),
  ]
  const acLength = runLength(ac)
  add({
    id: 'solar.ac-cable',
    kind: 'cable',
    layer: 'solar',
    ru: 'Кабель от инвертора к счётчику',
    en: 'Inverter AC cable',
    material: 'copper-cable',
    description:
      'Несёт переменный ток от инвертора к счётчику, через контактор и автомат панелей. Там он встречается с током сети, и в щит дома приходит уже общий ток. Пока коробок у счётчика нет, свободный конец ждёт подключения.',
    geometry: ac,
    addedBy: 'solar.pv',
    takeoff: [
      ...pair('copper-cable', 'work-cabling', acLength, 'длина трассы', { Длина: [acLength, 'м'] }),
      material('conduit', acLength, 'длина трассы', { Длина: [acLength, 'м'] }),
    ],
    facts: { Длина: `${n(acLength, 1)} м` },
  })
  add({
    id: 'solar.breaker',
    kind: 'device',
    layer: 'solar',
    ru: 'Автомат солнечных панелей',
    en: 'PV breaker at the meter',
    look: { color: '#d9b32c', pattern: 'plain' },
    description:
      'Отдельный автомат линии панелей. Стоит рядом с вводным, а не за ним: вводной его не отключает. Здесь солнечный ток присоединяется к дому: часть уходит в щит, излишек через счётчик в сеть.',
    geometry: [
      box(
        acX - 0.05,
        PV_BREAKER.y0,
        face + SUPPLY_BOX.depth,
        acX + 0.03,
        PV_BREAKER.y1,
        face + SUPPLY_BOX.depth + 0.02,
      ),
    ],
    // It sits on the box of the main breaker, which comes with the meter.
    addedBy: 'ug.connections',
    facts: noLine,
  })
  // The remote switch-off of the grid operator: receiver beside the meter, contactor in the line of the modules.
  // Both sit on the boxes that come with the meter.
  const front = { cabinet: face + METER_CABINET.depth, box: face + SUPPLY_BOX.depth }
  const receiver = { x0: meterX + 0.12, x1: meterX + 0.21, y0: 1.42, y1: 1.56, depth: 0.05 }
  const contactor = { x0: acX - 0.05, x1: acX + 0.03, ...CONTACTOR }
  add({
    id: 'solar.receiver',
    kind: 'device',
    layer: 'solar',
    ru: 'Приёмник команд EAC',
    en: 'Remote control receiver',
    look: { color: '#f1f3f4', pattern: 'plain' },
    description:
      'Ловит команду сетевой компании и снимает питание с контактора. Тогда панели отключаются, а дом остаётся на токе из сети. Приёмник ставит и настраивает EAC.',
    geometry: [
      box(receiver.x0, receiver.y0, front.cabinet, receiver.x1, receiver.y1, front.cabinet + receiver.depth),
    ],
    addedBy: 'ug.connections',
    facts: { ...noLine, Чей: 'сети (EAC)', Место: 'у счётчика; вид и размер учебные' },
  })
  const linkX = (contactor.x0 + contactor.x1) / 2
  const wireX = (receiver.x0 + receiver.x1) / 2
  const wireY = (contactor.y0 + contactor.y1) / 2
  const bend = METER_CABINET.y0 - 0.02
  add({
    id: 'solar.contactor',
    kind: 'device',
    layer: 'solar',
    ru: 'Контактор линии панелей',
    en: 'PV contactor',
    look: { color: '#c0392b', pattern: 'plain' },
    description:
      'Выключатель, которым управляет провод от приёмника. Есть напряжение на проводе: линия панелей замкнута. Пропало: разомкнута. Линия дома идёт мимо него. Хозяин его не открывает.',
    geometry: [
      box(contactor.x0, contactor.y0, front.box, contactor.x1, contactor.y1, front.box + contactor.depth),
      tube(
        [
          v3(wireX, receiver.y0, front.cabinet + 0.015),
          v3(wireX, bend, front.cabinet + 0.015),
          v3(wireX, bend, front.box + 0.015),
          v3(wireX, wireY, front.box + 0.015),
          v3(contactor.x1, wireY, front.box + 0.015),
        ],
        0.005,
      ),
      // On to the breaker of the modules above it.
      tube([v3(linkX, contactor.y1, front.box + 0.01), v3(linkX, PV_BREAKER.y0, front.box + 0.01)], 0.008),
    ],
    addedBy: 'ug.connections',
    facts: { ...noLine, Чей: 'хозяина дома', Место: 'в коробке у счётчика; вид и размер учебные' },
  })
  const zs = 0.6
  // Under the tank, between its feet, then over the parapet: the roof is not drilled.
  const north = plan.width - 0.4
  const x = cx + 1.05
  const yr = Math.max(roof.top(x, zs), roof.top(x, north), roof.top(u, north)) + 0.08
  const over = levels.parapetTop + COPING + 0.02
  const inner = plan.width - 0.26
  // Between the west edge of the modules and the drain.
  const west = Math.max(0.35, x0 - 0.3)
  const roofCable = tube(
    [
      // Starts under the first module.
      v3(x0 + 0.1, yr + 0.1, 0.86),
      v3(x0 + 0.1, yr + 0.1, zs),
      v3(x0 + 0.1, yr, zs),
      v3(west, yr, zs),
      v3(west, yr, cz - 0.3),
      v3(x, yr, cz - 0.3),
      v3(x, yr, north),
      v3(u, yr, north),
      v3(u, yr, inner),
      v3(u, over, inner),
      v3(u, over, cableZ),
      at(dcSwitch.y1),
    ],
    0.012,
  )
  const cables = [roofCable, tube([at(dcSwitch.y0), at(inverter.y1)], 0.012)]
  const cableLength = runLength(cables)
  add({
    id: 'solar.pv-cable',
    kind: 'cable',
    layer: 'solar',
    ru: 'Кабель солнечных панелей',
    en: 'PV cable',
    material: 'copper-cable',
    description:
      'Линия постоянного тока от крыши до инвертора. Идёт через парапет и вниз по стене. Пока светит солнце, она под напряжением, поэтому у неё есть свой выключатель.',
    geometry: cables,
    addedBy: 'solar.pv',
    takeoff: [
      ...pair('copper-cable', 'work-cabling', cableLength, 'длина трассы', { Длина: [cableLength, 'м'] }),
      material('conduit', cableLength, 'длина трассы', { Длина: [cableLength, 'м'] }),
    ],
    facts: { Длина: `${n(cableLength, 1)} м` },
  })
}

const supportVolume = (boxes: Primitive[]) =>
  boxes.reduce((s, b) => s + (b.type === 'box' ? b.size.x * b.size.y * b.size.z : 0), 0)
