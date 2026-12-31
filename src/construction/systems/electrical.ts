import type { Primitive, Vec3 } from '@/domain/geometry'
import type { Room } from '@/domain/building'
import { formatNumber as n } from '@/utils/units'
import type { BuildContext } from '../context'
import { cyl, runLength, tube, v3 } from '../elements/shapes'
import { material, pair, work } from '../elements/takeoff'
import { facingBox, facingPoint, roomById, roomSides, type RoomId } from '../plan'
import { lightGroup, roomEntry, wallGroup } from './cable-routes'
import { lightPoints, switchSpot, wallSpots, type HouseLayout, type Spot, besideColumns } from './layout'

const SOCKETS: Record<RoomId, number> = {
  living: 9,
  'bedroom-1': 6,
  'bedroom-2': 5,
  'bedroom-3': 5,
  'bathroom-1': 1,
  'bathroom-2': 1,
  technical: 3,
  corridor: 2,
  hall: 2,
}
const SOCKET_Y = 0.45
const SWITCH_Y = 1.05
const CHASE = 0.008
const R = 0.006

const socketHeight = (room: Room) => (room.wet ? 1.2 : SOCKET_Y)

function roomDevices(ctx: BuildContext, room: Room): { sockets: Spot[]; control: Spot | null } {
  return { sockets: wallSpots(ctx, room, SOCKETS[room.id as RoomId]), control: switchSpot(ctx, room) }
}

