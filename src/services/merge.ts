/**
 * Three-way merge of plain JSON: `base` is the state both sides started from. A side that did not change a value
 * gives way to the side that did, so a deletion or a reset is kept as well as an addition.
 */
import { sameJson } from './json'

/** `both` decides when the two sides changed the value differently; this side wins by default. */
export function mergeValue<T>(
  base: T,
  mine: T,
  theirs: T,
  both: (mine: T, theirs: T) => T = (value) => value,
): T {
  if (sameJson(mine, base)) return theirs
  if (sameJson(theirs, base) || sameJson(mine, theirs)) return mine
  return both(mine, theirs)
}

export function mergeFields<T extends object>(base: T, mine: T, theirs: T): T {
  const result = { ...theirs, ...mine }
  for (const key of Object.keys(result) as (keyof T)[])
    result[key] = mergeValue(base[key], mine[key], theirs[key])
  return result
}

export function mergeSets<T>(base: readonly T[], mine: readonly T[], theirs: readonly T[]): T[] {
  const all = [...theirs, ...mine.filter((item) => !theirs.includes(item))]
  return all.filter((item) => !base.includes(item) || (mine.includes(item) && theirs.includes(item)))
}

/**
 * Entries by id. `both` combines an entry that the two sides changed differently; undefined = deleted on that side.
 * By default a changed entry survives the deletion on the other side, and this side wins otherwise.
 */
export function mergeRecords<T>(
  base: Record<string, T>,
  mine: Record<string, T>,
  theirs: Record<string, T>,
  both: (base: T | undefined, mine: T | undefined, theirs: T | undefined) => T | undefined = (_, a, b) =>
    a ?? b,
): Record<string, T> {
  const result: Record<string, T> = {}
  for (const id of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
    const value = mergeValue<T | undefined>(base[id], mine[id], theirs[id], (a, b) => both(base[id], a, b))
    if (value !== undefined) result[id] = value
  }
  return result
}
