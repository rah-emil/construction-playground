import type { MaterialLook } from '@/domain/catalog'
import type { BuildingModel } from '@/domain/building'
import type { Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import { finishedGround } from '@/construction'
import { gridSolid } from '@/construction/elements/shapes'
import type { BoxPrimitive, Primitive, Vec3 } from '@/domain/geometry'

const LOAD: MaterialLook = { color: '#c2410c', pattern: 'plain' }
const CONCRETE: MaterialLook = { color: '#b4b8ba', pattern: 'concrete' }
const BRICK: MaterialLook = { color: '#c4693d', pattern: 'brick' }
const WOOD: MaterialLook = { color: '#c79a5b', pattern: 'wood' }
const STEEL: MaterialLook = { color: '#4b6478', pattern: 'metal' }
const BOARD: MaterialLook = { color: '#e3cfa4', pattern: 'wood', opacity: 0.75 }
const BURIED: MaterialLook = { color: '#1d6fb8', pattern: 'plain' }
const TAPE: MaterialLook = { color: '#e8b400', pattern: 'plain' }
const NORTH: MaterialLook = { color: '#1f4e79', pattern: 'plain' }

const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): BoxPrimitive => ({
  type: 'box',
  center: v((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: v(x1 - x0, y1 - y0, z1 - z0),
})
const bar = (from: Vec3, to: Vec3, radius: number): Primitive => ({ type: 'cylinder', from, to, radius })

/** Exploded view: how far the engine lifts each group at the factor used by the substage. */
export const EXPLODE = 0.6
const LIFT = { foundation: 1.6, floor: 3.2, walls: 4.4, slab: 7.2, roof: 9.4, solar: 11.2 }

/** Narrow rooms stand side by side: their labels take different heights on the plan. */
const ROOM_LABEL: Record<string, number> = {
  technical: 0.95,
  hall: 0.68,
  'bathroom-2': 0.4,
  'bathroom-1': 0.12,
  'bedroom-3': 0.85,
}

export const overlays: StageOverlays = ({ model, environment }) => {
  const { length: L, width: W, storeyHeight: H } = model.params
  const tan = Math.tan((environment.site.slope * Math.PI) / 180)
  const ground = (z: number) => -0.3 + tan * (z - W / 2)

  const list: Overlay[] = [
    {
      id: 'orientation',
      title: 'Где что находится',
      items: [
        {
          id: 'north',
          label: 'Север',
          labelAt: v(L + 2.6, 0.2, W * 0.75),
          arrow: { from: v(L + 2.6, 0.1, W * 0.2), to: v(L + 2.6, 0.1, W * 0.75), width: 0.16 },
          look: NORTH,
        },
        { id: 'terrace', label: 'Терраса на юг', labelAt: v(L * 0.35, 0.3, -2.2) },
        { id: 'roof', label: 'Плоская крыша с парапетом', labelAt: v(L * 0.75, H + 0.6, 0.1) },
        { id: 'solar', label: 'Солнечное оборудование', labelAt: v(L * 0.42, H + 0.9, W * 0.35) },
      ],
    },
    { id: 'skeleton', title: 'Скелет и путь нагрузки', items: skeleton(L, H) },
    {
      id: 'layers',
      title: 'Слои дома',
      items: (
        [
          ['solar', 'Солнечные системы', LIFT.solar, H + 1],
          ['roof', 'Слои кровли', LIFT.roof, H + 0.3],
          ['slab', 'Плита крыши', LIFT.slab, H - 0.1],
          ['walls', 'Каркас, стены, окна, фасад', LIFT.walls, H / 2],
          ['floor', 'Полы', LIFT.floor, 0.1],
          ['foundation', 'Фундамент', LIFT.foundation, -0.2],
        ] as const
      ).map(([id, label, lift, y]) => ({ id, label, labelAt: v(L + 0.4, y + lift * EXPLODE, 0) })),
    },
    {
      id: 'rooms',
      title: 'Комнаты',
      items: model.rooms.map((room) => ({
        id: room.id,
        label: `${room.name.ru}, ${room.area.toFixed(1).replace('.', ',')} м²`,
        labelAt: v(
          (room.x0 + room.x1) / 2,
          0.2,
          room.z0 + (room.z1 - room.z0) * (ROOM_LABEL[room.id] ?? 0.5),
        ),
      })),
    },
    { id: 'services', title: 'Инженерные сети', items: [...services(model.rooms, H), ...streetPower(model)] },
    {
      id: 'power-ways',
      title: 'Два способа подвести ток',
      items: powerWays(model, finishedGround(model.params, environment)),
    },
    { id: 'panel', title: 'Путь тока в щите', items: board(model) },
    { id: 'inverter', title: 'Инвертор у счётчика', items: inverterPlace(model) },
    { id: 'technologies', title: 'Четыре технологии', items: technologies(ground) },
    {
      id: 'people',
      title: 'Кто за что отвечает',
      items: [
        { id: 'surveyor', label: 'Геодезист: место и высоты', labelAt: v(-0.2, -0.3, -0.2) },
        { id: 'structural', label: 'Конструктор: каркас', labelAt: v(L * 0.66, H - 0.4, 0) },
        { id: 'geotech', label: 'Геотехник: грунт', labelAt: v(L * 0.8, -0.5, -3.5) },
        { id: 'architect', label: 'Архитектор: проёмы', labelAt: v(L * 0.17, 1.4, 0) },
        { id: 'mason', label: 'Каменщики: кладка', labelAt: v(L * 0.42, 1.2, 0) },
        {
          id: 'safety',
          label: 'Координатор: безопасность',
          labelAt: v(L * 0.4, H + 0.9, W + 0.6),
        },
      ],
    },
    {
      id: 'wall-question',
      title: 'Стена под вопросом',
      items: [
        { id: 'partition', label: 'Эту стену хотят убрать', labelAt: v(L * 0.663, 2.4, W * 0.27) },
        { id: 'column', label: 'А здесь колонна каркаса', labelAt: v(L * 0.663, 2.7, W / 2) },
      ],
    },
  ]
  return list
}

function skeleton(L: number, H: number): OverlayItem[] {
  const x = L * 0.663 // axis C
  return [
    {
      id: 'slab',
      label: '1. Плита крыши',
      labelAt: v(L / 2, H, 0.4),
      arrow: { from: v(L / 2, H + 1.6, 0.15), to: v(L / 2, H + 0.05, 0.15), flow: true, width: 0.12 },
      look: LOAD,
    },
    {
      id: 'beam',
      label: '2. Балка ведёт нагрузку к колонне',
      labelAt: v(L * 0.57, H - 0.3, 0),
      arrow: { from: v(L / 2, H - 0.3, -0.12), to: v(x - 0.2, H - 0.3, -0.12), flow: true, width: 0.1 },
      look: LOAD,
    },
    {
      id: 'column',
      label: '3. Колонна',
      labelAt: v(x, H * 0.45, 0),
      arrow: { from: v(x, H - 0.6, -0.12), to: v(x, 0.1, -0.12), flow: true, width: 0.1 },
      look: LOAD,
    },
    {
      id: 'ground',
      label: '4. Фундамент и грунт',
      labelAt: v(x, -0.6, -0.1),
      arrow: { from: v(x, 0, -0.12), to: v(x, -1.3, -0.12), flow: true, width: 0.14 },
      look: LOAD,
    },
  ]
}

function services(rooms: { id: string; x0: number; x1: number; z0: number; z1: number }[], H: number) {
  const at = (id: string, y: number): Vec3 => {
    const room = rooms.find((item) => item.id === id) ?? rooms[0]!
    return v((room.x0 + room.x1) / 2, y, (room.z0 + room.z1) / 2)
  }
  const items: OverlayItem[] = [
    { id: 'technical', label: 'Щит: отсюда линии к розеткам и свету', labelAt: at('technical', 1.3) },
    { id: 'bathrooms', label: 'Санузлы рядом: короткая канализация', labelAt: at('bathroom-1', 0.1) },
    { id: 'cooling', label: 'Охлаждение комнат', labelAt: at('bedroom-1', 2.3) },
    { id: 'roof', label: 'Солнце: вода и ток', labelAt: at('living', H + 1) },
  ]
  return items
}

/** Points of the supply in the model of the house, from the pole to the board. */
function supplyPoints(model: BuildingModel) {
  const tube = (id: string): Vec3[] =>
    (model.elements.find((element) => element.id === id)?.geometry ?? []).flatMap((part) =>
      part.type === 'tube' ? part.points : [],
    )
  const line = tube('power.connection')
  const cable = tube('cable.supply')
  return {
    line,
    cable,
    pole: line[0]!,
    mast: line[line.length - 1]!,
    meter: cable[0]!,
    board: cable[cable.length - 1]!,
  }
}

function streetPower(model: BuildingModel): OverlayItem[] {
  const { pole, meter } = supplyPoints(model)
  return [
    { id: 'pole', label: 'Опора: отсюда приходит ток', labelAt: v(pole.x, pole.y + 0.5, pole.z) },
    { id: 'meter', label: 'Счётчик снаружи', labelAt: v(meter.x, meter.y + 0.2, meter.z + 0.2) },
  ]
}

/** The real overhead line in orange and, for comparison, the same supply as a buried cable in blue. */
function powerWays(model: BuildingModel, ground: ReturnType<typeof finishedGround>): OverlayItem[] {
  const { line, cable, pole, mast, meter, board } = supplyPoints(model)
  const x = meter.x
  const z = meter.z + 0.1
  // 60 cm clear of the water pipe, as EAC asks; past the box of the main breaker, up into the meter cabinet.
  const duct = x - 0.21
  const surface = (at: number) => ground.at(duct, at)
  // Straight pieces between the folds of the ground keep the depth of the trench everywhere.
  const stops = [pole.z, ...ground.folds.filter((fold) => fold > z && fold < pole.z).sort((a, b) => b - a), z]
  const follow = (below: number) => stops.map((stop) => v(duct, surface(stop) - below, stop))
  // The tape ends before the pipe turns up.
  const tape = [...follow(0.3).slice(0, -1), v(duct, surface(z + 0.2) - 0.3, z + 0.2)]
  const along = (share: number) => z + (pole.z - z) * share
  const run = (points: Vec3[], radius: number): Primitive => ({ type: 'tube', points, radius })
  return [
    {
      id: 'over',
      label: 'Воздушный ввод, как у нас',
      labelAt: line[6]!,
      geometry: [
        run(line, 0.035),
        run([v(x, mast.y, mast.z), v(x, meter.y + 0.5, mast.z)], 0.045),
        run(cable, 0.03),
      ],
      look: LOAD,
    },
    {
      id: 'under',
      label: 'Подземный: труба на глубине 75 см',
      labelAt: v(duct, surface(along(0.55)) - 0.75, along(0.55)),
      geometry: [run([...follow(0.75), v(duct, meter.y + 0.12, z)], 0.028)],
      look: BURIED,
    },
    {
      id: 'tape',
      label: 'Сигнальная лента',
      labelAt: v(duct, surface(along(0.83)) - 0.3, along(0.83)),
      geometry: [run(tape, 0.03)],
      look: TAPE,
    },
    {
      id: 'ground',
      label: 'Уровень земли',
      labelAt: v(x + 1.4, surface(along(0.9)), along(0.9)),
      geometry: stops.slice(1).map((from, i) =>
        gridSolid(
          { u0: x - 1.4, v0: from, u1: x + 1.4, v1: stops[i]! },
          1,
          1,
          (_x, at) => surface(at),
          (_x, at) => surface(at) - 0.02,
        ),
      ),
      look: { color: '#8a7a55', pattern: 'plain', opacity: 0.3 },
    },
    { id: 'pole', label: 'Опора', labelAt: v(pole.x, pole.y + 0.6, pole.z) },
    { id: 'mast', label: 'Стойка ввода', labelAt: v(x, mast.y + 0.3, mast.z) },
    { id: 'meter', label: 'Счётчик: дальше сеть ваша', labelAt: v(x, meter.y + 0.2, meter.z + 0.2) },
    { id: 'board', label: 'Щит', labelAt: v(board.x, board.y + 0.5, board.z) },
  ]
}

const boxesOf = (model: BuildingModel, id: string): BoxPrimitive[] =>
  (model.elements.find((element) => element.id === id)?.geometry ?? []).filter((part) => part.type === 'box')

/** The open board. Labels and arrows follow the parts of the model. */
function board(model: BuildingModel): OverlayItem[] {
  const boxes = (id: string) => boxesOf(model, id)
  const { z } = boxes('electrical.panel')[0]!.center
  /** Front of the device of a row that is nearest to its label: the southern one, or the northern one. */
  const face = (id: string, side: 1 | -1 = -1): Vec3 => {
    const { center, size } = boxes(id).reduce((a, b) => ((b.center.z - a.center.z) * side > 0 ? b : a))
    return v(center.x - size.x / 2, center.y, center.z)
  }
  const [main, rcd, breakers] = [face('panel.main'), face('panel.rcd'), face('panel.breakers')]
  // The widest copper strip is the common busbar.
  const busbar = boxes('panel.busbar').reduce((a, b) => (b.size.z > a.size.z ? b : a)).center
  /** In front of the conductors, close to them: the arrows must not drift aside in perspective. */
  const x = busbar.x - 0.035
  /** A label beside the board with a line to the part itself. */
  const pointer = (id: string, label: string, pointTo: Vec3, y: number, dz = -0.5): OverlayItem => ({
    id,
    label,
    labelAt: v(x, y, z + dz),
    pointTo,
  })
  const flow = (id: string, y0: number, y1: number, dz: number): OverlayItem => ({
    id,
    arrow: { from: v(x, y0, z + dz), to: v(x, y1, z + dz), flow: true, width: 0.02 },
    look: LOAD,
  })
  return [
    flow('supply', 1.08, 1.28, 0),
    pointer('supply-label', '1. Кабель от счётчика', v(busbar.x, 1.12, z), 0.8),
    pointer('main', '2. Главный выключатель', v(main.x, main.y - 0.02, main.z), main.y - 0.29),
    pointer('water', 'На крышу', face('panel.water', 1), 1.1, 0.42),
    pointer('busbar', '3. Медная шина', v(busbar.x, busbar.y, z - 0.03), busbar.y - 0.11),
    pointer('rcd', '4. УЗО', rcd, rcd.y + 0.07),
    pointer('breakers', '5. Автоматы линий', breakers, breakers.y + 0.16),
    flow('sockets', 1.8, 2.15, 0.1),
    flow('lights', 1.8, 2.15, -0.1),
    pointer('sockets-label', '6. К розеткам', v(busbar.x, 2.2, z + 0.1), 2.25, 0.4),
    pointer('lights-label', '6. К свету', v(busbar.x, 2.2, z - 0.1), 2.25),
  ]
}

/** The inverter outside beside the meter: where its cables come from and go to. Labels stand clear of the devices. */
function inverterPlace(model: BuildingModel): OverlayItem[] {
  const boxes = (id: string) => boxesOf(model, id)
  const front = (id: string) => {
    const { center, size } = boxes(id)[0]!
    return v(center.x, center.y, center.z + size.z / 2)
  }
  const meter = boxes('power.meter')[0]!.center
  const supply = boxes('power.breaker')[0]!.center
  const near = meter.z + 0.2
  const flow = (id: string, from: Vec3, to: Vec3, look: MaterialLook): OverlayItem => ({
    id,
    arrow: { from, to, flow: true, width: 0.02 },
    look,
  })
  const text = (id: string, label: string, labelAt: Vec3, pointTo?: Vec3): OverlayItem => ({
    id,
    label,
    labelAt,
    pointTo,
  })
  const common = [
    text('meter', 'Счётчик', v(meter.x - 0.42, meter.y + 0.1, near), front('power.meter')),
    flow('grid', v(meter.x, meter.y + 1, near - 0.08), v(meter.x, meter.y + 0.45, near - 0.08), LOAD),
    text(
      'grid-label',
      'Из сети',
      v(meter.x - 0.35, meter.y + 0.8, near),
      v(meter.x, meter.y + 0.75, near - 0.08),
    ),
  ]
  const [inverter] = boxes('solar.inverter')
  if (!inverter) return [...common, text('no-pv', 'Панелей нет, инвертора тоже', v(meter.x + 0.7, 1.6, near))]
  const sun: MaterialLook = { color: '#d9a400', pattern: 'plain' }
  const { x, y } = inverter.center
  return [
    ...common,
    text('inverter', 'Инвертор', v(x + 0.42, y, near), front('solar.inverter')),
    flow('sun', v(x + 0.1, y + 1, near - 0.08), v(x + 0.1, y + 0.55, near - 0.08), sun),
    text(
      'sun-label',
      'С крыши: постоянный ток',
      v(x + 0.38, y + 0.9, near),
      v(x + 0.1, y + 0.8, near - 0.08),
    ),
    flow(
      'to-meter',
      v(x - 0.04, supply.y - 0.2, near - 0.08),
      v(supply.x + 0.24, supply.y - 0.2, near - 0.08),
      sun,
    ),
    text(
      'to-meter-label',
      'Здесь солнце встречает сеть',
      v(supply.x + 0.1, supply.y - 0.42, near),
      front('power.breaker'),
    ),
  ]
}

/** Four corners of a house, 3.6 x 3 m, in two rows. Their sizes only serve the picture. A click names the material. */
function technologies(ground: (z: number) => number): OverlayItem[] {
  const width = 3.6
  const row = (z0: number) => {
    const y = ground(z0 + 1.5) + 0.35
    return { z0, z1: z0 + 3, y, top: y + 2.7 }
  }
  const back = row(3.2)
  const front = row(-4)
  const [left, right] = [2.4, 8.6]
  const base = (id: string, x: number, { z0, z1, y }: ReturnType<typeof row>): OverlayItem => ({
    id,
    part: {
      name: { ru: 'Бетонное основание', en: 'Concrete base' },
      description:
        'Принимает вес образца и передаёт его грунту. У настоящего дома здесь фундамент, его рассчитывают отдельно.',
      material: { id: 'ready-mix-concrete' },
    },
    geometry: [box(x - 0.25, y - 0.6, z0 - 0.25, x + width + 0.25, y, z1 + 0.25)],
    look: { color: '#8f9499', pattern: 'concrete' },
  })
  return [
    base('base-rc', left, back),
    base('base-masonry', right, back),
    base('base-timber', left, front),
    base('base-steel', right, front),
    ...massive(left, right, width, back),
    ...light(left, right, width, front),
  ]
}

interface Spot {
  z0: number
  z1: number
  y: number
  top: number
}

function cornersOf(x: number, width: number, size: number, { z0, z1 }: Spot) {
  return [x, x + width - size].flatMap((u) => [z0, z1 - size].map((w) => ({ u, w })))
}

/** Concrete frame at `a`, load-bearing masonry at `b`. */
function massive(a: number, b: number, width: number, spot: Spot): OverlayItem[] {
  const { z0, z1, y, top } = spot
  return [
    {
      id: 'rc',
      part: {
        name: { ru: 'Железобетонный каркас', en: 'Reinforced concrete frame' },
        description:
          'Колонны, балки и плита держат весь дом. Вес крыши идёт по ним, а не через стены. Так построен и наш дом.',
        material: { id: 'ready-mix-concrete' },
        facts: { 'Внутри бетона': 'стальная арматура, на образце не нарисована' },
      },
      label: 'Железобетонный каркас',
      labelAt: v(a + width / 2, top + 0.45, z0),
      geometry: [
        ...cornersOf(a, width, 0.35, spot).map(({ u, w }) => box(u, y, w, u + 0.35, top - 0.35, w + 0.35)),
        box(a, top - 0.35, z0, a + width, top, z0 + 0.35),
        box(a, top - 0.35, z1 - 0.35, a + width, top, z1),
        box(a, top - 0.35, z0 + 0.35, a + 0.35, top, z1 - 0.35),
        box(a + width - 0.35, top - 0.35, z0 + 0.35, a + width, top, z1 - 0.35),
        box(a - 0.1, top, z0 - 0.1, a + width + 0.1, top + 0.18, z1 + 0.1),
      ],
      look: CONCRETE,
    },
    {
      id: 'rc-infill',
      part: {
        name: { ru: 'Заполнение каркаса', en: 'Infill masonry' },
        description:
          'Блоки закрывают проём между колоннами от дождя, жары и шума. Вес крыши несут не они, а каркас. Но при землетрясении они влияют на него, поэтому без конструктора их не убирают. Так сделано и в нашем доме.',
        material: { id: 'hollow-clay-block' },
        facts: { 'На образце': 'передняя стена выложена не до верха, чтобы был виден каркас' },
      },
      label: 'Блоки только заполняют',
      labelAt: v(a + 1.3, y + 0.6, z0),
      geometry: [
        box(a + 0.35, y, z0 + 0.05, a + width - 0.35, y + 1.1, z0 + 0.3),
        box(a + 0.05, y, z0 + 0.35, a + 0.3, top - 0.37, z1 - 0.35),
      ],
      look: BRICK,
    },
    {
      id: 'masonry',
      part: {
        name: { ru: 'Несущая кладка', en: 'Load-bearing masonry' },
        description:
          'Колонн нет: вес плиты уходит в землю прямо через стены. Поэтому такую стену нельзя убрать, а проёмы в ней ограничены.',
        material: {
          text: 'Кирпич или блоки на растворе. Здесь они несут нагрузку, поэтому их марку задаёт конструктор: блок для заполнения сам по себе не подходит.',
        },
      },
      label: 'Несущая кладка',
      labelAt: v(b + width / 2, top + 0.45, z0),
      geometry: [
        box(b, y, z0, b + 1.1, top, z0 + 0.35),
        box(b + 2.1, y, z0, b + width, top, z0 + 0.35),
        box(b + 1.1, y, z0, b + 2.1, y + 0.9, z0 + 0.35),
        box(b, y, z0 + 0.35, b + 0.35, top, z1),
        box(b + width - 0.35, y, z0 + 0.35, b + width, top, z1),
        box(b + 0.35, y, z1 - 0.35, b + width - 0.35, top, z1),
      ],
      look: BRICK,
    },
    {
      id: 'masonry-slab',
      part: {
        name: { ru: 'Плита и перемычка', en: 'Slab and lintel' },
        description:
          'Плита лежит прямо на стенах. Перемычка переносит вес того, что лежит над проёмом, на стену по бокам.',
        material: { id: 'ready-mix-concrete' },
        facts: { 'Внутри бетона': 'стальная арматура, на образце не нарисована' },
      },
      label: 'Стена сама держит плиту',
      labelAt: v(b + 2.9, y + 1.5, z0),
      geometry: [
        box(b - 0.1, top, z0 - 0.1, b + width + 0.1, top + 0.18, z1 + 0.1),
        box(b + 1.0, top - 0.3, z0 - 0.01, b + 2.2, top, z0 + 0.34),
      ],
      look: CONCRETE,
    },
  ]
}

/** Timber frame at `c`, steel frame at `d`. */
function light(c: number, d: number, width: number, spot: Spot): OverlayItem[] {
  const { z0, z1, y, top } = spot
  const studs = Array.from({ length: 7 }, (_, i) => c + (i * (width - 0.06)) / 6)
  const sideStuds = Array.from({ length: 4 }, (_, i) => z0 + 0.6 + (i * (z1 - z0 - 0.7)) / 3)
  return [
    {
      id: 'timber',
      part: {
        name: { ru: 'Деревянный каркас', en: 'Timber frame' },
        description:
          'Частые тонкие стойки передают вес вниз. Сверху и снизу их связывают горизонтальные бруски, на верхних лежат балки крыши.',
        material: {
          text: 'Деревянные бруски небольшого сечения, рассчитанные на нагрузку. Это не опалубочная доска.',
        },
      },
      label: 'Деревянный каркас',
      labelAt: v(c + width / 2, top + 0.45, z0),
      geometry: [
        ...studs.flatMap((x) =>
          [z0, z1 - 0.15].map((z) => box(x, y + 0.08, z, x + 0.06, top - 0.08, z + 0.15)),
        ),
        ...sideStuds.flatMap((z) =>
          [c, c + width - 0.15].map((x) => box(x, y + 0.08, z, x + 0.15, top - 0.08, z + 0.06)),
        ),
        ...[y, top - 0.08].flatMap((h) => [
          box(c, h, z0, c + width, h + 0.08, z0 + 0.15),
          box(c, h, z1 - 0.15, c + width, h + 0.08, z1),
          box(c, h, z0 + 0.15, c + 0.15, h + 0.08, z1 - 0.15),
          box(c + width - 0.15, h, z0 + 0.15, c + width, h + 0.08, z1 - 0.15),
        ]),
        ...studs.map((x) => box(x, top, z0 - 0.1, x + 0.06, top + 0.2, z1 + 0.1)),
      ],
      look: WOOD,
    },
    {
      id: 'timber-board',
      part: {
        name: { ru: 'Листовая обшивка: OSB', en: 'OSB sheathing' },
        description:
          'Лист прибит сразу к нескольким стойкам и не даёт прямоугольной раме превратиться в ромб от ветра или толчка. Без него стойки держат вес, но легко складываются набок.',
        material: {
          text: 'OSB (ОСП): крупные плоские щепки уложены слоями крест-накрест и склеены под давлением. Вместо неё берут и конструкционную фанеру. Обычная мебельная ДСП сюда не годится.',
        },
        facts: {
          'Какой класс ищут': 'для несущих конструкций и влажных условий, например OSB/3',
          'На образце':
            'обшита только часть стен, лист полупрозрачный, чтобы были видны стойки; щепки не нарисованы',
        },
      },
      label: 'Лист OSB не даёт раме сложиться',
      labelAt: v(c + 0.7, y + 1.2, z0),
      geometry: [
        // Ends on the middle of the fourth stud.
        box(c, y, z0 - 0.03, c + 1.8, top, z0 - 0.005),
        box(c + width + 0.005, y, z0, c + width + 0.03, top, z1),
      ],
      look: BOARD,
    },
    {
      id: 'steel',
      part: {
        name: { ru: 'Стальной каркас', en: 'Steel frame' },
        description: 'Стальные колонны и балки держат крышу. Между ними можно оставить большие пролёты.',
        material: { text: 'Стальные профили. Сталь защищают от ржавчины и огня.' },
        facts: { 'Что лежит сверху': 'стальной настил под крышу' },
      },
      label: 'Стальной каркас',
      labelAt: v(d + width / 2, top + 0.45, z0),
      geometry: [
        ...cornersOf(d, width, 0.16, spot).flatMap(({ u, w }) => [
          box(u, y, w, u + 0.16, top, w + 0.025),
          box(u, y, w + 0.135, u + 0.16, top, w + 0.16),
          box(u + 0.07, y, w + 0.025, u + 0.09, top, w + 0.135),
        ]),
        ...[z0, z1 - 0.16].map((z) => box(d, top, z, d + width, top + 0.2, z + 0.16)),
        ...[d, d + 1.72, d + width - 0.16].map((x) => box(x, top, z0 + 0.16, x + 0.16, top + 0.2, z1 - 0.16)),
        box(d - 0.05, top + 0.2, z0 - 0.05, d + width + 0.05, top + 0.26, z1 + 0.05),
      ],
      look: STEEL,
    },
    {
      id: 'steel-brace',
      part: {
        name: { ru: 'Диагональные связи', en: 'Diagonal bracing' },
        description: 'Делают ту же работу, что лист на деревянном каркасе: не дают раме сложиться набок.',
        material: { text: 'Стальные стержни. Оранжевый цвет только для того, чтобы их было видно.' },
      },
      label: 'Диагональные связи',
      labelAt: v(d + 1.1, y + 0.85, z0),
      geometry: [
        bar(v(d + 0.1, y + 0.1, z0 + 0.08), v(d + width - 0.1, top - 0.05, z0 + 0.08), 0.03),
        bar(v(d + 0.1, top - 0.05, z0 + 0.1), v(d + width - 0.1, y + 0.1, z0 + 0.1), 0.03),
      ],
      look: { color: '#b45309', pattern: 'metal' },
    },
  ]
}
