import type { Overlay, OverlayItem } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { boundsOf, centreOf } from './geometry'
import type { LabelItem, LineItem } from './labels'

export const ARROW_COLOR = '#e2562b'

const mix = (a: Vec3, b: Vec3, t: number): Vec3 => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  z: a.z + (b.z - a.z) * t,
})

export const distance = (a: Vec3, b: Vec3): number => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)

/** Shaft and head as ordinary primitives. `width` = diameter of the shaft. */
export function arrowPrimitives(arrow: NonNullable<OverlayItem['arrow']>): Primitive[] {
  const { from, to } = arrow
  const length = distance(from, to)
  if (length < 1e-4) return []
  const width = arrow.width ?? Math.max(0.05, Math.min(0.12, length * 0.05))
  const head = Math.min(width * 4, length * 0.45)
  const neck = mix(from, to, 1 - head / length)
  return [
    { type: 'cylinder', from, to: neck, radius: width / 2 },
    { type: 'cylinder', from: neck, to, radius: width * 1.35, radiusTo: 0 },
  ]
}

export function formatMetres(value: number): string {
  return `${value.toFixed(2).replace('.', ',')} м`
}

function labelPoint(item: OverlayItem): Vec3 | null {
  if (item.labelAt) return item.labelAt
  if (item.geometry?.length) {
    const bounds = boundsOf(item.geometry)
    if (bounds) return centreOf(bounds)
  }
  if (item.arrow) return mix(item.arrow.from, item.arrow.to, 0.5)
  if (item.dimension) return mix(item.dimension.from, item.dimension.to, 0.5)
  return null
}

/** Texts and dimension lines of all overlays. */
export function overlayAnnotations(overlays: readonly Overlay[]): { labels: LabelItem[]; lines: LineItem[] } {
  const labels: LabelItem[] = []
  const lines: LineItem[] = []
  for (const overlay of overlays) {
    for (const item of overlay.items) {
      const id = `${overlay.id}/${item.id}`
      if (item.dimension) {
        const { from, to, text } = item.dimension
        lines.push({ id: `${id}:line`, from, to, kind: 'dimension' })
        labels.push({
          id: `${id}:size`,
          text: text ?? formatMetres(distance(from, to)),
          at: mix(from, to, 0.5),
          kind: 'dimension',
          priority: 6,
        })
      }
      // With only a dimension, its own text is enough unless the author placed the label.
      const at =
        item.label && (!item.dimension || item.labelAt || item.geometry || item.arrow)
          ? labelPoint(item)
          : null
      if (at) labels.push({ id, text: item.label!, at, target: item.pointTo, kind: 'note', priority: 5 })
    }
  }
  return { labels, lines }
}
