export { HouseScene } from './HouseScene'
export type { OrbitPose } from './cameras'
export type { DisplayOptions, Measurement, SceneContent, SceneMode, SceneStats } from './types'
export type { StabilityDemo, StabilityVariant } from './physicsDemo'

/** The physics demo is a separate chunk: Havok is about 2 MB and most visitors never open it. */
export async function loadStabilityDemo() {
  return (await import('./physicsDemo')).StabilityDemo
}
