import { BLOCK_FORMATS, getMaterial } from '@/catalog'
import type { DemoPart, OverlayItem, StageOverlays } from '@/domain/education'
import type { MaterialLook } from '@/domain/catalog'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { samples } from './samples'

const p = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
/** Box by two opposite corners. */
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Primitive => ({
  type: 'box',
  center: { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2 },
  size: { x: x1 - x0, y: y1 - y0, z: z1 - z0 },
})
const line = (radius: number, ...points: Vec3[]): Primitive => ({ type: 'tube', radius, points })
const note = (id: string, label: string, labelAt: Vec3): OverlayItem => ({ id, label, labelAt })
const arrow = (
  id: string,
  from: Vec3,
  to: Vec3,
  look: MaterialLook,
  label?: string,
  width = 0.06,
  flow = true,
): OverlayItem => ({
  id,
  arrow: { from, to, width, flow },
  look,
  ...(label ? { label, labelAt: from } : {}),
})

const WATER: MaterialLook = { color: '#2f7fb8', pattern: 'plain' }
const HEAT: MaterialLook = { color: '#d97706', pattern: 'plain' }
const LOAD: MaterialLook = { color: '#c2410c', pattern: 'plain' }
const AIR: MaterialLook = { color: '#0f766e', pattern: 'plain' }
const FAULT: MaterialLook = { color: '#b91c1c', pattern: 'plain' }
const CONCRETE: MaterialLook = { color: '#a5abb0', pattern: 'concrete' }
const CLAY: MaterialLook = { color: '#c0673f', pattern: 'plain' }
const FUTURE: MaterialLook = { color: '#c0673f', pattern: 'plain', opacity: 0.3 }
/** Cut through a solid part of the south wall, m. */
const CUT_X = 9.3
const BASE = -0.5

/** A block four times larger than life; holes are given in fractions of its plan size. */
function sample(
  x: number,
  z: number,
  size: [number, number, number],
  holes: [number, number, number, number][],
): Primitive {
  const [w, h, d] = size.map((value) => value * 4) as [number, number, number]
  const ring = (a: number, b: number, c: number, e: number) => [
    { x: x + a * w, z: z + b * d },
    { x: x + c * w, z: z + b * d },
    { x: x + c * w, z: z + e * d },
    { x: x + a * w, z: z + e * d },
  ]
  return {
    type: 'prism',
    polygon: ring(0, 0, 1, 1),
    holes: holes.map((hole) => ring(...hole)),
    y0: BASE,
    y1: BASE + h,
  }
}

const grid = (nx: number, nz: number, wall: number): [number, number, number, number][] => {
  const w = (1 - wall * (nx + 1)) / nx
  const d = (1 - wall * (nz + 1)) / nz
  return Array.from({ length: nx * nz }, (_, i) => {
    const a = wall + (i % nx) * (w + wall)
    const b = wall + Math.floor(i / nx) * (d + wall)
    return [a, b, a + w, b + d] as [number, number, number, number]
  })
}

/** Wall panel of separate blocks with visible joints. */
function panel(x0: number, z: number, shifted: boolean): Primitive[] {
  const [w, h, joint, rows, width] = [0.6, 0.38, 0.035, 5, 3]
  return Array.from({ length: rows }, (_, row) => {
    const start = shifted && row % 2 ? -w / 2 : 0
    const parts: Primitive[] = []
    for (let x = start; x < width - 0.01; x += w) {
      const a = Math.max(0, x)
      const b = Math.min(width, x + w)
      parts.push(box(x0 + a, BASE + row * h, z, x0 + b - joint, BASE + (row + 1) * h - joint, z + 0.35))
    }
    return parts
  }).flat()
}

