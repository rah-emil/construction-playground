/** How kinds and layers behave in the scene. Plain data and pure functions. */
import type { BuildingElement, ElementKind, LayerId } from '@/domain/building'
import type { Vec3 } from '@/domain/geometry'

export const GROUND_LAYERS: ReadonlySet<LayerId> = new Set([
  'terrain',
  'soil',
  'water',
  'site',
  'earthworks',
  'landscape',
])
export const GROUND_KINDS: ReadonlySet<ElementKind> = new Set(['terrain', 'soil-layer', 'excavation'])
export const SERVICE_LAYERS: ReadonlySet<LayerId> = new Set([
  'plumbing',
  'sewer',
  'electrical',
  'low-current',
  'ventilation',
  'hvac',
])

export type AppearStyle = 'rise' | 'pour' | 'drop' | 'fade'

export function appearStyle(kind: ElementKind): AppearStyle {
  switch (kind) {
    case 'formwork':
    case 'wall':
    case 'partition':
    case 'fence':
    case 'plant':
      return 'rise'
    case 'foundation':
    case 'concrete-slab':
    case 'column':
    case 'beam':
      return 'pour'
    case 'terrain':
    case 'soil-layer':
    case 'groundwater':
    case 'excavation':
    case 'pipe':
    case 'cable':
    case 'duct':
    case 'plaster':
    case 'paint':
    case 'membrane':
      return 'fade'
    default:
      return 'drop'
  }
}

/** Dug-out soil sinks, everything else fades away. */
export function sinksOnRemoval(kind: ElementKind): boolean {
  return GROUND_KINDS.has(kind)
}

/** In a section, small things embedded in bigger ones win where both are cut. */
export function capPriority(kind: ElementKind): number {
  if (kind === 'rebar' || kind === 'pipe' || kind === 'cable' || kind === 'duct') return 3
  if (kind === 'membrane') return 2
  if (kind === 'column' || kind === 'beam' || kind === 'lintel' || kind === 'groundwater') return 1
  return 0
}

/** Height of the storeys of the exploded view at factor 1, m. */
const LIFT = {
  ground: 0,
  foundation: 1.6,
  floor: 3.2,
  walls: 4.4,
  services: 4.4,
  slab: 7.2,
  roof: 9.4,
  solar: 11.2,
}

export function explodeGroup(
  element: Pick<BuildingElement, 'layer' | 'addedBy' | 'kind'>,
): keyof typeof LIFT {
  const { layer, addedBy, kind } = element
  if (GROUND_LAYERS.has(layer)) return 'ground'
  if (/^(fnd|ug|earth|site)\./.test(addedBy) || layer === 'foundation') return 'foundation'
  if (layer === 'solar') return 'solar'
  if (addedBy.startsWith('roof.') || layer === 'roof') return 'roof'
  if (addedBy.startsWith('slab.') || kind === 'ceiling') return 'slab'
  if (
    kind === 'floor-layer' ||
    addedBy === 'fin.screed' ||
    addedBy === 'fin.floors' ||
    addedBy === 'fin.heating'
  ) {
    return 'floor'
  }
  return SERVICE_LAYERS.has(layer) ? 'services' : 'walls'
}

export function explodeOffset(
  element: BuildingElement,
  centre: Vec3,
  houseCentre: Vec3,
  factor: number,
): Vec3 {
  if (factor <= 0) return { x: 0, y: 0, z: 0 }
  const group = explodeGroup(element)
  const outward =
    group === 'ground' || group === 'foundation' || group === 'floor'
      ? 0
      : element.layer === 'facade'
        ? 0.35
        : 0.12
  return {
    x: (centre.x - houseCentre.x) * outward * factor,
    y: LIFT[group] * factor,
    z: (centre.z - houseCentre.z) * outward * factor,
  }
}

/**
 * Tint of highlighted parts. The outline does the pointing, so the material keeps its own colour. Bars are
 * thinner than an outline, it would cover the steel completely: they are marked by a stronger tint alone.
 */
export const isThin = (element: BuildingElement): boolean => element.kind === 'rebar'
export const highlightTint = (element: BuildingElement): number => (isThin(element) ? 0.6 : 0.05)

export function matchesAny(id: string, patterns: readonly string[]): boolean {
  return patterns.some((p) => (p.endsWith('*') ? id.startsWith(p.slice(0, -1)) : p === id))
}
