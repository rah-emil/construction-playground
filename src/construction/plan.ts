import type { HouseParams, Room } from '@/domain/building'
import type { LocalizedName } from '@/domain/common'
import type { BoxPrimitive } from '@/domain/geometry'
import { intersect, rect, type Rect } from './elements/rects'
import { box } from './elements/shapes'
import { SIZE, type Levels } from './params'

/** A vertical plane in plan. `u` runs along it, depth grows from `face` in the direction `dir`. */
export interface Facing {
  axis: 'x' | 'z'
  face: number
  dir: 1 | -1
}

/** Box given by the position along a plane, height and depth from the plane (negative = in front of it). */
export function facingBox(
  f: Facing,
  u0: number,
  u1: number,
  y0: number,
  y1: number,
  d0: number,
  d1: number,
): BoxPrimitive {
  const a = f.face + f.dir * d0
  const b = f.face + f.dir * d1
  return f.axis === 'x' ? box(u0, y0, a, u1, y1, b) : box(a, y0, u0, b, y1, u1)
}

/** Point on a plane: position along it and depth. */
export function facingPoint(f: Facing, u: number, y: number, d: number) {
  const depth = f.face + f.dir * d
  return f.axis === 'x' ? { x: u, y, z: depth } : { x: depth, y, z: u }
}

export type OpeningKind = 'slider' | 'window' | 'external-door' | 'internal-door' | 'passage' | 'gap'

export interface Opening {
  id: string
  kind: OpeningKind
  axis: 'x' | 'z'
  u0: number
  u1: number
  y0: number
  y1: number
  /** Coordinates of both wall faces. */
  faces: [number, number]
  roomId: string
}

export interface ColumnDef {
  id: string
  /** A..D from west to east. */
  letter: string
  /** 1..3 from south to north. */
  row: number
  x: number
  z: number
  rect: Rect
}

export type Side = 'south' | 'north' | 'west' | 'east'

export interface ExternalWall extends Facing {
  id: Side
  name: LocalizedName
  length: number
  /** Clear spans between columns. */
  spans: [number, number][]
  openings: Opening[]
}

export interface PartitionWall {
  id: string
  axis: 'x' | 'z'
  /** Clear spans between columns and other partitions. */
  spans: [number, number][]
  v0: number
  v1: number
  openings: Opening[]
}

export interface RoomSide extends Facing {
  side: Side
  u0: number
  u1: number
  openings: Opening[]
}

export type RoomId =
  | 'living'
  | 'bedroom-1'
  | 'bedroom-2'
  | 'bedroom-3'
  | 'bathroom-1'
  | 'bathroom-2'
  | 'technical'
  | 'corridor'
  | 'hall'

export interface Plan {
  length: number
  width: number
  /** Column axes. */
  axesX: number[]
  axesZ: number[]
  columns: ColumnDef[]
  walls: ExternalWall[]
  partitions: PartitionWall[]
  rooms: Room[]
  /** Centre of the partition between the bathrooms: the sewer trunk runs under it. */
  shaftX: number
}

const ROOM_NAMES: Record<RoomId, LocalizedName> = {
  living: { ru: 'Кухня-гостиная', en: 'Kitchen-living room' },
  'bedroom-1': { ru: 'Главная спальня', en: 'Master bedroom' },
  'bedroom-2': { ru: 'Спальня 2', en: 'Bedroom 2' },
  'bedroom-3': { ru: 'Спальня 3', en: 'Bedroom 3' },
  'bathroom-1': { ru: 'Главный санузел', en: 'Main bathroom' },
  'bathroom-2': { ru: 'Гостевой санузел', en: 'Guest bathroom' },
  technical: { ru: 'Техническое помещение', en: 'Technical room' },
  corridor: { ru: 'Коридор', en: 'Corridor' },
  hall: { ru: 'Прихожая', en: 'Entrance hall' },
}

