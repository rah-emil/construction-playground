import type { HouseScene } from '@/engine'

/** Two scenes look from the same place. Returns a function that unlinks them. */
export function linkCameras(first: HouseScene, second: HouseScene): () => void {
  // While one scene is being moved by the other, its own reports are an echo.
  let following = false
  const follow = (target: HouseScene) => (pose: Parameters<Parameters<HouseScene['onCamera']>[0]>[0]) => {
    if (following) return
    following = true
    target.setCamera(pose, { animate: false })
    following = false
  }
  const stops = [first.onCamera(follow(second)), second.onCamera(follow(first))]
  return () => stops.forEach((stop) => stop())
}
