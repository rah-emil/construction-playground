/** Small bridge for end-to-end tests: the canvas has no DOM elements to click. */
export {}

declare global {
  interface Window {
    __cp?: {
      readonly ready: boolean
      stats: () => {
        meshes: number
        materials: number
        geometries: number
        textures: number
        fps: number
      } | null
      /** Metres from the camera to the point it turns around. */
      cameraDistance: () => number | null
      pickElement: (id: string | null) => void
    }
  }
}