export function createPlan(params: HouseParams, levels: Levels): Plan {
  const { length: L, width: W, windowScale } = params
  const half = SIZE.column / 2
  // The plan is drawn for a 15 m house; partitions follow the column axes when the length changes.
  const mx = (x: number) => half + ((x - half) * (L - 2 * half)) / (15 - 2 * half)
  const mid = W / 2
  const axesX = [0, 1, 2, 3].map((i) => half + (i * (L - 2 * half)) / 3)
  const axesZ = [half, mid, W - half]

  const columns: ColumnDef[] = axesZ.flatMap((z, row) =>
    axesX.map((x, i) => {
      const letter = 'ABCD'[i]!
      return {
        id: `${letter}${row + 1}`,
        letter,
        row: row + 1,
        x,
        z,
        rect: rect(x - half, z - half, x + half, z + half),
      }
    }),
  )

  const t = SIZE.wall
  const p = SIZE.partition
  const south = mid + half - p // partition between the living side and the corridor
  const corridor0 = mid + half
  const corridor1 = corridor0 + SIZE.corridor
  const north0 = corridor1 + p
  const wall = (x: number): [number, number] => [mx(x) - p / 2, mx(x) + p / 2]
  const [masterW0, masterW1] = wall(9.95)
  const [hallW0, hallW1] = wall(2.35)
  const [guestW0, guestW1] = wall(4.45)
  const [shaft0, shaft1] = wall(6.05)
  const [bed30, bed31] = wall(8.05)
  const [bed20, bed21] = wall(11.45)

  const room = (id: RoomId, x0: number, z0: number, x1: number, z1: number, wet = false): Room => ({
    id,
    name: ROOM_NAMES[id],
    x0,
    z0,
    x1,
    z1,
    area: (x1 - x0) * (z1 - z0),
    wet,
  })
  const rooms = [
    room('living', t, t, masterW0, south),
    room('bedroom-1', masterW1, t, L - t, south),
    room('corridor', t, corridor0, bed20, corridor1),
    room('technical', t, north0, hallW0, W - t),
    room('hall', hallW1, north0, guestW0, W - t),
    room('bathroom-2', guestW1, north0, shaft0, W - t, true),
    room('bathroom-1', shaft1, north0, bed30, W - t, true),
    room('bedroom-3', bed31, north0, bed20, W - t),
    room('bedroom-2', bed21, corridor0, L - t, W - t),
  ]

  /** Window centred at `c`; the width follows windowScale but stays inside [lo, hi]. */
  const opening = (
    side: Side,
    id: string,
    kind: OpeningKind,
    roomId: RoomId,
    c: number,
    width: number,
    y0: number,
    lo: number,
    hi: number,
  ): Opening => {
    const scaled = kind === 'external-door' ? width : width * windowScale
    const w = Math.min(scaled, 2 * Math.min(c - lo, hi - c))
    const outer = side === 'south' || side === 'west' ? 0 : side === 'north' ? W : L
    const inner = side === 'south' || side === 'west' ? t : outer - t
    const axis = side === 'south' || side === 'north' ? 'x' : 'z'
    return {
      id,
      kind,
      axis,
      u0: c - w / 2,
      u1: c + w / 2,
      y0,
      y1: levels.lintel,
      faces: [outer, inner],
      roomId,
    }
  }
  const gap = 0.2 // least masonry pier beside an opening
  const colX = (i: number, s: 1 | -1) => axesX[i]! + s * (half + gap)
  const southZ: [number, number] = [2 * half + gap, mid - half - gap]
  const northZ = (from: number): [number, number] => [from + gap, W - 2 * half - gap]
  const between = (a: number, b: number) => (a + b) / 2

  const openingsBySide: Record<Side, Opening[]> = {
    south: [
      opening('south', 'living-terrace', 'slider', 'living', mx(2.6), 3.2, 0, colX(0, 1), colX(1, -1)),
      opening('south', 'dining-terrace', 'slider', 'living', mx(7.5), 2.4, 0, colX(1, 1), colX(2, -1)),
      opening('south', 'bedroom-1-terrace', 'slider', 'bedroom-1', mx(12.4), 2.2, 0, colX(2, 1), colX(3, -1)),
    ],
    west: [
      opening('west', 'living-west', 'window', 'living', between(...southZ), 1.6, levels.sill, ...southZ),
      opening(
        'west',
        'technical',
        'window',
        'technical',
        between(...northZ(north0)),
        0.6,
        levels.highSill,
        ...northZ(north0),
      ),
    ],
    north: [
      opening(
        'north',
        'entrance',
        'external-door',
        'hall',
        between(hallW1, guestW0),
        1.1,
        0,
        hallW1,
        guestW0,
      ),
      opening(
        'north',
        'bathroom-2',
        'window',
        'bathroom-2',
        between(axesX[1]! + half, shaft0),
        0.5,
        levels.highSill,
        axesX[1]! + half + 0.1,
        shaft0,
      ),
      opening(
        'north',
        'bathroom-1',
        'window',
        'bathroom-1',
        between(shaft1, bed30),
        0.8,
        levels.highSill,
        shaft1 + gap,
        bed30 - gap,
      ),
      opening(
        'north',
        'bedroom-3',
        'window',
        'bedroom-3',
        between(bed31, axesX[2]! - half),
        1.2,
        levels.sill,
        bed31 + 0.1,
        colX(2, -1),
      ),
      opening(
        'north',
        'bedroom-2',
        'window',
        'bedroom-2',
        between(bed21, L - 2 * half),
        1.6,
        levels.sill,
        bed21 + gap,
        colX(3, -1),
      ),
    ],
    east: [
      opening(
        'east',
        'bedroom-1-east',
        'window',
        'bedroom-1',
        between(...southZ),
        1.4,
        levels.sill,
        ...southZ,
      ),
      opening(
        'east',
        'bedroom-2-east',
        'window',
        'bedroom-2',
        between(...northZ(corridor0)),
        1.4,
        levels.sill,
        ...northZ(corridor0),
      ),
    ],
  }
  const spansX = [0, 1, 2].map((i): [number, number] => [axesX[i]! + half, axesX[i + 1]! - half])
  const spansZ = [0, 1].map((i): [number, number] => [axesZ[i]! + half, axesZ[i + 1]! - half])
  const external = (id: Side, ru: string, en: string, face: number, dir: 1 | -1): ExternalWall => {
    const axis = id === 'south' || id === 'north' ? 'x' : 'z'
    return {
      id,
      axis,
      face,
      dir,
      name: { ru, en },
      length: axis === 'x' ? L : W,
      spans: axis === 'x' ? spansX : spansZ,
      openings: openingsBySide[id],
    }
  }
  const walls = [
    external('south', 'Южная стена', 'South wall', 0, 1),
    external('north', 'Северная стена', 'North wall', W, -1),
    external('west', 'Западная стена', 'West wall', 0, 1),
    external('east', 'Восточная стена', 'East wall', L, -1),
  ]

  const door = (roomId: RoomId, axis: 'x' | 'z', c: number, width: number, v0: number): Opening => ({
    id: `door-${roomId}`,
    kind: 'internal-door',
    axis,
    u0: c - width / 2,
    u1: c + width / 2,
    y0: 0,
    y1: levels.doorHead,
    faces: [v0, v0 + p],
    roomId,
  })
  const colB: [number, number] = [axesX[1]! - half, axesX[1]! + half]
  const colC: [number, number] = [axesX[2]! - half, axesX[2]! + half]
  const partitions: PartitionWall[] = [
    {
      id: 'corridor-south',
      axis: 'x',
      v0: south,
      v1: corridor0,
      spans: [
        [2 * half, colB[0]],
        [colB[1], colC[0]],
        [colC[1], L - 2 * half],
      ],
      openings: [
        {
          id: 'passage-living',
          kind: 'passage',
          axis: 'x',
          u0: mx(3.4) - 0.8,
          u1: mx(3.4) + 0.8,
          y0: 0,
          y1: levels.lintel,
          faces: [south, corridor0],
          roomId: 'living',
        },
        door('bedroom-1', 'x', colC[1] + 0.15 + 0.45, 0.9, south),
      ],
    },
    {
      id: 'corridor-north',
      axis: 'x',
      v0: corridor1,
      v1: north0,
      spans: [
        [t, hallW1],
        [guestW0, bed20],
      ],
      openings: [
        door('technical', 'x', between(t, hallW0), 0.8, corridor1),
        door('bathroom-2', 'x', between(guestW1, shaft0), 0.8, corridor1),
        door('bathroom-1', 'x', bed30 - 0.6, 0.8, corridor1),
        door('bedroom-3', 'x', bed31 + 0.65, 0.9, corridor1),
        {
          id: 'gap-hall',
          kind: 'gap',
          axis: 'x',
          u0: hallW1,
          u1: guestW0,
          y0: 0,
          y1: levels.roofSlabTop,
          faces: [corridor1, north0],
          roomId: 'hall',
        },
      ],
    },
    {
      id: 'living-bedroom',
      axis: 'z',
      v0: masterW0,
      v1: masterW1,
      spans: [[2 * half, mid - half]],
      openings: [],
    },
    { id: 'technical-hall', axis: 'z', v0: hallW0, v1: hallW1, spans: [[north0, W - t]], openings: [] },
    { id: 'hall-bathroom', axis: 'z', v0: guestW0, v1: guestW1, spans: [[north0, W - t]], openings: [] },
    { id: 'bathrooms', axis: 'z', v0: shaft0, v1: shaft1, spans: [[north0, W - t]], openings: [] },
    { id: 'bathroom-bedroom', axis: 'z', v0: bed30, v1: bed31, spans: [[north0, W - t]], openings: [] },
    {
      id: 'bedroom-2',
      axis: 'z',
      v0: bed20,
      v1: bed21,
      spans: [[corridor0, W - t]],
      openings: [door('bedroom-2', 'z', between(corridor0, corridor1), 0.9, bed20)],
    },
  ]
  return {
    length: L,
    width: W,
    axesX,
    axesZ,
    columns,
    walls,
    partitions,
    rooms,
    shaftX: (shaft0 + shaft1) / 2,
  }
}

