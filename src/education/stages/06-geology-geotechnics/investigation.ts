/** Pictures of the investigation: depth, penetration test, laboratory and settlement in time. */
import type { MaterialLook } from '@/domain/catalog'
import type { OverlayItem, SceneContext } from '@/domain/education'
import type { Primitive } from '@/domain/geometry'
import { formatNumber } from '@/utils/units'
import { blowsOf, LOOSE, WEAK_LOG, raftDepth, REFUSAL, settledShare } from './ground'
import { box, CONCRETE, depthsOf, groundOf, INK, LOAD, look, rod, soilLook, v } from './helpers'

/** A spade, a trial pit and a borehole under the raft, seen from its short side. */
export function howDeep(context: SceneContext): OverlayItem[] {
  const { length: L, width: W } = context.model.params
  const y = groundOf(context)(0)
  const x = L + 0.8
  const deep = raftDepth(W)
  const bodies = [
    { id: 'spade', z: 1, depth: 0.5, label: 'Лопата: 0,5 м', color: '#c0262d' },
    { id: 'pit', z: W * 0.42, depth: 3, label: 'Шурф: около 3 м', color: '#e0a100' },
    { id: 'hole', z: W * 0.78, depth: deep, label: `Скважина: ${formatNumber(deep, 1)} м`, color: '#4d7c0f' },
  ]
  return [
    { id: 'raft', look: CONCRETE, geometry: [box(0, y, 0, L + 0.8, y + 0.4, W)] },
    {
      id: 'width',
      dimension: {
        from: v(x, y + 1.2, 0),
        to: v(x, y + 1.2, W),
        text: `Ширина плиты ${formatNumber(W, 1)} м`,
      },
    },
    ...bodies.map(({ id, z, depth, label, color }): OverlayItem => ({
      id,
      look: look(color),
      label,
      labelAt: v(x, y - depth - 0.3, z),
      geometry: [rod(v(x, y - depth, z), v(x, y, z), id === 'pit' ? 0.7 : 0.3)],
    })),
    {
      id: 'guide',
      dimension: {
        from: v(x, y, W + 1.5),
        to: v(x, y - deep, W + 1.5),
        text: `1,5 × ширина = ${formatNumber(deep, 1)} м`,
      },
    },
  ]
}

/** Bars of the penetration test on a depth scale. */
function blowChart(
  base: number,
  total: number,
  tests: readonly { depth: number; blows: number | null }[],
  named = false,
): OverlayItem[] {
  const k = 7.6 / total
  const at = (depth: number) => base + (total - depth) * k
  const [x0, z0, z1] = [5, 1.6, 2.4]
  const unit = 8 / 60
  const colorOf = (n: number | null) =>
    n === null ? '#1f2933' : n > REFUSAL.blows ? '#4d7c0f' : n < LOOSE ? '#c0262d' : '#e0a100'
  return [
    ...tests.map(({ depth, blows: n }, i): OverlayItem => {
      // A refused test has no number for 0.3 m, so it gets a stop mark instead of a bar.
      const end = x0 + (n === null ? 0.36 : n * unit)
      const text =
        n === null
          ? `Стоп: ${REFUSAL.blows} ударов, вошла на ${formatNumber(REFUSAL.reached * 100, 1)} см`
          : String(n)
      return {
        id: `test-${i}`,
        look: look(colorOf(n)),
        label: named ? `${formatNumber(depth, 1)} м: ${text}` : text,
        labelAt: v(end + 0.6, at(depth), z0),
        geometry: [box(x0, at(depth) - 0.18, z0, end, at(depth) + 0.18, z1)],
      }
    }),
    { id: 'axis', look: INK, geometry: [box(x0 - 0.06, base, z0 - 0.02, x0, base + total * k, z1)] },
    {
      id: 'loose',
      look: look('#c0262d', 0.5),
      label: `Левее ${LOOSE} ударов: проверить`,
      labelAt: v(x0 + LOOSE * unit, base + total * k + 0.7, z0),
      geometry: [
        box(x0 + LOOSE * unit - 0.03, base, z0 - 0.04, x0 + LOOSE * unit + 0.03, base + total * k + 0.4, z0),
      ],
    },
  ]
}

/** Column of the current profile and the penetration test beside it, on one depth scale. */
export function blows(context: SceneContext): OverlayItem[] {
  const profile = depthsOf(context.environment.soil)
  const total = profile.at(-1)!.to
  const base = groundOf(context)(3) + 0.4
  const at = (depth: number) => base + ((total - depth) * 7.6) / total
  const tests = Array.from({ length: Math.floor((total - 0.85) / 1.5) + 1 }, (_, i) => {
    const depth = 0.75 + i * 1.5
    return { depth, blows: blowsOf(profile.find((layer) => depth < layer.to)!) }
  })
  return [
    ...profile.map((layer, i): OverlayItem => ({
      id: `column-${i}`,
      look: soilLook(layer.soil, layer.color),
      ...(layer.thickness > 0.6
        ? { label: layer.name.ru, labelAt: v(1.6, at((layer.from + layer.to) / 2), 1.6) }
        : {}),
      geometry: [box(2.6, at(layer.to), 1.6, 4.4, at(layer.from), 2.4)],
    })),
    ...blowChart(base, total, tests),
  ]
}

