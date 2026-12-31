/** Translates a StageView plus the user's own display choices into plain input for the 3D engine. */
import { LAYERS, elementsAt } from '@/construction'
import type { BuildingElement, ElementKind, HouseParams, LayerId } from '@/domain/building'
import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, SceneContext, StageOverlays, StageView } from '@/domain/education'
import type { EnvironmentState } from '@/domain/environment'
import { getMaterial } from '@/catalog'
import { getContext } from './model'

export interface SceneRequest {
  /** A new key means a new picture: the camera moves and one-off display choices are dropped. */
  key: string
  view: StageView
  overlays: StageOverlays | null
  params: HouseParams
  environment: EnvironmentState
}

export interface UserDisplay {
  /** Explicit choice per layer; anything missing follows the lesson. */
  layers: Partial<Record<LayerId, 'show' | 'ghost' | 'hide'>>
  section: { axis: 'x' | 'y' | 'z'; position: number } | null | undefined
  explode: number | undefined
  dimensions: boolean | undefined
}

export interface ScenePlan {
  context: SceneContext
  elements: BuildingElement[]
  overlays: Overlay[]
  hiddenLayers: LayerId[]
  ghostLayers: LayerId[]
  highlight: string[]
  section: { axis: 'x' | 'y' | 'z'; position: number } | null
  explode: number
  dimensions: boolean
}

export function layerMode(view: StageView, user: UserDisplay, layer: LayerId): 'show' | 'ghost' | 'hide' {
  const chosen = user.layers[layer]
  if (chosen) return chosen
  if (view.ghost?.includes(layer)) return 'ghost'
  return !view.layers || view.layers.includes(layer) ? 'show' : 'hide'
}

/** "wall.*" -> every id that starts with "wall.". */
export function expandIds(patterns: readonly string[], elements: readonly BuildingElement[]): string[] {
  return elements
    .filter(({ id }) =>
      patterns.some((pattern) =>
        pattern.endsWith('*') ? id.startsWith(pattern.slice(0, -1)) : id === pattern,
      ),
    )
    .map(({ id }) => id)
}

export function planScene(request: SceneRequest, user: UserDisplay): ScenePlan {
  const { view } = request
  const context = getContext({ ...request.params, ...view.params }, request.environment)
  const elements = elementsAt(context.model, view.at)
  const wanted = view.overlays ?? []
  const overlays =
    wanted.length > 0 && request.overlays
      ? request.overlays(context).filter((overlay) => wanted.includes(overlay.id))
      : []
  const modes = LAYERS.map(({ id }) => ({ id, mode: layerMode(view, user, id) }))
  return {
    context,
    elements,
    overlays,
    hiddenLayers: modes.filter(({ mode }) => mode === 'hide').map(({ id }) => id),
    ghostLayers: modes.filter(({ mode }) => mode === 'ghost').map(({ id }) => id),
    highlight: expandIds(view.highlight ?? [], elements),
    section: user.section === undefined ? (view.section ?? null) : user.section,
    explode: user.explode ?? view.explode ?? 0,
    dimensions: user.dimensions ?? view.dimensions ?? false,
  }
}

const KIND_LOOKS: Partial<Record<ElementKind, MaterialLook>> = {
  terrain: { color: '#93a375', pattern: 'grass', scale: 2 },
  'soil-layer': { color: '#a98a62', pattern: 'soil', scale: 1.5 },
  groundwater: { color: '#4f8fb8', pattern: 'water', opacity: 0.45 },
  excavation: { color: '#8d7350', pattern: 'soil', scale: 1.5 },
  'set-out': { color: '#c2410c', pattern: 'plain' },
  plant: { color: '#6b8e4e', pattern: 'plain' },
  pool: { color: '#4f9fc0', pattern: 'water', opacity: 0.8 },
  furniture: { color: '#b89b78', pattern: 'wood' },
  device: { color: '#e6e6e2', pattern: 'plain' },
  appliance: { color: '#d7dad9', pattern: 'metal' },
}
const PLAIN_LOOK: MaterialLook = { color: '#c9cbc7', pattern: 'plain' }

export function lookOf(materialId?: string, kind?: ElementKind): MaterialLook {
  return (materialId && getMaterial(materialId)?.look) || (kind && KIND_LOOKS[kind]) || PLAIN_LOOK
}