export const overlays: StageOverlays = ({ model, environment }) => {
  const { length, width } = model.params
  const top = model.params.storeyHeight
  const card = (id: 'hollow-clay-block' | 'aac-block' | 'concrete-block', name: string) => {
    const material = getMaterial(id)
    const mass = Math.round(((material?.density?.numeric ?? 0) * BLOCK_FORMATS[id].thickness) / 10) * 10
    return `${name}: около ${mass} кг/м² стены, λ ≈ ${String(material?.thermalConductivity?.numeric ?? '').replace('.', ',')}`
  }
  const size = (id: 'hollow-clay-block' | 'aac-block' | 'concrete-block'): [number, number, number] => {
    const f = BLOCK_FORMATS[id]
    return [f.length, f.height, f.thickness]
  }
  const room = (id: string) => model.rooms.find((item) => item.id === id)!
  const axes = [0, 1, 2, 3].map((i) => 0.15 + (i * (length - 0.3)) / 3)

  /** One bay of the frame next to the house. `wall` = height of the masonry. */
  const bay = (id: string, x: number, wall: number, infill: DemoPart): OverlayItem[] => [
    {
      id: `${id}-frame`,
      geometry: [
        box(x, BASE, -5, x + 0.35, 2.6, -4.65),
        box(x + 3.65, BASE, -5, x + 4, 2.6, -4.65),
        box(x, 2.6, -5, x + 4, 3.05, -4.65),
      ],
      look: CONCRETE,
      part: samples.frame,
    },
    {
      id: `${id}-wall`,
      part: infill,
      geometry: [box(x + 0.37, BASE, -4.95, x + 3.63, BASE + wall, -4.7)],
      look: CLAY,
    },
    arrow(`${id}-push`, p(x - 1.3, 2.82, -4.85), p(x - 0.05, 2.82, -4.85), LOAD, undefined, 0.12),
  ]
  const partitionZone = (
    id: string,
    a: string,
    b: string,
    label: string,
    look: MaterialLook,
  ): OverlayItem => {
    const [left, right] = [room(a), room(b)]
    const z0 = Math.max(left.z0, right.z0)
    const z1 = Math.min(left.z1, right.z1)
    return {
      id,
      label,
      labelAt: p((left.x1 + right.x0) / 2, 1.6, (z0 + z1) / 2),
      geometry: [box(left.x1 - 0.03, 0.02, z0, right.x0 + 0.03, 1.52, z1)],
      look,
    }
  }

  return [
    {
      id: 'samples',
      title: 'Три блока, увеличены в 4 раза',
      items: [
        {
          id: 'clay',
          part: samples.clay,
          label: card('hollow-clay-block', 'Керамика'),
          labelAt: p(3.1, 0.6, -4.5),
          geometry: [sample(2.5, -5, size('hollow-clay-block'), grid(5, 4, 0.06))],
          look: CLAY,
        },
        {
          id: 'aac',
          part: samples.aac,
          label: card('aac-block', 'Газобетон'),
          labelAt: p(6, 0.8, -4.5),
          geometry: [sample(4.8, -5, size('aac-block'), [])],
          look: { color: '#dfe3e2', pattern: 'concrete' },
        },
        {
          id: 'concrete',
          part: samples.concrete,
          label: card('concrete-block', 'Бетонный блок'),
          labelAt: p(9.1, 0.6, -4.5),
          geometry: [sample(8.3, -5, size('concrete-block'), grid(2, 1, 0.14))],
          look: { color: '#8f959a', pattern: 'concrete' },
        },
      ],
    },
    {
      id: 'wall-jobs',
      title: 'От чего защищает стена',
      items: [
        arrow('rain', p(CUT_X, 2.5, -1.9), p(CUT_X, 2.1, -0.05), WATER, 'Дождь с ветром'),
        arrow(
          'sun',
          p(CUT_X, 1.75, -1.9),
          p(CUT_X, 1.5, -0.05),
          HEAT,
          `Жара до ${Math.round(environment.climate.maxTemperature)} °C`,
        ),
        arrow('noise', p(CUT_X, 0.95, -1.9), p(CUT_X, 0.95, -0.05), AIR, 'Шум улицы'),
        arrow('splash', p(CUT_X, -0.1, -1.5), p(CUT_X, 0.25, -0.05), WATER, 'Брызги от земли'),
        arrow('warm', p(CUT_X, 1.9, 2), p(CUT_X, 1.9, 0.3), HEAT, 'Зимой тепло уходит наружу'),
        arrow('vapour', p(CUT_X, 0.9, 2), p(CUT_X, 0.9, 0.3), AIR, 'Влажный воздух комнат'),
      ],
    },
    {
      id: 'dpc',
      title: 'Влага останавливается у полосы',
      items: [
        ...[0.06, 0.13, 0.2].map((z, i) =>
          arrow(
            `up-${i}`,
            p(CUT_X + 0.02, -0.42, z),
            p(CUT_X + 0.02, -0.01, z),
            WATER,
            i === 0 ? 'Влага поднимается по порам бетона' : undefined,
            0.02,
          ),
        ),
        {
          id: 'strip',
          label: 'Отсечная полоса под первым рядом',
          labelAt: p(CUT_X, 0.02, 0.27),
          geometry: [line(0.007, p(CUT_X + 0.01, 0.003, -0.02), p(CUT_X + 0.01, 0.003, 0.27))],
          look: { color: '#111827', pattern: 'plain' },
        },
        note('dry', 'Кладка остаётся сухой', p(CUT_X, 0.17, 0.12)),
        {
          id: 'next',
          geometry: [box(CUT_X - 0.5, 0.22, 0.001, CUT_X, 0.62, 0.249)],
          look: FUTURE,
          label: 'Следующие ряды',
          labelAt: p(CUT_X, 0.45, 0.12),
        },
      ],
    },
    {
      id: 'bond',
      title: 'Перевязка рядов',
      items: [
        { id: 'good', part: samples.goodBond, geometry: panel(2, -4.5, true), look: CLAY },
        { id: 'bad', part: samples.badBond, geometry: panel(6.4, -4.5, false), look: CLAY },
        note('good-text', 'Швы смещены: силу делят соседние блоки', p(3.5, 1.5, -4.5)),
        note('bad-text', 'Швы один над другим: готовая линия разрыва', p(7.9, 1.5, -4.5)),
        {
          id: 'crack',
          geometry: [line(0.035, p(8.185, BASE, -4.53), p(8.185, 1.4, -4.53))],
          look: FAULT,
        },
        {
          id: 'path',
          geometry: [
            line(
              0.03,
              p(3.185, 1.4, -4.53),
              p(3.185, 1.02, -4.53),
              p(3.485, 1.02, -4.53),
              p(3.485, 0.64, -4.53),
              p(3.785, 0.64, -4.53),
              p(3.785, 0.26, -4.53),
              p(4.085, 0.26, -4.53),
              p(4.085, -0.12, -4.53),
            ),
          ],
          look: HEAT,
          label: 'Трещине приходится идти ступенями',
          labelAt: p(4.1, 0, -4.53),
        },
      ],
    },
    {
      id: 'scaffold-parts',
      title: 'Рабочее место на высоте',
      items: [
        note('deck', 'Настил на высоте работы', p(-0.8, 1.5, -0.8)),
        note('rail', 'Перила по внешнему краю', p(1.6, 2.45, -1.25)),
        note('edge', 'Ограждение края крыши', p(5.5, model.params.storeyHeight + 1.5, -1.25)),
        note('base', 'Стойки на ровном основании', p(3.5, BASE + 0.05, -1.25)),
      ],
    },
    {
      id: 'load-path',
      title: 'Крышу держит каркас',
      items: [
        ...axes.map((x, i) =>
          arrow(
            `column-${i}`,
            p(x, top + 1.5, -0.02),
            p(x, 0.1, -0.02),
            LOAD,
            i === 1 ? 'Вес крыши идёт по колоннам' : undefined,
            0.12,
          ),
        ),
        ...[1, 2].map((i) =>
          arrow(
            `own-${i}`,
            p((axes[i - 1]! + axes[i]!) / 2 + (i === 1 ? 2 : 2.05), 2.2, -0.03),
            p((axes[i - 1]! + axes[i]!) / 2 + (i === 1 ? 2 : 2.05), 0.9, -0.03),
            AIR,
            i === 2 ? 'Кладка несёт только себя' : undefined,
            0.05,
          ),
        ),
      ],
    },
    {
      id: 'quake',
      title: 'Каркас с заполнением при толчке',
      items: [
        ...bay('full', 2, 3.08, samples.fullWall),
        ...bay('short', 8.2, 1.5, samples.shortWall),
        { id: 'strut', geometry: [line(0.07, p(2.45, 2.5, -5.05), p(5.55, -0.4, -5.05))], look: LOAD },
        note('strut-text', 'Стена упирается, как раскос', p(4, 1.2, -5.05)),
        {
          id: 'x-crack',
          geometry: [
            line(0.03, p(8.2, 2.4, -5.05), p(8.55, 1.2, -5.05)),
            line(0.03, p(8.55, 2.4, -5.05), p(8.2, 1.2, -5.05)),
            line(0.03, p(11.85, 2.4, -5.05), p(12.2, 1.2, -5.05)),
            line(0.03, p(12.2, 2.4, -5.05), p(11.85, 1.2, -5.05)),
          ],
          look: FAULT,
        },
        note('short-text', 'Короткая колонна берёт на себя удар', p(12.1, 1.8, -5.05)),
        note('push-text', 'Толчок', p(0.9, 2.9, -4.85)),
        note('low-text', 'Стена до середины', p(10.2, 0.4, -5)),
      ],
    },
    {
      id: 'partition-map',
      title: 'Разные задачи перегородок',
      items: [
        partitionZone('quiet', 'living', 'bedroom-1', 'Тишина: гостиная и спальня', {
          color: '#7c3aed',
          pattern: 'plain',
          opacity: 0.75,
        }),
        partitionZone('wet', 'bathroom-2', 'bathroom-1', 'Влага и трубы', {
          color: '#2f7fb8',
          pattern: 'plain',
          opacity: 0.75,
        }),
        partitionZone('both', 'bathroom-1', 'bedroom-3', 'Влага и шум', {
          color: '#0f766e',
          pattern: 'plain',
          opacity: 0.75,
        }),
        note('free', 'Перегородка не держит крышу', p(length * 0.79, 1.55, width * 0.75)),
      ],
    },
  ]
}
