/** Teaching numbers of the roof drainage steps. The real overflow is sized by an engineer. */

/** Depth of water over the edge of a clean outlet in heavy rain, mm. Invented. */
export const NORMAL_DEPTH = 30
/** Load the structural engineer allows for standing water at the lowest point, kg/m². Invented. */
export const WATER_LIMIT = 100
/** Head one overflow of the lesson needs to carry the whole storm, mm. Invented. */
const ONE_HEAD = 60

/** Water over a weir: flow grows as head^1.5, so n equal openings need head / n^(2/3). */
export const overflowHead = (count: number) => ONE_HEAD / count ** (2 / 3)

/** Deepest water with both outlets blocked, mm. One millimetre on one square metre weighs one kilogram. */
export const blockedDepth = (sill: number, count: number) => sill + overflowHead(count)