export const roomById = (plan: Plan, id: RoomId): Room => plan.rooms.find((r) => r.id === id)!
export const roomRect = (r: Room): Rect => rect(r.x0, r.z0, r.x1, r.z1)

export const allOpenings = (plan: Plan): Opening[] => [
  ...plan.walls.flatMap((w) => w.openings),
  ...plan.partitions.flatMap((w) => w.openings),
]

/** Openings that need a window or an external door. */
export const externalOpenings = (plan: Plan): { wall: ExternalWall; opening: Opening }[] =>
  plan.walls.flatMap((wall) => wall.openings.map((opening) => ({ wall, opening })))

/** Four inner faces of a room with the openings that cut them. */
export function roomSides(plan: Plan, room: Room): RoomSide[] {
  const openings = allOpenings(plan)
  const side = (id: Side, axis: 'x' | 'z', face: number, dir: 1 | -1, u0: number, u1: number): RoomSide => ({
    side: id,
    axis,
    face,
    dir,
    u0,
    u1,
    openings: openings.filter(
      (o) =>
        o.axis === axis &&
        o.faces.some((f) => Math.abs(f - face) < 1e-6) &&
        o.u1 > u0 + 1e-6 &&
        o.u0 < u1 - 1e-6,
    ),
  })
  return [
    side('south', 'x', room.z0, 1, room.x0, room.x1),
    side('north', 'x', room.z1, -1, room.x0, room.x1),
    side('west', 'z', room.x0, 1, room.z0, room.z1),
    side('east', 'z', room.x1, -1, room.z0, room.z1),
  ]
}

/** Parts of columns that stand inside the room. */
export function columnNibs(plan: Plan, room: Room): Rect[] {
  return plan.columns.flatMap((c) => intersect(c.rect, roomRect(room)) ?? [])
}
