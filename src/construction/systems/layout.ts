/** Places of fixtures, kitchen and devices. Pipes, cables and furniture read the same points. */
import type { Room } from '@/domain/building'
import type { BuildContext } from '../context'
import { grow, intersect, type Rect } from '../elements/rects'
import { SIZE } from '../params'
import { roomById, roomRect, roomSides, type RoomSide } from '../plan'

export interface BathLayout {
  room: Room
  id: 'bathroom-1' | 'bathroom-2'
  /** Wall with the fixtures: x of its masonry face and the direction into the room. */
  wallX: number
  dir: 1 | -1
  basinZ: number
  toiletZ: number
  showerZ: number
  /** Shower tray in plan. */
  tray: { x0: number; x1: number; z0: number; z1: number }
}

export interface HouseLayout {
  baths: [BathLayout, BathLayout]
  kitchen: { x0: number; x1: number; z: number; sinkX: number; hobX: number; fridge: [number, number] }
  /** Soil stack in the corner of the main bathroom. */
  stack: { x: number; z: number }
  technical: {
    manifoldZ: number
    panelZ: number
    drain: { x: number; z: number }
    waterX: number
    /** Spare sleeve under the foundation, beside the water. */
    spareX: number
    /** Meter cabinet on the outside of the north wall. The power comes from a pole to the mast above it. */
    meterX: number
    entryZ: number
  }
  acRiser: { x: number; z: number }
  acUnits: { roomId: 'living' | 'bedroom-1' | 'bedroom-2' | 'bedroom-3'; side: RoomSide; u: number }[]
}

export function houseLayout(ctx: BuildContext): HouseLayout {
  const { plan } = ctx
  const guest = roomById(plan, 'bathroom-2')
  const main = roomById(plan, 'bathroom-1')
  const living = roomById(plan, 'living')
  const tech = roomById(plan, 'technical')
  const bed3 = roomById(plan, 'bedroom-3')
  const bath = (room: Room, id: BathLayout['id'], dir: 1 | -1): BathLayout => {
    const showerStart = room.z1 - 0.9
    const width = Math.min(room.x1 - room.x0, 1.5)
    return {
      room,
      id,
      dir,
      wallX: dir === 1 ? room.x0 : room.x1,
      toiletZ: showerStart - 0.45,
      // Clear of the cased drain stack in the south corner.
      basinZ: Math.max(showerStart - 1.18, room.z0 + 0.65),
      showerZ: showerStart + 0.45,
      tray:
        dir === 1
          ? { x0: room.x0, x1: room.x0 + width, z0: showerStart, z1: room.z1 }
          : { x0: room.x1 - width, x1: room.x1, z0: showerStart, z1: room.z1 },
    }
  }
  const kx0 = plan.axesX[1]! + SIZE.column / 2 + 0.08
  const kx1 = Math.min(kx0 + 4, plan.axesX[2]! - SIZE.column / 2 - 0.1)
  const side = (id: Parameters<typeof roomById>[1], s: RoomSide['side']) =>
    roomSides(plan, roomById(plan, id)).find((r) => r.side === s)!
  return {
    baths: [bath(main, 'bathroom-1', 1), bath(guest, 'bathroom-2', -1)],
    kitchen: {
      x0: kx0,
      x1: kx1,
      z: living.z1,
      sinkX: plan.shaftX,
      hobX: kx1 - 1.4,
      fridge: [kx1 - 0.7, kx1],
    },
    stack: { x: main.x0 + 0.2, z: main.z0 + 0.2 },
    technical: {
      manifoldZ: tech.z1 - 0.95,
      panelZ: tech.z1 - 0.75,
      drain: { x: tech.x1 - 0.5, z: tech.z0 + 0.6 },
      waterX: tech.x0 + 1.15,
      spareX: tech.x0 + 1.6,
      meterX: tech.x0 + 0.75,
      entryZ: tech.z1 - 0.2,
    },
    acRiser: { x: bed3.x1 - 0.6, z: bed3.z0 + 0.2 },
    acUnits: [
      { roomId: 'living', side: side('living', 'east'), u: living.z0 + 1.6 },
      { roomId: 'bedroom-1', side: side('bedroom-1', 'north'), u: plan.length - 1.3 },
      { roomId: 'bedroom-2', side: side('bedroom-2', 'west'), u: tech.z1 - 1.1 },
      { roomId: 'bedroom-3', side: side('bedroom-3', 'east'), u: tech.z1 - 1.1 },
    ],
  }
}

