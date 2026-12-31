/**
 * Engine-independent geometry. No Babylon imports are allowed in src/domain and src/construction.
 *
 * Units: metres, degrees. Axes: x = east, y = up, z = north (left-handed, same as Babylon, no conversion).
 * Origin: south-west outer corner of the reinforced concrete frame, y = 0 is the TOP of the structural
 * ground slab. Finished floor is about +0.15, ground around the house is about -0.30.
 * The plot spans x from -7.5 to 22.5 and z from -11 to 19 (30 x 30 m). South is -z, the terrace side.
 */
export interface Vec3 {
  x: number
  y: number
  z: number
}

/** Point in plan: x = east, z = north. */
export interface PlanPoint {
  x: number
  z: number
}

/** Box given by its centre and full size; `rotY` rotates around the vertical axis. */
export interface BoxPrimitive {
  type: 'box'
  center: Vec3
  size: Vec3
  rotY?: number
}

/** Straight round bar / pipe / column between two points. */
export interface CylinderPrimitive {
  type: 'cylinder'
  from: Vec3
  to: Vec3
  radius: number
  /** Second radius for cones; defaults to `radius`. */
  radiusTo?: number
}

/** Pipe or cable along a polyline. */
export interface TubePrimitive {
  type: 'tube'
  points: Vec3[]
  radius: number
}

/** Vertical extrusion of a simple plan polygon, optionally with holes. */
export interface PrismPrimitive {
  type: 'prism'
  polygon: PlanPoint[]
  holes?: PlanPoint[][]
  y0: number
  y1: number
}

/**
 * Solid between two surfaces given on a regular plan grid: terrain, soil layers, screed to falls.
 * nx, nz = number of cells. Arrays hold (nx + 1) * (nz + 1) heights, row-major: index = iz * (nx + 1) + ix.
 * An excavation is simply a grid with lower `top` values.
 */
export interface GridSolidPrimitive {
  type: 'gridSolid'
  x0: number
  z0: number
  x1: number
  z1: number
  nx: number
  nz: number
  top: number[]
  bottom: number[]
}

export interface SpherePrimitive {
  type: 'sphere'
  center: Vec3
  radius: number
}

export type Primitive =
  BoxPrimitive | CylinderPrimitive | TubePrimitive | PrismPrimitive | GridSolidPrimitive | SpherePrimitive
