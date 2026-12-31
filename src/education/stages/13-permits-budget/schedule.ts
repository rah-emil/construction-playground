/** Teaching durations in weeks. They are not a forecast for a real house. */
export const WEEKS = {
  foundation: 4,
  frame: 6,
  walls: 4,
  windowLead: 10,
  windowInstall: 1,
  finish: 6,
  fence: 5,
}

export interface Plan {
  /** Week when the windows are ordered. */
  order: number
  /** Weeks saved by a second crew. */
  fasterFrame?: number
  fasterFence?: number
}

export function schedule({ order, fasterFrame = 0, fasterFence = 0 }: Plan) {
  const frameEnd = WEEKS.foundation + WEEKS.frame - fasterFrame
  const wallsEnd = frameEnd + WEEKS.walls
  const windowsReady = order + WEEKS.windowLead
  const installStart = Math.max(wallsEnd, windowsReady)
  const finishStart = installStart + WEEKS.windowInstall
  const finishEnd = finishStart + WEEKS.finish
  const fenceEnd = wallsEnd + WEEKS.fence - fasterFence
  return {
    frameEnd,
    wallsEnd,
    windowsReady,
    installStart,
    finishStart,
    finishEnd,
    fenceEnd,
    end: Math.max(finishEnd, fenceEnd),
    /** Positive: spare weeks before the windows are needed. Negative: the house waits for them. */
    windowFloat: wallsEnd - windowsReady,
  }
}

/** The plan shown in the 3D chart. */
export const BASE_ORDER = 2
