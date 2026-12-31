import type { BuildingElement, ElementKind, LayerId } from '@/domain/building'
import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, StageView } from '@/domain/education'
import type { Vec3 } from '@/domain/geometry'

export interface SceneContent {
  elements: BuildingElement[]
  overlays: Overlay[]
  looks: (materialId?: string, kind?: ElementKind) => MaterialLook
}

export interface DisplayOptions {
  hiddenLayers: LayerId[]
  ghostLayers: LayerId[]
  /** Element ids, or id prefixes ending with *. */
  highlight: string[]
  /** Everything on the positive side of the plane is cut away. */
  section: { axis: 'x' | 'y' | 'z'; position: number } | null
  /** Exploded view, 0..1. */
  explode: number
  grid: boolean
  labels: boolean
  dimensions: boolean
  /** Of the whole house without the ground, 0..1. */
  opacity: number
  xray: boolean
  /** Degrees; azimuth clockwise from north. null = pleasant default light. */
  sun: { azimuth: number; altitude: number } | null
}

export const DEFAULT_DISPLAY: DisplayOptions = {
  hiddenLayers: [],
  ghostLayers: [],
  highlight: [],
  section: null,
  explode: 0,
  grid: false,
  labels: true,
  dimensions: false,
  opacity: 1,
  xray: false,
  sun: null,
}

export interface Measurement {
  from: Vec3
  to: Vec3
  distance: number
}

export interface SceneStats {
  meshes: number
  materials: number
  geometries: number
  textures: number
  fps: number
}

export type SceneMode = 'orbit' | 'walk' | 'measure'
export type CameraView = StageView['camera']