/** The invented log of the task, whatever ground is chosen. */
export const weakLog = (context: SceneContext): OverlayItem[] =>
  blowChart(groundOf(context)(3) + 0.4, 6.5, WEAK_LOG, true)

/** Three tables: compression, swelling and the rolled thread. */
export function lab(context: SceneContext): OverlayItem[] {
  const ground = groundOf(context)
  const base = ground(3) + 0.9
  const z = 2
  const [press, swell, thread] = [1.2, 7, 12.6]
  const steel = look('#7c868e')
  const clay = look('#a5694a')
  const disc = (x: number, y0: number, y1: number, r: number) =>
    rod(v(x, base + y0, z), v(x, base + y1, z), r)
  const table = (x: number): Primitive => box(x - 2.1, base - 0.3, z - 1.4, x + 2.1, base, z + 1.4)
  return [
    { id: 'tables', look: CONCRETE, geometry: [press, swell, thread].map(table) },
    {
      id: 'ring',
      look: steel,
      geometry: [disc(press, 0, 0.15, 1.3), disc(press, 0.75, 0.95, 1), disc(press, 0.95, 1.6, 0.18)],
    },
    { id: 'pressed', look: clay, geometry: [disc(press, 0.15, 0.75, 1)] },
    {
      id: 'load',
      look: LOAD,
      label: '1. Сжатие: насколько и как долго',
      labelAt: v(press, base + 4.1, z),
      arrow: { from: v(press, base + 3.4, z), to: v(press, base + 1.7, z), width: 0.18 },
    },
    { id: 'drain', label: 'Вода выходит, образец ниже', labelAt: v(press, base - 0.7, z - 1.4) },
    { id: 'bath', look: look('#2f7fb8', 0.35), geometry: [disc(swell, 0, 0.9, 1.7)] },
    { id: 'swollen', look: look('#7d5f86'), geometry: [disc(swell, 0.05, 1.5, 1)] },
    {
      id: 'lift',
      look: look('#7e22ce'),
      label: '2. Набухание: насколько поднимет',
      labelAt: v(swell, base + 5, z),
      arrow: { from: v(swell, base + 1.6, z), to: v(swell, base + 3.2, z), width: 0.18, flow: true },
    },
    { id: 'wet', label: 'Глину залили водой', labelAt: v(swell, base - 1.4, z - 1.4) },
    {
      id: 'thread',
      look: clay,
      label: '3. Жгут: при какой влажности крошится',
      labelAt: v(thread - 0.3, base + 2.2, z),
      geometry: [
        rod(v(thread - 1.7, base + 0.15, z - 0.6), v(thread + 1.7, base + 0.15, z - 0.6), 0.14),
        ...[-1.5, -0.8, -0.15, 0.6, 1.3].map((dx, i) =>
          rod(
            v(thread + dx, base + 0.15, z + 0.5 + (i % 2) * 0.12),
            v(thread + dx + 0.5, base + 0.15, z + 0.55 - (i % 2) * 0.1),
            0.14,
          ),
        ),
      ],
    },
    {
      id: 'plastic',
      label: 'Целый — ещё влажный, крошки — подсох',
      labelAt: v(thread - 0.5, base - 0.7, z - 1.4),
    },
  ]
}

/** Water leaves the clay of the time picture upwards only: the longest way, m. */
const CLAY_PATH = 3
const YEARS = [1, 3, 10, 30]

/** The same block on sand and on clay, year after year. */
export function time(context: SceneContext): OverlayItem[] {
  const ground = groundOf(context)
  const [z0, z1] = [1, 3]
  const base = ground(z1) + 0.4
  const [width, height, full] = [3, 2.2, 1.3]
  const row = (
    id: string,
    name: string,
    y: number,
    look: MaterialLook,
    share: (years: number) => number,
  ): OverlayItem[] =>
    YEARS.flatMap((years, i): OverlayItem[] => {
      const x = i * 4
      const middle = x + width / 2
      const top = y + height
      const sunk = top - full * share(years)
      const [b0, b1] = [middle - 0.75, middle + 0.75]
      return [
        {
          id: `${id}-soil-${i}`,
          look,
          geometry: [
            box(x, y, z0, b0, top, z1),
            box(b1, y, z0, x + width, top, z1),
            box(b0, y, z0, b1, sunk, z1),
          ],
        },
        {
          id: `${id}-block-${i}`,
          look: CONCRETE,
          label: `${i === 0 ? `${name}: ` : ''}${Math.round(share(years) * 100)} %`,
          labelAt: v(middle, sunk + 1.5, z0),
          geometry: [box(b0, sunk, z0 - 0.02, b1, sunk + 1.3, z1)],
        },
      ]
    })
  const upper = base + 4.6
  return [
    ...row('sand', 'Песок', upper, soilLook('sand', '#dcc38a'), () => 1),
    ...row('clay', 'Глина', base, soilLook('clay', '#a5694a'), (years) => settledShare(years, CLAY_PATH)),
    ...YEARS.map((years, i): OverlayItem => ({
      id: `year-${i}`,
      label: years === 1 ? 'Через 1 год' : years === 3 ? '3 года' : `${years} лет`,
      labelAt: v(i * 4 + width / 2, upper + height + 1.5, z0),
    })),
  ]
}
