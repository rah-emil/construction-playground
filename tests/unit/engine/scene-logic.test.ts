import { describe, expect, it } from 'vitest'
import type { Overlay } from '@/domain/education'
import { createTransition, poseAt } from '@/engine/animation'
import { facingCut, fitRadius, nearestAngle, presetPose } from '@/engine/cameras'
import { nudge, overlaps, placeLabels, project, projectSegment, wrapText } from '@/engine/labels'
import { sunVector } from '@/engine/lighting'
import { arrowPrimitives, overlayAnnotations } from '@/engine/overlays'
import { NEUTRAL, PATTERN_SIZE, patternPixels, PATTERNS } from '@/engine/patterns'
import { visibleSpan } from '@/engine/picking'
import { pinchFactor } from '@/engine/pinch'
import { explodeOffset, matchesAny } from '@/engine/rules'

const house = { min: { x: 0, y: 0, z: 0 }, max: { x: 15, y: 3, z: 9.6 } }
const centre = { x: 7.5, y: 1.5, z: 4.8 }

describe('section ray', () => {
  it('starts at the plane when the eye is in the removed half', () => {
    expect(visibleSpan(5, -0.5, 100)).toEqual({ start: 10, end: 100 })
    expect(visibleSpan(5, 0.5, 100)).toBeNull()
  })
  it('ends at the plane when the eye is in the kept half', () => {
    expect(visibleSpan(-5, 0.5, 100)).toEqual({ start: 0, end: 10 })
    expect(visibleSpan(-5, -0.5, 100)).toEqual({ start: 0, end: 100 })
  })
})

describe('trackpad pinch', () => {
  it('follows the fingers and undoes itself', () => {
    expect(pinchFactor(-10)).toBeCloseTo(1.105, 3)
    expect(pinchFactor(-10) * pinchFactor(10)).toBeCloseTo(1)
    expect(pinchFactor(0)).toBe(1)
  })
  it('limits one notch of a wheel with Ctrl held', () => {
    expect(pinchFactor(-120)).toBeCloseTo(1.284, 3)
    expect(pinchFactor(3, 1)).toBeCloseTo(0.779, 3)
  })
})

describe('camera', () => {
  it('looks from the south for the front view and from the open side of a cut', () => {
    const front = presetPose('front', house, 1.6)!
    expect(Math.sin(front.alpha)).toBeCloseTo(-1)
    expect(Math.sin(presetPose('iso', house, 1.6)!.alpha)).toBeLessThan(0)
    expect(Math.sin(presetPose('iso', house, 1.6, 'z')!.alpha)).toBeGreaterThan(0)
    expect(Math.cos(presetPose('iso', house, 1.6, 'x')!.alpha)).toBeGreaterThan(0)
    expect(presetPose('free', house, 1.6)).toBeNull()
  })
  it('turns to the open side of a cut and keeps a good view', () => {
    const pose = { target: centre, alpha: -1, beta: 1.1, radius: 7 }
    const open = (alpha: number, axis: 'x' | 'z'): number => {
      const next = facingCut({ ...pose, alpha }, axis)
      expect(next.radius).toBe(7)
      return (axis === 'x' ? Math.cos(next.alpha) : Math.sin(next.alpha)) * Math.sin(next.beta)
    }
    for (let alpha = -3; alpha <= 3; alpha += 0.5) {
      expect(open(alpha, 'x')).toBeGreaterThan(0.3)
      expect(open(alpha, 'z')).toBeGreaterThan(0.3)
    }
    expect(facingCut({ ...pose, alpha: 1 }, 'z').alpha).toBe(1)
    expect(facingCut({ ...pose, beta: 1.5 }, 'y').beta).toBeLessThan(1)
  })
  it('moves back for a narrow window and turns the short way', () => {
    expect(fitRadius(house, centre, -1, 1, 0.6)).toBeGreaterThan(fitRadius(house, centre, -1, 1, 1.6))
    expect(nearestAngle(0.1, 6.2)).toBeCloseTo(0.1 + Math.PI * 2)
  })
})

describe('sun', () => {
  it('counts azimuth clockwise from north', () => {
    expect(sunVector(90, 0).x).toBeCloseTo(1)
    expect(sunVector(180, 0).z).toBeCloseTo(-1)
    expect(sunVector(10, 90).y).toBeCloseTo(1)
  })
})

