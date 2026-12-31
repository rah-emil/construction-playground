/** EOA Limassol names about this depth of the public connection below the ground, m. The lesson puts ground and road on one level. */
export const CONNECTION_DEPTH = 1.3
/** Teaching numbers: depth of the pipe under the floor where it leaves the house, m, and its fall. */
export const OUTLET_DEPTH = 0.6
export const FALL = 0.02

/** How far above the public pipe the private one arrives, m; below zero it needs a pump. `floor` is above the road. */
export const sewerMargin = (floor: number, distance: number) =>
  floor - OUTLET_DEPTH - FALL * distance + CONNECTION_DEPTH