export function buildElectrical(ctx: BuildContext, layout: HouseLayout): void {
  const { add, plan, levels } = ctx
  const tech = roomById(plan, 'technical')
  const corridor = roomById(plan, 'corridor')
  const wall = roomSides(plan, tech).find((s) => s.side === 'east')!
  const pz = layout.technical.panelZ
  const yc = levels.beamBottom - 0.012
  const zc = corridor.z1 - 0.25
  add({
    id: 'electrical.panel',
    kind: 'electrical-panel',
    layer: 'electrical',
    ru: 'Электрический щит',
    en: 'Distribution board',
    material: 'distribution-board',
    description:
      'Делит дом на группы и отключает аварийную. Автомат защищает кабель от перегрева, а УЗО — человека от утечки тока.',
    geometry: [
      facingBox(wall, pz - 0.22, pz + 0.22, 1.25, 1.95, 0.02, 0.13),
      facingBox(wall, pz - 0.18, pz + 0.18, 1.35, 1.6, 0.13, 0.135),
    ],
    addedBy: 'mep.cables',
    takeoff: pair('distribution-board', 'work-panel', 1, 'количество', { Количество: [1, 'шт'] }),
    facts: { Место: 'техническое помещение', Высота: 'низ 1,10 м от пола' },
  })
  const riser = facingPoint(wall, pz, 1.95, 0.05)
  const hub = v3(riser.x, yc, zc)
  const trunk: Primitive[] = [
    tube(
      [
        v3(layout.technical.powerX, 0.4, layout.technical.entryZ),
        v3(layout.technical.powerX, 1.15, layout.technical.entryZ),
        v3(riser.x, 1.15, layout.technical.entryZ),
        v3(riser.x, 1.15, pz),
        v3(riser.x, 1.25, pz),
      ],
      0.012,
    ),
    tube([riser, v3(riser.x, yc, pz), hub], 0.02),
    tube([v3(corridor.x0 + 0.4, yc, zc), v3(corridor.x1 - 0.3, yc, zc)], 0.02),
  ]
  const trunkLength = runLength(trunk)
  add({
    id: 'cable.trunk',
    kind: 'cable',
    layer: 'electrical',
    ru: 'Главная кабельная трасса',
    en: 'Main cable route',
    material: 'conduit',
    description:
      'Общий путь кабелей от щита по коридору над потолком. Прямые понятные трассы помогают не просверлить кабель потом.',
    geometry: trunk,
    addedBy: 'mep.cables',
    takeoff: [
      material('conduit', trunkLength * 2, 'длина трассы × 2 трубы', {
        Длина: [trunkLength, 'м'],
        Труб: [2, 'шт'],
      }),
    ],
    facts: { Длина: `${n(trunkLength, 1)} м`, Кабели: 'посчитаны по комнатам' },
  })
  for (const room of plan.rooms) {
    const { sockets, control } = roomDevices(ctx, room)
    const cx = besideColumns(
      ctx,
      Math.min(Math.max((room.x0 + room.x1) / 2, corridor.x0 + 0.4), corridor.x1 - 0.3),
    )
    // Sockets and lights are two groups; the light group runs a little lower where they cross.
    const start = v3(cx, yc, zc)
    const lightStart = room.x0 >= corridor.x1 ? v3(cx, yc - 0.014, zc - 0.05) : v3(cx + 0.05, yc - 0.014, zc)
    const entry = roomEntry(room, corridor, start)
    const lightEntry = roomEntry(room, corridor, lightStart)
    const lights = lightPoints(room)
    const geometry = [
      ...wallGroup(
        ctx,
        room,
        entry,
        start,
        sockets.map((spot) => ({ spot, y: socketHeight(room) })),
      ),
      ...lightGroup(lightEntry, lightStart, lights),
      ...(control
        ? wallGroup(ctx, room, lightEntry, lightStart, [{ spot: control, y: SWITCH_Y }], 0.04)
        : []),
    ]
    const drawn = runLength(geometry)
    // Every group has its own cable from the board: two groups per room.
    const feed = 2 * (Math.abs(cx - hub.x) + pathLength([riser, v3(riser.x, yc, pz), hub]))
    const length = drawn + feed
    add({
      id: `cable.${room.id}`,
      kind: 'cable',
      layer: 'electrical',
      ru: `Кабели: ${room.name.ru.toLowerCase()}`,
      en: `Cables: ${room.name.en}`,
      material: 'copper-cable',
      description:
        'Розетки и свет питаются отдельными группами: если сработает один автомат, комната не останется в темноте. Трассы идут вдоль стен, опуски строго вертикальные: так кабель легко найти.',
      geometry,
      addedBy: 'mep.cables',
      takeoff: [
        ...pair('copper-cable', 'work-cabling', length, 'трасса в комнате + 2 линии до щита', {
          'Трасса в комнате': [drawn, 'м'],
          'Две линии до щита': [feed, 'м'],
        }),
        material('conduit', drawn, 'трасса в комнате', { Длина: [drawn, 'м'] }),
      ],
      facts: { Длина: `${n(length, 1)} м`, Сечение: 'подбирает электрик по нагрузке' },
    })
    const face = room.wet ? 0.0305 : 0.0175 // in front of the tile or the paint
    const plates: Primitive[] = sockets.map((s) =>
      facingBox(
        s.side,
        s.u - 0.04,
        s.u + 0.04,
        socketHeight(room) - 0.04,
        socketHeight(room) + 0.04,
        face,
        face + 0.012,
      ),
    )
    if (control)
      plates.push(
        facingBox(
          control.side,
          control.u - 0.04,
          control.u + 0.04,
          SWITCH_Y - 0.04,
          SWITCH_Y + 0.04,
          face,
          face + 0.012,
        ),
      )
    add({
      id: `device.${room.id}`,
      kind: 'device',
      layer: 'electrical',
      ru: `Розетки и выключатели: ${room.name.ru.toLowerCase()}`,
      en: `Sockets and switches: ${room.name.en}`,
      material: 'socket-switch',
      description:
        'Место розеток выбирают по мебели. Мало розеток — будут удлинители, а они часто перегреваются.',
      geometry: plates,
      addedBy: 'fit.electrical',
      takeoff: pair('socket-switch', 'work-device', plates.length, 'розетки + выключатели', {
        Розетки: [sockets.length, 'шт'],
        Выключатели: [control ? 1 : 0, 'шт'],
      }),
      facts: {
        Розеток: String(sockets.length),
        'Высота розеток': `${n(socketHeight(room) - levels.finishedFloor)} м от пола`,
      },
    })
    add({
      id: `luminaire.${room.id}`,
      kind: 'device',
      layer: 'electrical',
      ru: `Светильники: ${room.name.ru.toLowerCase()}`,
      en: `Luminaires: ${room.name.en}`,
      material: 'luminaire',
      description: room.wet
        ? 'Светильник для влажного помещения с защитой от брызг.'
        : 'Светодиодные светильники дают ровный свет и мало греются.',
      geometry: lights.map((l) =>
        cyl(v3(l.x, levels.ceiling - 0.045, l.z), v3(l.x, levels.ceiling - 0.003, l.z), 0.14),
      ),
      addedBy: 'fit.electrical',
      takeoff: pair('luminaire', 'work-device', lights.length, 'количество', {
        Количество: [lights.length, 'шт'],
      }),
    })
  }
  buildLowCurrent(ctx, layout)
  const rooms = ['living', 'bedroom-1', 'bedroom-2', 'bedroom-3', 'corridor'] as const
  add({
    id: 'detector.smoke',
    kind: 'device',
    layer: 'electrical',
    ru: 'Датчики дыма',
    en: 'Smoke detectors',
    material: 'smoke-detector',
    description:
      'Будят людей, пока выход ещё не заполнен дымом. Ночью человек запаха дыма обычно не чувствует.',
    geometry: rooms.map((id) => {
      const r = roomById(plan, id)
      const x = (r.x0 + r.x1) / 2 + 0.45
      const z = (r.z0 + r.z1) / 2 + (id === 'corridor' ? 0 : 0.35)
      return cyl(v3(x, levels.ceiling - 0.04, z), v3(x, levels.ceiling - 0.003, z), 0.06)
    }),
    addedBy: 'fit.detectors',
    takeoff: pair('smoke-detector', 'work-device', rooms.length, 'количество помещений', {
      Количество: [rooms.length, 'шт'],
    }),
    facts: { Помещения: 'спальни, гостиная, коридор', Кухня: 'у плиты ставят тепловой датчик' },
  })
}

