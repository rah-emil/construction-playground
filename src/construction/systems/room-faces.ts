import type { Room } from '@/domain/building'
import type { BoxPrimitive } from '@/domain/geometry'
import type { BuildContext } from '../context'
import { grow, rect, rectArea, subtract, type Rect } from '../elements/rects'
import { box } from '../elements/shapes'
import { SIZE } from '../params'
import { columnNibs, facingBox, roomRect, roomSides, type Opening, type RoomSide } from '../plan'

/** Floor of a room inside the plaster, without the columns. */
export function floorParts(ctx: BuildContext, room: Room): Rect[] {
  const nibs = columnNibs(ctx.plan, room).map((r) => grow(r, SIZE.plaster))
  return subtract(grow(roomRect(room), -SIZE.plaster), nibs)
}

/** Strips of floor inside partition openings; they belong to the corridor. */
export function doorwayParts(ctx: BuildContext): Rect[] {
  return ctx.plan.partitions.flatMap((p) =>
    p.openings.map((o) => {
      const v0 = p.v0 - SIZE.plaster
      const v1 = p.v1 + SIZE.plaster
      return p.axis === 'x' ? rect(o.u0, v0, o.u1, v1) : rect(v0, o.u0, v1, o.u1)
    }),
  )
}

export interface FaceOptions {
  y0: number
  y1: number
  /** Distance of the layer from the masonry and its thickness. */
  offset: number
  thickness: number
  /** Only a part of a side, plan coordinate along it. */
  only?: (side: RoomSide) => [number, number] | null
}

/** A layer on all walls of a room: around openings and around columns that stick into the room. */
export function roomFaces(ctx: BuildContext, room: Room, o: FaceOptions): BoxPrimitive[] {
  const nibs = columnNibs(ctx.plan, room)
  const outer = o.offset + o.thickness
  const result: BoxPrimitive[] = []
  for (const side of roomSides(ctx.plan, room)) {
    const range = o.only ? o.only(side) : ([side.u0, side.u1] as [number, number])
    if (!range) continue
    const inset = side.axis === 'x' ? o.offset : outer
    const area = rect(Math.max(range[0], side.u0 + inset), o.y0, Math.min(range[1], side.u1 - inset), o.y1)
    const holes = [
      ...side.openings.map((x) => rect(x.u0, x.y0, x.u1, x.y1)),
      ...nibs
        .filter((r) => touches(side, r))
        .map((r) => {
          const [a, b] = along(side, r)
          return rect(a - outer, o.y0 - 1, b + outer, o.y1 + 1)
        }),
    ]
    for (const r of subtract(area, holes))
      result.push(facingBox(side, r.u0, r.u1, r.v0, r.v1, o.offset, outer))
  }
  if (!o.only) for (const nib of nibs) result.push(...nibFaces(room, nib, o))
  return result
}

const along = (side: RoomSide, r: Rect): [number, number] => (side.axis === 'x' ? [r.u0, r.u1] : [r.v0, r.v1])

function touches(side: RoomSide, r: Rect): boolean {
  const [a, b] = side.axis === 'x' ? [r.v0, r.v1] : [r.u0, r.u1]
  return Math.abs(a - side.face) < 1e-6 || Math.abs(b - side.face) < 1e-6
}

function nibFaces(room: Room, r: Rect, o: FaceOptions): BoxPrimitive[] {
  const a = o.offset
  const b = o.offset + o.thickness
  const free = {
    west: r.u0 > room.x0 + 1e-6,
    east: r.u1 < room.x1 - 1e-6,
    south: r.v0 > room.z0 + 1e-6,
    north: r.v1 < room.z1 - 1e-6,
  }
  const x0 = free.west ? r.u0 - b : r.u0 + b
  const x1 = free.east ? r.u1 + b : r.u1 - b
  const z0 = free.south ? r.v0 - a : r.v0 + b
  const z1 = free.north ? r.v1 + a : r.v1 - b
  const boxes: BoxPrimitive[] = []
  if (free.south && x1 > x0) boxes.push(box(x0, o.y0, r.v0 - b, x1, o.y1, r.v0 - a))
  if (free.north && x1 > x0) boxes.push(box(x0, o.y0, r.v1 + a, x1, o.y1, r.v1 + b))
  if (free.west && z1 > z0) boxes.push(box(r.u0 - b, o.y0, z0, r.u0 - a, o.y1, z1))
  if (free.east && z1 > z0) boxes.push(box(r.u1 + a, o.y0, z0, r.u1 + b, o.y1, z1))
  return boxes
}

/** Area of openings that cut the band y0..y1 of the walls, for formulas. */
export function openingArea(ctx: BuildContext, room: Room, y0: number, y1: number): number {
  return roomSides(ctx.plan, room).reduce(
    (sum, side) =>
      sum +
      side.openings.reduce((s: number, x: Opening) => {
        const r = rect(
          Math.max(x.u0, side.u0),
          Math.max(x.y0, y0),
          Math.min(x.u1, side.u1),
          Math.min(x.y1, y1),
        )
        return s + (r.u1 > r.u0 && r.v1 > r.v0 ? rectArea(r) : 0)
      }, 0),
    0,
  )
}
