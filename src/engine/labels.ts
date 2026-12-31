import type { Vec3 } from '@/domain/geometry'

export interface LabelItem {
  id: string
  text: string
  at: Vec3
  kind: 'note' | 'dimension' | 'mark'
  /** Higher wins when labels collide. */
  priority: number
}

export interface LineItem {
  id: string
  from: Vec3
  to: Vec3
  kind: 'dimension' | 'measure'
}

/** Row-vector view-projection matrix, 16 numbers (Babylon layout). */
export type ViewProjection = ArrayLike<number>

export interface ScreenPoint {
  x: number
  y: number
  /** Clip w: distance along the view direction; not positive = behind the camera. */
  w: number
}

const NEAR = 0.05

function toClip(p: Vec3, m: ViewProjection): [number, number, number] {
  return [
    p.x * m[0]! + p.y * m[4]! + p.z * m[8]! + m[12]!,
    p.x * m[1]! + p.y * m[5]! + p.z * m[9]! + m[13]!,
    p.x * m[3]! + p.y * m[7]! + p.z * m[11]! + m[15]!,
  ]
}

function toScreen([x, y, w]: [number, number, number], width: number, height: number): ScreenPoint {
  return { x: ((x / w + 1) / 2) * width, y: ((1 - y / w) / 2) * height, w }
}

export function project(p: Vec3, m: ViewProjection, width: number, height: number): ScreenPoint | null {
  const clip = toClip(p, m)
  return clip[2] > NEAR ? toScreen(clip, width, height) : null
}

/** Projects a segment and cuts off the part behind the camera. */
export function projectSegment(
  from: Vec3,
  to: Vec3,
  m: ViewProjection,
  width: number,
  height: number,
): [ScreenPoint, ScreenPoint] | null {
  let a = toClip(from, m)
  let b = toClip(to, m)
  if (a[2] <= NEAR && b[2] <= NEAR) return null
  const cut = (outside: typeof a, inside: typeof a): typeof a => {
    const t = (NEAR * 1.01 - outside[2]) / (inside[2] - outside[2])
    return [0, 1, 2].map((i) => outside[i]! + (inside[i]! - outside[i]!) * t) as typeof a
  }
  if (a[2] <= NEAR) a = cut(a, b)
  else if (b[2] <= NEAR) b = cut(b, a)
  return [toScreen(a, width, height), toScreen(b, width, height)]
}

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export function overlaps(a: Rect, b: Rect, gap = 3): boolean {
  return (
    a.x < b.x + b.width + gap &&
    b.x < a.x + a.width + gap &&
    a.y < b.y + b.height + gap &&
    b.y < a.y + a.height + gap
  )
}

/** Greedy placement: important labels first, each tries a few positions around its anchor, the rest is hidden. */
export function placeLabels(
  labels: { anchor: ScreenPoint; width: number; height: number; centred: boolean }[],
  viewport: { width: number; height: number },
): (Rect | null)[] {
  const taken: Rect[] = []
  return labels.map(({ anchor, width, height, centred }) => {
    if (anchor.x < 0 || anchor.y < 0 || anchor.x > viewport.width || anchor.y > viewport.height) return null
    const candidates = centred
      ? [[-width / 2, -height / 2]]
      : [
          [-width / 2, -height - 14],
          [14, -height / 2],
          [-width - 14, -height / 2],
          [-width / 2, 14],
          [-width / 2, -height * 2 - 20],
        ]
    for (const [dx, dy] of candidates) {
      const rect = { x: anchor.x + dx!, y: anchor.y + dy!, width, height }
      if (
        rect.x < 2 ||
        rect.y < 2 ||
        rect.x + width > viewport.width - 2 ||
        rect.y + height > viewport.height - 2
      )
        continue
      if (taken.some((other) => overlaps(rect, other))) continue
      taken.push(rect)
      return rect
    }
    return null
  })
}

