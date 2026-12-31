/**
 * Layers from inside to outside. Conductivity, W/(mK): declared or typical values, see the lesson.
 * XPS 0.036 is kept for every thickness as a teaching assumption: the cited product has 0.039 above 120 mm.
 */
export interface EnvelopeLayer {
  id: string
  name: string
  thickness: number
  conductivity: number
}

export const wallLayers = (insulation: number): EnvelopeLayer[] => [
  { id: 'plaster', name: 'Штукатурка', thickness: 0.015, conductivity: 0.35 },
  { id: 'block', name: 'Пустотелый блок', thickness: 0.25, conductivity: 0.3 },
  { id: 'eps', name: 'EPS', thickness: insulation, conductivity: 0.038 },
  { id: 'render', name: 'Наружный слой', thickness: 0.01, conductivity: 0.9 },
]

export const roofLayers = (insulation: number): EnvelopeLayer[] => [
  { id: 'slab', name: 'Бетонная плита', thickness: 0.2, conductivity: 2 },
  { id: 'xps', name: 'XPS', thickness: insulation, conductivity: 0.036 },
]
