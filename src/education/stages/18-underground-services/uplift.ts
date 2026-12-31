/** Invented pool shell of the uplift lesson: inner size 8 x 4 x 1.5 m, concrete 0.2 m thick. */
export const POOL = { length: 8, width: 4, depth: 1.5, wall: 0.2 }
const CONCRETE = 2500
const WATER = 1000
/** Extra strength the lesson asks for. The engineer chooses the real factor. */
export const SAFETY = 1.2

const outerArea = (POOL.length + 2 * POOL.wall) * (POOL.width + 2 * POOL.wall)
const innerArea = POOL.length * POOL.width
/** Underside of the shell below the ground, m. */
export const BOTTOM = POOL.depth + POOL.wall
export const SHELL_MASS = (outerArea * BOTTOM - innerArea * POOL.depth) * CONCRETE

/** Archimedes: ground water pushes up with the weight of the water the shell displaces. All in kg. */
export function uplift({ groundwater, fill }: { groundwater: number; fill: number }) {
  const up = outerArea * Math.max(0, BOTTOM - groundwater) * WATER
  const down = SHELL_MASS + innerArea * fill * WATER
  return { up, down, factor: up > 0 ? down / up : Infinity }
}
/** Height of ground water above the underside that lifts the empty shell, m. */
export const FLOAT_HEAD = SHELL_MASS / (outerArea * WATER)