const SVG = 'http://www.w3.org/2000/svg'
const FONT = '500 12px system-ui, -apple-system, "Segoe UI", sans-serif'
const STYLE: Record<
  LabelItem['kind'],
  { background: string; color: string; border: string; padding: string }
> = {
  note: {
    background: 'rgba(255,255,255,.95)',
    color: '#1d2730',
    border: 'rgba(29,39,48,.18)',
    padding: '3px 8px',
  },
  dimension: {
    background: 'rgba(247,249,250,.94)',
    color: '#1f4e79',
    border: 'transparent',
    padding: '1px 5px',
  },
  mark: { background: 'rgba(238,241,243,.75)', color: '#4a5863', border: 'transparent', padding: '0 2px' },
}
const LINE_COLOR: Record<LineItem['kind'], string> = { dimension: '#1f4e79', measure: '#c2410c' }

interface LabelView {
  item: LabelItem
  element: HTMLElement
  width: number
  height: number
  rect: Rect | null
  anchor: ScreenPoint | null
}

/** HTML labels and SVG lines above the canvas. They never catch the pointer. */
export class LabelLayer {
  private readonly root: HTMLElement
  private readonly svg: SVGSVGElement
  private readonly views = new Map<string, LabelView>()
  private lines: LineItem[] = []
  private paths = new Map<string, SVGPathElement>()
  private leader: SVGPathElement

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div')
    this.root.style.cssText =
      'position:absolute;inset:0;overflow:hidden;pointer-events:none;user-select:none;contain:strict'
    this.svg = document.createElementNS(SVG, 'svg')
    this.svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
    this.leader = this.createPath('#1d2730', 1)
    this.root.append(this.svg)
    parent.append(this.root)
  }

  set(labels: readonly LabelItem[], lines: readonly LineItem[]): void {
    const wanted = new Set(labels.map((label) => label.id))
    for (const [id, view] of this.views) {
      if (wanted.has(id)) continue
      view.element.remove()
      this.views.delete(id)
    }
    for (const item of labels) {
      const known = this.views.get(item.id)
      if (known && known.item.kind === item.kind) {
        if (known.item.text !== item.text) {
          known.element.textContent = item.text
          known.width = 0
        }
        known.item = item
        continue
      }
      known?.element.remove()
      const element = document.createElement('div')
      const style = STYLE[item.kind]
      element.style.cssText =
        `position:absolute;left:0;top:0;visibility:hidden;white-space:nowrap;max-width:260px;overflow:hidden;` +
        `text-overflow:ellipsis;font:${FONT};line-height:16px;font-variant-numeric:tabular-nums;border-radius:6px;` +
        `background:${style.background};color:${style.color};border:1px solid ${style.border};padding:${style.padding};` +
        `pointer-events:none;will-change:transform`
      element.dataset.label = item.id
      element.textContent = item.text
      this.root.append(element)
      this.views.set(item.id, { item, element, width: 0, height: 0, rect: null, anchor: null })
    }
    this.lines = [...lines]
    const lineIds = new Set(lines.map((line) => line.id))
    for (const [id, path] of this.paths) {
      if (lineIds.has(id)) continue
      path.remove()
      this.paths.delete(id)
    }
    for (const line of lines) {
      if (!this.paths.has(line.id))
        this.paths.set(line.id, this.createPath(LINE_COLOR[line.kind], line.kind === 'measure' ? 2 : 1.3))
    }
  }

  /** Called after every rendered frame. */
  update(m: ViewProjection, width: number, height: number): void {
    for (const line of this.lines)
      this.paths.get(line.id)?.setAttribute('d', this.linePath(line, m, width, height))

    const views = [...this.views.values()]
    for (const view of views) {
      if (view.width === 0) {
        view.width = view.element.offsetWidth
        view.height = view.element.offsetHeight
      }
      view.anchor = project(view.item.at, m, width, height)
    }
    const visible = views
      .filter((view) => view.anchor)
      .sort((a, b) => b.item.priority - a.item.priority || a.anchor!.w - b.anchor!.w)
    const rects = placeLabels(
      visible.map((view) => ({
        anchor: view.anchor!,
        width: view.width,
        height: view.height,
        centred: view.item.kind !== 'note',
      })),
      { width, height },
    )
    for (const view of views) view.rect = null
    visible.forEach((view, i) => (view.rect = rects[i]!))
    let leader = ''
    for (const { element, rect, anchor, item } of views) {
      element.style.visibility = rect ? 'visible' : 'hidden'
      if (!rect) continue
      element.style.transform = `translate(${rect.x.toFixed(1)}px,${rect.y.toFixed(1)}px)`
      if (item.kind === 'note') leader += leaderPath(rect, anchor!)
    }
    this.leader.setAttribute('d', leader)
  }

  /** Draws the same labels on a 2D canvas for screenshots. */
  paint(context: CanvasRenderingContext2D, scale: number): void {
    context.save()
    context.scale(scale, scale)
    for (const line of this.lines) {
      const d = this.paths.get(line.id)?.getAttribute('d')
      if (!d) continue
      context.strokeStyle = LINE_COLOR[line.kind]
      context.lineWidth = line.kind === 'measure' ? 2 : 1.3
      context.stroke(new Path2D(d))
    }
    context.strokeStyle = '#1d2730'
    context.lineWidth = 1
    context.stroke(new Path2D(this.leader.getAttribute('d') ?? ''))
    context.font = FONT
    context.textBaseline = 'middle'
    context.textAlign = 'center'
    for (const { item, rect } of this.views.values()) {
      if (!rect) continue
      const style = STYLE[item.kind]
      context.beginPath()
      context.roundRect(rect.x, rect.y, rect.width, rect.height, 6)
      context.fillStyle = style.background
      context.fill()
      context.strokeStyle = style.border
      context.stroke()
      context.fillStyle = style.color
      context.fillText(item.text, rect.x + rect.width / 2, rect.y + rect.height / 2 + 0.5, rect.width - 6)
    }
    context.restore()
  }

  dispose(): void {
    this.root.remove()
    this.views.clear()
    this.paths.clear()
  }

  private createPath(color: string, width: number): SVGPathElement {
    const path = document.createElementNS(SVG, 'path')
    path.setAttribute('fill', 'none')
    path.setAttribute('stroke', color)
    path.setAttribute('stroke-width', String(width))
    path.setAttribute('stroke-linecap', 'round')
    this.svg.append(path)
    return path
  }

  private linePath(line: LineItem, m: ViewProjection, width: number, height: number): string {
    const ends = projectSegment(line.from, line.to, m, width, height)
    if (!ends) return ''
    const [a, b] = ends
    const length = Math.hypot(b.x - a.x, b.y - a.y)
    if (length < 2) return ''
    const f = (v: number): string => v.toFixed(1)
    let d = `M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}`
    // Architect's ticks: short strokes at 45 degrees to the dimension line, the same size at any zoom.
    const ux = (b.x - a.x) / length
    const uy = (b.y - a.y) / length
    const tx = (ux - uy) * 5
    const ty = (ux + uy) * 5
    for (const p of ends) d += `M${f(p.x - tx)} ${f(p.y - ty)}L${f(p.x + tx)} ${f(p.y + ty)}`
    return d
  }
}

function leaderPath(rect: Rect, anchor: ScreenPoint): string {
  const x = Math.max(rect.x, Math.min(anchor.x, rect.x + rect.width))
  const y = Math.max(rect.y, Math.min(anchor.y, rect.y + rect.height))
  const f = (v: number): string => v.toFixed(1)
  const dot = `M${f(anchor.x - 2)} ${f(anchor.y)}a2 2 0 1 0 4 0a2 2 0 1 0 -4 0`
  return `M${f(x)} ${f(y)}L${f(anchor.x)} ${f(anchor.y)}${dot}`
}
