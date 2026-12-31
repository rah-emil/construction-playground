import type { AppearStyle } from './rules'

/** Momentary look of a mesh relative to its resting state. */
export interface Pose {
  /** Vertical scale, the bottom stays in place. */
  rise: number
  lift: number
  visibility: number
}

export const REST: Pose = { rise: 1, lift: 0, visibility: 1 }

export interface Transition {
  style: AppearStyle | 'sink' | 'leave'
  start: number
  duration: number
}

export const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const easeOut = (t: number): number => 1 - (1 - t) ** 3
/** A flat mesh has no normals to light, so scaling never reaches zero. */
const FLAT = 0.002

export function createTransition(style: Transition['style'], now: number, delay = 0): Transition {
  const duration = { rise: 520, pour: 850, drop: 420, fade: 380, sink: 750, leave: 260 }[style]
  return { style, start: now + delay, duration }
}

export function poseAt(transition: Transition, now: number): { pose: Pose; done: boolean } {
  const t = Math.max(0, Math.min(1, (now - transition.start) / transition.duration))
  const done = t >= 1
  switch (transition.style) {
    case 'rise':
      return { pose: { rise: Math.max(FLAT, easeOut(t)), lift: 0, visibility: t > 0 ? 1 : 0 }, done }
    case 'pour':
      return { pose: { rise: Math.max(FLAT, easeInOut(t)), lift: 0, visibility: t > 0 ? 1 : 0 }, done }
    case 'drop':
      return { pose: { rise: 1, lift: 0.45 * (1 - easeOut(t)), visibility: Math.min(1, t * 2) }, done }
    case 'fade':
      return { pose: { rise: 1, lift: 0, visibility: t }, done }
    case 'sink':
      return { pose: { rise: Math.max(FLAT, 1 - easeInOut(t)), lift: -0.01, visibility: 1 }, done }
    case 'leave':
      return { pose: { rise: 1, lift: 0, visibility: 1 - t }, done }
  }
}