/** Moves a north-south route aside when it would run through an inner column. */
export function besideColumns(ctx: BuildContext, x: number): number {
  const half = SIZE.column / 2 + 0.08
  const axis = ctx.plan.axesX.find((a) => Math.abs(a - x) < half)
  if (axis === undefined) return x
  return x < axis ? axis - half : axis + half
}

export interface Spot {
  side: RoomSide
  u: number
}

/** Columns in the walls of a room, also those flush with the masonry: no chases and boxes in concrete. */
function wallColumns(ctx: BuildContext, room: Room) {
  const near = grow(roomRect(room), 0.02)
  return ctx.plan.columns.filter((c) => intersect(c.rect, near)).map((c) => c.rect)
}

function meetsColumn(side: RoomSide, columns: Rect[], u: number, margin: number): boolean {
  return columns.some((r) => {
    const [a, b, c, d] = side.axis === 'x' ? [r.u0, r.u1, r.v0, r.v1] : [r.v0, r.v1, r.u0, r.u1]
    return side.face > c - 0.06 && side.face < d + 0.06 && u > a - margin && u < b + margin
  })
}

/** Even places along the walls of a room that avoid openings and columns. */
export function wallSpots(ctx: BuildContext, room: Room, count: number, margin = 0.15): Spot[] {
  const columns = wallColumns(ctx, room)
  const free = roomSides(ctx.plan, room).flatMap((side) => {
    const spots: Spot[] = []
    const steps = Math.floor((side.u1 - side.u0 - 0.6) / 0.3)
    for (let i = 0; i <= steps; i++) {
      const u = side.u0 + 0.3 + i * 0.3
      const inOpening = side.openings.some((o) => u > o.u0 - margin && u < o.u1 + margin)
      const inColumn = meetsColumn(side, columns, u, margin)
      // A socket stays away from the shower at the north wall.
      const inShower = room.wet && (side.side === 'north' || (side.axis === 'z' && u > room.z1 - 1.05))
      if (!inOpening && !inColumn && !inShower) spots.push({ side, u })
    }
    return spots
  })
  const n = Math.min(count, free.length)
  return Array.from({ length: n }, (_, i) => free[Math.floor(((i + 0.5) * free.length) / n)]!)
}

/** Light switch beside the first door or passage of the room. */
export function switchSpot(ctx: BuildContext, room: Room): Spot | null {
  const columns = wallColumns(ctx, room)
  for (const kinds of [['internal-door', 'external-door'], ['passage'], ['gap']]) {
    for (const side of roomSides(ctx.plan, room)) {
      const o = side.openings.find((x) => kinds.includes(x.kind))
      if (!o) continue
      const spots = [o.u1 + 0.18, o.u0 - 0.18].filter(
        (u) =>
          u > side.u0 + 0.07 &&
          u < side.u1 - 0.07 &&
          !meetsColumn(side, columns, u, 0.06) &&
          !side.openings.some((x) => u > x.u0 - 0.1 && u < x.u1 + 0.1),
      )
      if (spots.length) return { side, u: spots[0]! }
    }
  }
  return null
}

/** Centres of ceiling lights. */
export function lightPoints(room: Room): { x: number; z: number }[] {
  const nx = Math.max(1, Math.round((room.x1 - room.x0) / 3))
  const nz = Math.max(1, Math.round((room.z1 - room.z0) / 3.2))
  return Array.from({ length: nx * nz }, (_, i) => ({
    x: room.x0 + (((i % nx) + 0.5) * (room.x1 - room.x0)) / nx,
    z: room.z0 + ((Math.floor(i / nx) + 0.5) * (room.z1 - room.z0)) / nz,
  }))
}