describe('labels', () => {
  // Camera at the origin looking along +z: clip = (x, y, z, z).
  const matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0]
  it('projects points and rejects those behind the camera', () => {
    expect(project({ x: 0, y: 0, z: 5 }, matrix, 200, 100)).toMatchObject({ x: 100, y: 50 })
    expect(project({ x: 0, y: 0, z: -5 }, matrix, 200, 100)).toBeNull()
  })
  it('cuts segments at the camera', () => {
    const segment = projectSegment({ x: 1, y: 0, z: 5 }, { x: 1, y: 0, z: -5 }, matrix, 200, 100)!
    expect(segment.every((p) => Number.isFinite(p.x) && p.w > 0)).toBe(true)
    expect(projectSegment({ x: 0, y: 0, z: -1 }, { x: 0, y: 0, z: -5 }, matrix, 200, 100)).toBeNull()
  })
  it('wraps long texts evenly and never cuts them', () => {
    const measure = (text: string): number => text.length * 7
    expect(wrapText('Щебень', measure)).toEqual(['Щебень'])
    const text = 'Вода поднимается по порам грунта и останавливается у щебня'
    const lines = wrapText(text, measure)
    expect(lines.join(' ')).toBe(text)
    expect(lines.length).toBeLessThanOrEqual(3)
    expect(Math.min(...lines.map((l) => l.length))).toBeGreaterThan(10)
    const long = `${text} ${text} ${text}`
    expect(wrapText(long, measure)).toHaveLength(3)
    expect(wrapText(long, measure).join(' ')).toBe(long)
  })
  it('moves labels out from under toolbars and back into the canvas', () => {
    const viewport = { width: 400, height: 300 }
    const toolbar = { x: 8, y: 8, width: 40, height: 200 }
    const size = { width: 100, height: 20, centred: false }
    const inside = (r: { x: number; y: number; width: number; height: number }): boolean =>
      r.x >= 0 && r.y >= 0 && r.x + r.width <= 400 && r.y + r.height <= 300
    for (const anchor of [
      { x: 20, y: 100, w: 1 },
      { x: 399, y: 5, w: 1 },
      { x: 60, y: 299, w: 1 },
    ]) {
      const [rect] = placeLabels([{ ...size, anchor }], viewport, [toolbar])
      expect(rect && inside(rect) && !overlaps(rect, toolbar)).toBe(true)
    }
    const free = { x: 200, y: 150, width: 100, height: 20 }
    expect(nudge(free, viewport, [toolbar])).toEqual(free)
    expect(nudge({ ...free, width: 500 }, viewport, [])).toBeNull()
    const mark = { ...size, anchor: { x: 20, y: 100, w: 1 }, centred: true, fixed: true }
    expect(placeLabels([mark], viewport, [toolbar])).toEqual([null])
  })
  it('puts a label that points elsewhere exactly where the author placed it, if there is room', () => {
    const target = { x: 20, y: 20, w: 1 }
    const label = { anchor: { x: 150, y: 100, w: 1 }, target, width: 80, height: 20, centred: false }
    const [first, second] = placeLabels([label, label], { width: 300, height: 200 })
    expect(first).toEqual({ x: 110, y: 90, width: 80, height: 20 })
    expect(second && overlaps(first!, second)).toBe(false)
  })
  it('does not cover the end of a leader line while there is another place', () => {
    const label = { anchor: { x: 150, y: 100, w: 1 }, width: 80, height: 20, centred: false }
    const dot = { x: 155, y: 102, w: 1 }
    const [rect] = placeLabels([{ ...label, target: dot }], { width: 300, height: 200 })
    expect(rect && overlaps(rect, { ...dot, width: 0, height: 0 }, 0)).toBe(false)
  })
  it('keeps a label in view as long as the part it points to is in view', () => {
    const label = { anchor: { x: 350, y: 100, w: 1 }, width: 80, height: 20, centred: false }
    const viewport = { width: 300, height: 200 }
    const [shown, hidden] = [
      { x: 200, y: 50, w: 1 },
      { x: 400, y: 50, w: 1 },
    ].map((target) => placeLabels([{ ...label, target }], viewport)[0])
    expect(shown!.x + shown!.width).toBeLessThan(viewport.width)
    expect(hidden).toBeNull()
  })
  it('hides labels that find no free place', () => {
    const label = { anchor: { x: 150, y: 100, w: 1 }, width: 80, height: 20, centred: false }
    const rects = placeLabels(
      Array.from({ length: 12 }, () => label),
      { width: 300, height: 200 },
    )
    const shown = rects.filter((r) => r !== null)
    expect(rects[0]).not.toBeNull()
    expect(shown.length).toBeLessThan(12)
    shown.forEach((a, i) => shown.slice(i + 1).forEach((b) => expect(overlaps(a, b)).toBe(false)))
  })
})