const pathLength = (points: Vec3[]) => runLength([tube(points, R)])

function buildLowCurrent(ctx: BuildContext, layout: HouseLayout): void {
  const { add, plan, levels } = ctx
  const tech = roomById(plan, 'technical')
  const corridor = roomById(plan, 'corridor')
  const wall = roomSides(plan, tech).find((s) => s.side === 'east')!
  const u = layout.technical.panelZ - 0.75
  const y = levels.beamBottom - 0.03
  const zc = corridor.z1 - 0.5
  add({
    id: 'data.router',
    kind: 'device',
    layer: 'low-current',
    ru: 'Слаботочный шкаф',
    en: 'Data cabinet',
    description:
      'Здесь сходятся интернет, телевидение и домофон. Отдельный шкаф держит их подальше от силовых кабелей и помех.',
    geometry: [facingBox(wall, u - 0.2, u + 0.2, 1.4, 1.9, 0.02, 0.12)],
    addedBy: 'mep.low-current',
    takeoff: [work('work-device', 1, 'количество', { Количество: [1, 'шт'] })],
  })
  const start = facingPoint(wall, u, 1.9, 0.05)
  const cables: Primitive[] = (['living', 'bedroom-1', 'bedroom-2', 'bedroom-3'] as const).map((id, i) => {
    const room = roomById(plan, id)
    const spots = wallSpots(ctx, room, SOCKETS[id])
    const s = spots[Math.floor(spots.length / 2)]!
    const z = zc - i * 0.03
    const end = facingPoint(s.side, s.u + 0.1, y, CHASE)
    const x = besideColumns(ctx, Math.min(Math.max(end.x, corridor.x0 + 0.4), corridor.x1 - 0.2 - i * 0.03))
    return tube(
      [
        start,
        v3(start.x, y, start.z),
        v3(start.x, y, z),
        v3(x, y, z),
        v3(x, y, end.z),
        end,
        v3(end.x, SOCKET_Y, end.z),
      ],
      0.005,
    )
  })
  const length = runLength(cables)
  add({
    id: 'data.cables',
    kind: 'cable',
    layer: 'low-current',
    ru: 'Слаботочные кабели',
    en: 'Data cables',
    material: 'data-cable',
    description:
      'Отдельный кабель от шкафа в каждую комнату. Рядом с силовым кабелем в сигнале появляются помехи, поэтому трассы разводят.',
    geometry: cables,
    addedBy: 'mep.low-current',
    takeoff: pair('data-cable', 'work-low-current', length, 'Σ длина линий от шкафа до розеток', {
      Линий: [4, 'шт'],
      Длина: [length, 'м'],
    }),
    facts: { Линий: '4', Длина: `${n(length, 1)} м` },
  })
}
