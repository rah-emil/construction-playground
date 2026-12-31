import type { MaterialLook } from '@/domain/catalog'
import type { SoilType } from '@/domain/environment'
import type { OverlayItem, StageOverlays } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { LEVEL_LABELS, SOILS } from '@/environment'

const flat = (color: string, opacity = 1): MaterialLook => ({ color, pattern: 'plain', opacity })
const LOAD = flat('#c2410c')
const REACTION = flat('#4d7c0f')
const FAULT = flat('#b91c1c')
const CONCRETE = flat('#6d7782')
const WATER = flat('#2f7fb8')

const p = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Primitive => ({
  type: 'box',
  center: p((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: p(x1 - x0, y1 - y0, z1 - z0),
})
const pole = (x: number, y0: number, y1: number, z: number, radius: number): Primitive => ({
  type: 'cylinder',
  from: p(x, y0, z),
  to: p(x, y1, z),
  radius,
})
const comma = (value: number, digits = 1) => value.toFixed(digits).replace('.', ',')

/** Lowest point of an element of the current foundation, or the fallback when this concept has none. */
function underside(geometry: Primitive[] | undefined, fallback: number): number {
  const levels = (geometry ?? []).flatMap((g) =>
    g.type === 'box'
      ? [g.center.y - g.size.y / 2]
      : g.type === 'cylinder'
        ? [Math.min(g.from.y, g.to.y)]
        : g.type === 'prism'
          ? [g.y0]
          : [],
  )
  return levels.length ? Math.min(...levels) : fallback
}

/** Depth of the drawn slices of the four soils, m. */
const SLICE_DEPTH = 7.5

export const overlays: StageOverlays = ({ model, environment }) => {
  const { length: L, width: W } = model.params
  const axesX = [0, 1, 2, 3].map((i) => 0.15 + (i * (L - 0.3)) / 3)
  const find = (id: string) => model.elements.find((element) => element.id === id)?.geometry
  const padUnder = underside(find('foundation.pads'), -1.3)
  const beamUnder = underside(find('foundation.beams'), -0.6)
  const pileTip = underside(find('foundation.piles'), -8.65)
  const columnX = axesX[1]!

  const spread: OverlayItem[] = [0, 1, 2, 3].map((step) => {
    const half = 0.75 + step * 0.45
    const top = padUnder - 0.12 - step * 0.62
    return {
      id: `step-${step}`,
      label:
        step === 0 ? 'Под опорой давление больше всего' : step === 3 ? 'Глубже: шире и слабее' : undefined,
      labelAt: p(columnX + half + 0.2, top - 0.25, 0.15),
      geometry: [box(columnX - half, top - 0.5, 0.15 - half, columnX + half, top, 0.15 + half)],
      look: flat('#d9541e', 0.75 - step * 0.18),
    }
  })

  const four: {
    soil: SoilType
    named: 'top' | 'base'
    label: string
    support: (x: number) => Primitive[]
  }[] = [
    {
      soil: 'rock',
      named: 'base',
      label: 'Скала: сравнивают подушки',
      support: (x) => [
        box(x + 0.3, -0.75, -1.15, x + 1.1, -0.4, -0.2),
        box(x + 1.9, -0.75, -1.15, x + 2.7, -0.4, -0.2),
      ],
    },
    {
      soil: 'loam',
      named: 'top',
      label: 'Суглинок: ленты или плита',
      support: (x) => [box(x + 0.1, -0.45, -1.15, x + 2.9, -0.2, 0.9)],
    },
    {
      soil: 'soft-saturated',
      named: 'base',
      label: 'Слабый и мокрый: ищут опору глубже',
      support: (x) => [
        box(x + 0.2, -0.45, -1.15, x + 2.8, -0.1, 0.9),
        ...[0.6, 1.5, 2.4].map((dx) => pole(x + dx, -SLICE_DEPTH + 0.35, -0.45, -1.03, 0.14)),
      ],
    },
    {
      soil: 'expansive-clay',
      named: 'top',
      label: 'Набухающая глина: движется верх',
      support: (x) => [box(x + 0.1, -0.5, -1.15, x + 2.9, -0.15, 0.9)],
    },
  ]
  const soilItems = four.flatMap(({ soil, named: which, label, support }, index): OverlayItem[] => {
    const x = index * 4
    const profile = SOILS.find((s) => s.id === soil)
    /** One layer name for each slice keeps the picture readable. */
    const named = which === 'base' ? (profile?.layers.length ?? 1) - 1 : 1
    let top = 0
    const layers = (profile?.layers ?? []).flatMap((layer, i, all): OverlayItem[] => {
      if (top <= -SLICE_DEPTH) return []
      const bottom = i === all.length - 1 ? -SLICE_DEPTH : Math.max(-SLICE_DEPTH, top - layer.thickness)
      const item: OverlayItem = {
        id: `${soil}-${i}`,
        label: i === named ? layer.name.ru : undefined,
        labelAt: p(x + 1.5, (top + bottom) / 2, -1.1),
        geometry: [box(x, bottom, -1, x + 3, top, 1)],
        look: flat(layer.color),
      }
      top = bottom
      return [item]
    })
    return [
      { id: `${soil}-title`, label, labelAt: p(x + 1.5, 0.9 + (index % 2) * 0.75, -1) },
      ...layers,
      { id: `${soil}-support`, geometry: support(x), look: CONCRETE },
    ]
  })
  soilItems.push(
    ...[0.7, 2.3].map((dx, i): OverlayItem => ({
      id: `heave-${i}`,
      arrow: { from: p(12 + dx, -2, -1.25), to: p(12 + dx, -0.65, -1.25), width: 0.1 },
      look: FAULT,
    })),
  )

  const border = L * 0.45
  const waterLevel = -0.3 - environment.site.groundwaterDepth
  const reactionRow = (xs: number[], z: number, y: number, length = 0.9): OverlayItem[] =>
    xs.map((x, i) => ({
      id: `reaction-${z.toFixed(1)}-${i}`,
      arrow: { from: p(x, y - length, z), to: p(x, y - 0.04, z), width: 0.07 },
      look: REACTION,
    }))
  const columnLoads = (z: number, label: string): OverlayItem[] =>
    axesX.map((x, i) => ({
      id: `load-${i}`,
      label: i === 1 ? label : undefined,
      labelAt: p(x, 2.1, z),
      arrow: { from: p(x, 1.9, z), to: p(x, 0.15, z), flow: true, width: 0.13 },
      look: LOAD,
    }))

  return [
    {
      id: 'pressure-spread',
      title: 'Давление с глубиной',
      items: [
        {
          id: 'load',
          label: 'Вес от колонны',
          labelAt: p(columnX, 2, 0.15),
          arrow: { from: p(columnX, 1.9, 0.15), to: p(columnX, 0.9, 0.15), flow: true, width: 0.16 },
          look: LOAD,
        },
        ...spread,
      ],
    },
    {
      id: 'pad-names',
      title: 'Подушки и связи',
      items: [
        ...columnLoads(0.15, 'Нагрузка приходит точками'),
        { id: 'pad', label: 'Подушка', labelAt: p(axesX[3]!, padUnder + 0.15, -0.6) },
        {
          id: 'tie',
          label: 'Связь держит подушки вместе',
          labelAt: p((axesX[1]! + axesX[2]!) / 2, beamUnder - 0.05, 0),
          arrow: {
            from: p(axesX[1]! + 1, beamUnder + 0.15, -0.25),
            to: p(axesX[2]! - 1, beamUnder + 0.15, -0.25),
            width: 0.08,
          },
          look: WATER,
        },
      ],
    },
    {
      id: 'strip-reaction',
      title: 'Отпор вдоль ленты',
      items: [
        ...columnLoads(0.15, 'Нагрузка от колонн'),
        ...reactionRow(
          Array.from({ length: 12 }, (_, i) => 0.5 + (i * (L - 1)) / 11),
          0,
          beamUnder,
        ),
        { id: 'name', label: 'Лента опирается непрерывно', labelAt: p(L * 0.7, beamUnder - 1, 0) },
      ],
    },
    {
      id: 'raft-reaction',
      title: 'Отпор под плитой',
      items: [
        ...columnLoads(0.15, 'Те же колонны'),
        ...reactionRow(
          Array.from({ length: 15 }, (_, i) => 0.4 + (i * (L - 0.8)) / 14),
          2.4,
          beamUnder - 0.35,
          0.6,
        ),
        { id: 'name', label: 'Давление меньше: площадь больше', labelAt: p(L * 0.35, beamUnder - 1.05, 2.4) },
        { id: 'rib', label: 'Ребро усиливает плиту', labelAt: p(axesX[2]!, beamUnder + 0.1, 2.4) },
      ],
    },
    {
      id: 'pile-forces',
      title: 'Силы на свае',
      items: [
        ...axesX.map((x, i): OverlayItem => ({
          id: `tip-${i}`,
          label: i === 3 ? 'Опора на острие' : undefined,
          labelAt: p(x, pileTip - 0.6, 0),
          arrow: { from: p(x, pileTip - 1.1, 0.3), to: p(x, pileTip - 0.05, 0.3), width: 0.16 },
          look: REACTION,
        })),
        ...axesX.flatMap((x, i) =>
          [0.3, 0.5, 0.7].map((part, k): OverlayItem => ({
            id: `side-${i}-${k}`,
            label: i === 0 && k === 1 ? 'Трение держит по бокам' : undefined,
            labelAt: p(x - 0.5, pileTip * part, 0),
            arrow: {
              from: p(x - 0.42, pileTip * part - 0.45, 0),
              to: p(x - 0.42, pileTip * part + 0.35, 0),
              width: 0.07,
            },
            look: LOAD,
          })),
        ),
        { id: 'cap', label: 'Ростверк связывает сваи', labelAt: p(axesX[1]! + 2.4, beamUnder, 0) },
      ],
    },
    { id: 'four-soils', title: 'Четыре грунта', items: soilItems },
    {
      id: 'two-soils',
      title: 'Два грунта под домом',
      items: [
        {
          id: 'rock',
          label: 'Скала почти не сжимается',
          labelAt: p(border / 2, -2.6, -0.8),
          geometry: [box(-1, -4, -0.8, border, -1, W + 0.8)],
          look: flat('#8d8f94'),
        },
        {
          id: 'clay',
          label: 'Глина сжимается годами',
          labelAt: p(border + (L - border) / 2, -3.3, -0.8),
          geometry: [box(border, -4, -0.8, L + 1, -1, W + 0.8)],
          look: flat('#a5694a'),
        },
        {
          id: 'tilt',
          label: 'Перекос преувеличен',
          labelAt: p(L, -0.35, -1),
          geometry: [
            {
              type: 'tube',
              radius: 0.05,
              points: [p(0, 0.45, -1), p(border, 0.42, -1), p(L, -0.35, -1)],
            },
          ],
          look: FAULT,
        },
        {
          id: 'before',
          geometry: [{ type: 'tube', radius: 0.03, points: [p(0, 0.5, -1), p(L, 0.5, -1)] }],
          label: 'Было ровно',
          labelAt: p(L * 0.8, 0.5, -1),
          look: WATER,
        },
        {
          id: 'crack',
          label: 'Здесь возможна трещина',
          labelAt: p(border, 1.2, -1),
          geometry: [
            {
              type: 'tube',
              radius: 0.045,
              points: [
                p(border, 0.95, -0.4),
                p(border + 0.18, 0.6, -0.4),
                p(border - 0.08, 0.3, -0.4),
                p(border + 0.1, 0.02, -0.4),
              ],
            },
          ],
          look: FAULT,
        },
        ...[0.62, 0.8, 0.96].map((part, i): OverlayItem => ({
          id: `down-${i}`,
          arrow: {
            from: p(L * part, -1.25, -1),
            to: p(L * part, -1.7 - i * 0.35, -1),
            width: 0.1,
          },
          look: flat('#fde68a'),
        })),
      ],
    },
    {
      id: 'decision-inputs',
      title: 'Условия участка',
      items: [
        {
          id: 'soil',
          label: `Грунт: ${environment.soil.name.ru.toLowerCase()}`,
          labelAt: p(5, -2.2, W + 2.6),
        },
        {
          id: 'water',
          label: `Вода: ${comma(environment.site.groundwaterDepth)} м, в дожди выше`,
          labelAt: p(5, Math.max(waterLevel, -5.2), 1.5),
        },
        { id: 'slope', label: `Уклон: ${comma(environment.site.slope)}°`, labelAt: p(5, -0.35, -4) },
        {
          id: 'seismic',
          label: `Сейсмический риск: ${LEVEL_LABELS[environment.site.seismicity]}`,
          labelAt: p(5, 1.9, 0.6),
          arrow: { from: p(5, 1.5, -0.6), to: p(5, 1.5, 1.8), width: 0.1 },
          look: LOAD,
        },
        {
          id: 'load',
          label: 'Нагрузки от каркаса',
          labelAt: p(5, 2, W / 2 + 1.2),
          arrow: { from: p(5, 1.9, W / 2), to: p(5, 0.1, W / 2), flow: true, width: 0.13 },
          look: LOAD,
        },
        {
          id: 'neighbours',
          label: `Близкие соседи: ${LEVEL_LABELS[environment.site.neighbours]} риск`,
          labelAt: p(5, 1.2, W + 3.4),
        },
      ],
    },
    {
      id: 'soft-layer',
      title: 'Слабый слой под домом',
      items: [
        {
          id: 'soft',
          label: 'Слабый водонасыщенный слой',
          labelAt: p(L * 0.5, -4.2, -1),
          geometry: [box(-1, -7, -1, L + 1, -0.45, W + 1)],
          look: flat('#5f7f8a', 0.35),
        },
        {
          id: 'firm',
          label: 'Прочный слой',
          labelAt: p(L * 0.5, -8.4, -1),
          geometry: [box(-1, -9.6, -1, L + 1, -7, W + 1)],
          look: flat('#a89a80', 0.55),
        },
      ],
    },
  ]
}