describe('overlays', () => {
  it('passes on where the line of a label ends', () => {
    const [labelAt, pointTo] = [
      { x: 1, y: 2, z: 3 },
      { x: 4, y: 5, z: 6 },
    ]
    const items = [{ id: 'a', label: 'A', labelAt, pointTo }]
    const { labels } = overlayAnnotations([{ id: 'o', title: 'O', items }])
    expect(labels[0]).toMatchObject({ at: labelAt, target: pointTo })
  })
  it('formats dimension text and keeps a custom one', () => {
    const from = { x: 0, y: 0, z: 0 }
    const to = { x: 1.25, y: 0, z: 0 }
    const overlay: Overlay = {
      id: 'o',
      title: '',
      items: [
        { id: 'a', dimension: { from, to } },
        { id: 'b', dimension: { from, to, text: '≥ 1 м' } },
        { id: 'c', label: 'Нагрузка', arrow: { from, to } },
      ],
    }
    const { labels, lines } = overlayAnnotations([overlay])
    expect(labels.map((l) => l.text)).toEqual(['1,25 м', '≥ 1 м', 'Нагрузка'])
    expect(lines).toHaveLength(2)
    expect(arrowPrimitives({ from, to: from })).toEqual([])
  })
})

describe('patterns', () => {
  it('are deterministic, near the neutral tone and seamless', () => {
    for (const [name, spec] of Object.entries(PATTERNS)) {
      if (!spec.textured) continue
      const pixels = patternPixels(name as keyof typeof PATTERNS)
      let sum = 0
      let seam = 0
      let inner = 0
      const at = (x: number, y: number): number => pixels[(y * PATTERN_SIZE + x) * 4]!
      for (let y = 0; y < PATTERN_SIZE; y++) {
        for (let x = 0; x < PATTERN_SIZE; x++) sum += at(x, y)
        seam += Math.abs(at(0, y) - at(PATTERN_SIZE - 1, y))
        inner += Math.abs(at(100, y) - at(101, y))
      }
      expect(Math.abs(sum / PATTERN_SIZE ** 2 / 255 - NEUTRAL), name).toBeLessThan(0.12)
      expect(seam / PATTERN_SIZE, name).toBeLessThan(inner / PATTERN_SIZE + 14)
    }
  })
})

describe('display rules', () => {
  it('matches ids and prefixes', () => {
    expect(matchesAny('column.B2', ['column.*'])).toBe(true)
    expect(matchesAny('column.B2', ['column'])).toBe(false)
    expect(matchesAny('column.B2', ['column.B2'])).toBe(true)
  })
  it('lifts the roof above the walls', () => {
    const element = (layer: string, addedBy: string) =>
      ({ layer, addedBy, kind: 'wall' }) as unknown as Parameters<typeof explodeOffset>[0]
    const lift = (layer: string, by: string): number => explodeOffset(element(layer, by), centre, centre, 1).y
    expect(lift('terrain', 'site.clear')).toBe(0)
    expect(lift('walls', 'walls.to-sill')).toBeGreaterThan(lift('rebar', 'fnd.rebar'))
    expect(lift('insulation', 'roof.insulation')).toBeGreaterThan(lift('walls', 'walls.to-sill'))
  })
  it('animations end at rest or gone', () => {
    for (const style of ['rise', 'pour', 'drop', 'fade'] as const) {
      expect(poseAt(createTransition(style, 0), 5000)).toEqual({
        pose: { rise: 1, lift: 0, visibility: 1 },
        done: true,
      })
    }
    expect(poseAt(createTransition('leave', 0), 5000).pose.visibility).toBe(0)
  })
})
