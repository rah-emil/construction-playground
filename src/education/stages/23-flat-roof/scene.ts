import { annualPrecipitation } from '@/environment'
import type { DemoPart, Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import type { MaterialLook } from '@/domain/catalog'
import type { BuildingModel } from '@/domain/building'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { details } from './details'
import { samples } from './samples'

const p = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
/** Box by two opposite corners. */
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Primitive => ({
  type: 'box',
  center: { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2 },
  size: { x: x1 - x0, y: y1 - y0, z: z1 - z0 },
})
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
/** Outer box of an element of the house: overlays follow the real geometry. */
function boundsOf(model: BuildingModel, id: string) {
  const boxes = (model.elements.find((element) => element.id === id)?.geometry ?? []).flatMap((g) =>
    g.type === 'box' ? [g] : [],
  )
  const range = (axis: 'x' | 'y' | 'z'): [number, number] =>
    boxes.length === 0
      ? [0, 1]
      : [
          Math.min(...boxes.map((b) => b.center[axis] - b.size[axis] / 2)),
          Math.max(...boxes.map((b) => b.center[axis] + b.size[axis] / 2)),
        ]
  return { x: range('x'), y: range('y'), z: range('z') }
}

const WATER: MaterialLook = { color: '#2f7fb8', pattern: 'plain' }
const HEAT: MaterialLook = { color: '#d97706', pattern: 'plain' }
const WIND: MaterialLook = { color: '#0f766e', pattern: 'plain' }
const FAULT: MaterialLook = { color: '#b91c1c', pattern: 'plain' }
const CONCRETE: MaterialLook = { color: '#a5abb0', pattern: 'concrete' }
const WALL: MaterialLook = { color: '#e6ded0', pattern: 'plain' }
const TILE: MaterialLook = { color: '#b4532f', pattern: 'tile' }
const FOAM: MaterialLook = { color: '#f0c95a', pattern: 'insulation' }
const SEAL: MaterialLook = { color: '#1f2937', pattern: 'plain' }
const VAPOUR: MaterialLook = { color: '#2563eb', pattern: 'plain' }
const STONES: MaterialLook = { color: '#9ca3af', pattern: 'gravel' }
/** Cut of the detail views, m. */
const CUT_X = 9.3
const BASE = -0.5

type Layer = [name: string, thickness: number, look: MaterialLook, part: DemoPart]

/** Layers of a roof as steps: every upper layer is shorter, so all of them are visible. */
function stack(id: string, x: number, title: string, layers: Layer[]): OverlayItem[] {
  let y = BASE + 0.4
  const items = layers.map(([label, thickness, look, part], i): OverlayItem => {
    const x1 = x + 3.3 - i * 0.42
    const item = {
      id: `${id}-${i}`,
      label,
      labelAt: p(x1 - 0.2, y + thickness, -5.9),
      geometry: [box(x, y, -6, x1, y + thickness, -4.4)],
      look,
      part,
    }
    y += thickness + 0.02
    return item
  })
  return [...items, note(`${id}-title`, title, p(x + 0.7, y + 0.75, -5.2))]
}

/** Heights of the yard samples of the screed are enlarged, otherwise 1.5 % cannot be seen. */
const ENLARGED = 5
/** The screed of the house: thickness at a drain, m, and the fall. */
const AT_DRAIN = 0.03
const FALL = 0.015
const SCREED: MaterialLook = { color: '#c4c0b6', pattern: 'concrete' }

/** A strip with a sloping top between two x, from one thickness to another. */
const wedge = (
  [x0, x1]: [number, number],
  [z0, z1]: [number, number],
  bottom: number,
  top: number[],
): Primitive => ({
  type: 'gridSolid',
  x0,
  z0,
  x1,
  z1,
  nx: top.length - 1,
  nz: 1,
  top: [...top, ...top],
  bottom: Array.from({ length: top.length * 2 }, () => bottom),
})

/** Eight metres of the roof: guides rise from the drain, the rule rides on them. Plan to scale, height enlarged. */
function fallsGuides(): Overlay {
  const [x0, reach, slab] = [2.6, 8, BASE + 0.5]
  const [front, back] = [-6.4, -4.2]
  const thickness = (way: number) => AT_DRAIN + FALL * way
  const top = (way: number) => slab + thickness(way) * ENLARGED
  const done = 4.6
  const beam = top(reach) + 0.75
  const marks = [0, 2, 4, 6, 8]
  return {
    id: 'falls-guides',
    title: 'Уклон по маякам',
    items: [
      {
        id: 'slab',
        part: samples.levelSlab,
        label: 'Ровная плита',
        labelAt: p(x0 + reach + 0.3, slab - 0.15, front),
        geometry: [box(x0 - 0.5, BASE + 0.2, front - 0.3, x0 + reach + 0.5, slab, back + 0.3)],
        look: CONCRETE,
      },
      {
        id: 'guides',
        part: samples.guides,
        label: 'Маяк',
        labelAt: p(x0 + 7.2, top(7.2), back),
        geometry: [front, back].map((z) =>
          wedge([x0, x0 + reach], [z - 0.06, z + 0.06], slab, [top(0), top(reach)]),
        ),
        look: { color: '#b45309', pattern: 'plain' },
      },
      {
        id: 'screed',
        part: samples.freshScreed,
        label: 'Раствор между маяками',
        labelAt: p(x0 + 2.8, top(2.8), -5.1),
        geometry: [wedge([x0, x0 + done], [front + 0.06, back - 0.06], slab, [top(0), top(done)])],
        look: SCREED,
      },
      {
        id: 'rule',
        part: samples.rule,
        label: 'Правило едет по маякам',
        labelAt: p(x0 + done + 0.05, top(done) + 0.16, back + 0.1),
        geometry: [
          box(x0 + done, top(done + 0.1), front - 0.25, x0 + done + 0.1, top(done) + 0.16, back + 0.25),
        ],
        look: { color: '#64748b', pattern: 'plain' },
      },
      {
        id: 'laser',
        label: 'Лазер: ровная горизонталь',
        labelAt: p(x0 + 1, beam, front),
        geometry: [box(x0 - 0.3, beam - 0.012, front - 0.012, x0 + reach + 0.3, beam + 0.012, front + 0.012)],
        look: FAULT,
      },
      ...marks.map((way) => ({
        id: `mark-${way}`,
        dimension: {
          from: p(x0 + way, slab, front - 0.3),
          to: p(x0 + way, top(way), front - 0.3),
          text: `${Math.round(thickness(way) * 100)} см`,
        },
      })),
      ...[
        { id: 'down-near', way: 1.4, text: 'от луча больше' },
        { id: 'down-far', way: 7.4, text: 'от луча меньше' },
      ].map(({ id, way, text }) => ({
        id,
        dimension: { from: p(x0 + way, top(way), front), to: p(x0 + way, beam, front), text },
      })),
      note('drain', 'Здесь воронка', p(x0 - 0.3, slab, front - 0.3)),
    ],
  }
}

/** Section along the house through both drains: length from the model, height of the screed enlarged. */
function fallsLoad(model: BuildingModel, screed: (x: number) => number): Overlay {
  const { length, storeyHeight } = model.params
  const [front, back] = [-5.9, -4.9]
  const slab: [number, number] = [0.9, 1.15]
  const thickness = (x: number) => screed(x) - storeyHeight
  const top = (x: number) => slab[1] + thickness(x) * ENLARGED
  const [from, to] = [0.55, length - 0.55]
  const steps = 20
  const line = Array.from({ length: steps + 1 }, (_, i) => top(from + ((to - from) * i) / steps))
  /** Cement screed, kg per cubic metre: catalogue value. */
  const load = (depth: number) => Math.round((depth * 2000) / 10) * 10
  const middle = length / 2
  const beams = ['A', 'B', 'C', 'D'].map((letter) => boundsOf(model, `beam.${letter}`).x)
  const places = Array.from({ length: 9 }, (_, i) => from + 0.15 + ((to - from - 0.3) * i) / 8)
  return {
    id: 'falls-load',
    title: 'Вес уклонной стяжки',
    items: [
      {
        id: 'frame',
        part: samples.houseFrame,
        geometry: beams.flatMap(([a, b]) => [
          box(a, slab[0] - 0.35, front, b, slab[0], back),
          box(a, BASE, front + 0.35, b, slab[0] - 0.35, back - 0.35),
        ]),
        look: CONCRETE,
      },
      {
        id: 'slab',
        part: samples.houseSlab,
        label: 'Плита ровная',
        labelAt: p(length - 2, slab[0] + 0.12, front),
        geometry: [box(0, slab[0], front, length, slab[1], back)],
        look: { color: '#8b9299', pattern: 'concrete' },
      },
      {
        id: 'screed',
        part: samples.houseScreed,
        geometry: [wedge([from, to], [front, back], slab[1], line)],
        look: SCREED,
      },
      ...places.map((x, i) =>
        arrow(
          `weight-${i}`,
          p(x, top(x) + 0.1 + thickness(x) * 9, -5.4),
          p(x, top(x) + 0.05, -5.4),
          WIND,
          undefined,
          0.05,
        ),
      ),
      note('thin', `У воронки ${load(AT_DRAIN)} кг/м²`, p(from, top(from) + 1.1, front)),
      note('thick', `В середине ${load(thickness(middle))} кг/м²`, p(middle, top(middle) + 1.4, front)),
      ...beams.map(([a, b], i) =>
        arrow(
          `column-${i}`,
          p((a + b) / 2, slab[0] - 0.45, front + 0.25),
          p((a + b) / 2, BASE + 0.1, front + 0.25),
          WIND,
          i === 1 ? 'Балки передают вес колоннам' : undefined,
          0.07,
        ),
      ),
    ],
  }
}

export const overlays: StageOverlays = ({ model, environment }) => {
  const { length, width, storeyHeight } = model.params
  const middle = width / 2
  /** Height of the top of a roof layer at a point, from the real geometry. */
  const surface = (id: string, x: number, z: number): number => {
    const grid = model.elements
      .find((element) => element.id === id)
      ?.geometry.find((g) => g.type === 'gridSolid')
    if (grid?.type !== 'gridSolid') return storeyHeight + 0.1
    const ix = Math.round(((x - grid.x0) / (grid.x1 - grid.x0)) * grid.nx)
    const iz = Math.round(((z - grid.z0) / (grid.z1 - grid.z0)) * grid.nz)
    return grid.top[iz * (grid.nx + 1) + ix] ?? storeyHeight
  }
  const drains = [0.55, length - 0.55]
  const screed = (x: number, z: number) => surface('roof.falls', x, z)
  const cover = (x: number, z: number) => surface('roof.membrane', x, z)
  const high = screed(length / 2, 0.3)
  const low = screed(drains[0]!, middle)
  const starts: [number, number, number][] = [
    [length / 2 - 0.5, 0.6, 0],
    [length / 2 - 0.5, width - 0.6, 0],
    [length / 2 - 0.5, middle, 0],
    [2.6, 0.6, 0],
    [2.6, width - 0.6, 0],
    [length / 2 + 0.5, 0.6, 1],
    [length / 2 + 0.5, width - 0.6, 1],
    [length / 2 + 0.5, middle, 1],
    [length - 2.6, 0.6, 1],
    [length - 2.6, width - 0.6, 1],
  ]
  const house = (x: number): Primitive => box(x, BASE, -6.5, x + 3.2, 1.2, -4)
  const roof = (x: number, nx: number, top: number[]): Primitive => ({
    type: 'gridSolid',
    x0: x - 0.2,
    z0: -6.7,
    x1: x + 3.4,
    z1: -3.8,
    nx,
    nz: 1,
    top: [...top, ...top],
    bottom: Array.from({ length: (nx + 1) * 2 }, () => 1.2),
  })
  const rain = Math.round(annualPrecipitation(environment.climate))
  const edge = p(CUT_X, cover(CUT_X, 0.3), 0.25)
  const wind = (id: string, x: number, z: number, size: number, label?: string): OverlayItem => ({
    ...arrow(
      id,
      p(x, cover(x, z) + 0.05, z),
      p(x, cover(x, z) + 0.05 + size, z),
      WIND,
      undefined,
      0.04 + size * 0.06,
    ),
    ...(label ? { label, labelAt: p(x, cover(x, z) + size + 0.15, z) } : {}),
  })
  const detail = 2.2
  const vapourY = surface('roof.vapour', CUT_X, detail)

  return [
    {
      id: 'roof-types',
      title: 'Три формы крыши',
      items: [
        { id: 'walls', part: samples.walls, geometry: [house(1.3), house(5.9), house(10.5)], look: WALL },
        {
          id: 'flat',
          part: samples.flat,
          label: 'Плоская: уклон не виден',
          labelAt: p(2.9, 1.6, -5.2),
          geometry: [roof(1.3, 2, [1.42, 1.36, 1.42])],
          look: { color: '#64748b', pattern: 'plain' },
        },
        {
          id: 'mono',
          part: samples.mono,
          label: 'Односкатная',
          labelAt: p(7.5, 2.2, -5.2),
          geometry: [roof(5.9, 1, [2.5, 1.35])],
          look: TILE,
        },
        {
          id: 'gable',
          part: samples.gable,
          label: 'Двускатная: вода уходит быстро',
          labelAt: p(12.1, 2.9, -5.2),
          geometry: [roof(10.5, 2, [1.3, 2.7, 1.3])],
          look: TILE,
        },
        arrow('w1', p(6.4, 2.65, -6.75), p(8.9, 1.62, -6.75), WATER, undefined, 0.07),
        arrow('w2', p(12.2, 2.85, -6.75), p(13.7, 1.65, -6.75), WATER, undefined, 0.07),
        arrow('w3', p(12, 2.85, -6.75), p(10.5, 1.65, -6.75), WATER, undefined, 0.07),
        arrow('w4', p(1.3, 1.58, -6.75), p(2.7, 1.5, -6.75), WATER, undefined, 0.05),
        arrow('w5', p(4.5, 1.58, -6.75), p(3.1, 1.5, -6.75), WATER, undefined, 0.05),
      ],
    },
    {
      id: 'build-ups',
      title: 'Порядок слоёв',
      items: [
        ...stack('warm', 1.1, 'Тёплая: ковёр сверху', [
          ['Плита', 0.4, CONCRETE, samples.slab],
          ['Пароизоляция', 0.05, VAPOUR, samples.vapour],
          ['Утеплитель', 0.45, FOAM, samples.warmFoam],
          ['Гидроизоляция', 0.06, SEAL, samples.warmSeal],
          ['Гравий', 0.14, STONES, samples.warmGravel],
        ]),
        ...stack('inverted', 5.6, 'Инверсионная: ковёр под утеплителем', [
          ['Плита', 0.4, CONCRETE, samples.slab],
          ['Гидроизоляция', 0.06, SEAL, samples.invertedSeal],
          ['Влагостойкий утеплитель', 0.45, FOAM, samples.invertedFoam],
          ['Гравий', 0.2, STONES, samples.invertedGravel],
        ]),
        ...stack('bare', 10.1, 'Без утеплителя', [
          ['Плита', 0.4, CONCRETE, samples.slab],
          ['Стяжка', 0.15, { color: '#c4c0b6', pattern: 'concrete' }, samples.screed],
          ['Гидроизоляция', 0.06, SEAL, samples.bareSeal],
        ]),
      ],
    },
    {
      id: 'parapet-edge',
      title: 'Край крыши',
      items: [
        note('parapet', 'Парапет держит край ковра', p(4, storeyHeight + 0.52, 0.1)),
        note('slab', 'Плита ещё горизонтальна', p(5.5, storeyHeight, 4)),
        {
          id: 'height',
          dimension: { from: p(8.5, storeyHeight, 0.24), to: p(8.5, boundsOf(model, 'parapet').y[1], 0.24) },
        },
        note('rail', 'Перила лесов стоят раньше', p(10.5, storeyHeight + 1.4, -1.25)),
      ],
    },
    {
      id: 'water-flow',
      title: 'Путь воды к воронкам',
      items: [
        ...starts.map(([x, z, drain], i) => {
          const end = { x: drains[drain]!, z: middle }
          const t = 0.82
          const [ex, ez] = [x + (end.x - x) * t, z + (end.z - z) * t]
          return arrow(
            `flow-${i}`,
            p(x, screed(x, z) + 0.08, z),
            p(ex, screed(ex, ez) + 0.08, ez),
            WATER,
            undefined,
            0.09,
          )
        }),
        note(
          'high',
          `Высокая точка: +${Math.round((high - storeyHeight - AT_DRAIN) * 1000)} мм к воронке`,
          p(length / 2, high + 0.1, 0.5),
        ),
        note('low', 'Воронка: самое низкое место', p(drains[0]!, low + 0.1, middle)),
        note('second', 'Вторая страхует от засора', p(drains[1]!, low + 0.1, middle)),
        note('rain', `Осадков около ${rain} мм в год`, p(length / 2, high + 0.6, middle)),
      ],
    },
    fallsGuides(),
    fallsLoad(model, (x) => screed(x, middle)),
    {
      id: 'vapour-stop',
      title: 'Влажный воздух и пароизоляция',
      items: [
        ...[1.5, 1.85, 2.2].map((z, i) =>
          arrow(
            `stop-${i}`,
            p(CUT_X, storeyHeight - 0.75, z),
            p(CUT_X, vapourY - 0.01, z),
            VAPOUR,
            i === 1 ? 'Влажный воздух из комнаты' : undefined,
            0.035,
          ),
        ),
        arrow(
          'leak',
          p(CUT_X, storeyHeight - 0.75, 3.1),
          p(CUT_X, cover(CUT_X, 3.1) - 0.02, 3.1),
          FAULT,
          'Разрыв в плёнке',
          0.045,
        ),
        ...[-0.24, -0.12, 0.12, 0.24].map((d, i) =>
          arrow(
            `drop-${i}`,
            p(CUT_X + 0.03, cover(CUT_X, 3.1) - 0.02, 3.1 + d),
            p(CUT_X + 0.03, cover(CUT_X, 3.1) - 0.1, 3.1 + d),
            WATER,
            undefined,
            0.02,
          ),
        ),
        note('drops-text', 'Под холодным ковром выпадает вода', p(CUT_X, cover(CUT_X, 3.1) + 0.05, 3.35)),
        {
          id: 'film',
          // The gap is the tear the leak goes through. Thicker than life to be visible.
          geometry: [
            [0.25, 3.0],
            [3.2, middle],
          ].map(([from, to]): Primitive => ({
            type: 'tube',
            radius: 0.012,
            points: [from!, (from! + to!) / 2, to!].map((z) => p(CUT_X, surface('roof.vapour', CUT_X, z), z)),
          })),
          look: VAPOUR,
          onTop: true,
        },
        note('film-text', 'Пароизоляция на тёплой стороне', p(CUT_X, vapourY, 1.65)),
      ],
    },
    {
      id: 'roof-heat',
      title: 'Крыша на солнце',
      items: [
        ...[2.5, 5.5, 8.5].map((x, i) =>
          arrow(
            `sun-${i}`,
            p(x - 1.6, storeyHeight + 3.6, 1),
            p(x, storeyHeight + 0.35, 3),
            HEAT,
            i === 1 ? `Солнце: ${environment.climate.solarRadiation} кВт·ч/м² в год` : undefined,
            0.14,
          ),
        ),
        ...[2.5, 5.5].map((x, i) =>
          arrow(
            `in-${i}`,
            p(x, storeyHeight, 6.4),
            p(x, storeyHeight - 0.85, 6.4),
            HEAT,
            i === 1 ? 'Внутрь проходит малая часть' : undefined,
            0.045,
          ),
        ),
        note('foam', 'Плиты вплотную, без щелей', p(7.2, surface('roof.insulation', 7.2, 5) + 0.02, 5)),
      ],
    },
    {
      id: 'upstand',
      title: 'Примыкание к парапету',
      items: [
        {
          id: 'rise',
          dimension: {
            from: p(CUT_X + 0.02, cover(CUT_X, 0.3), 0.36),
            to: p(CUT_X + 0.02, cover(CUT_X, 0.3) + 0.3, 0.36),
            text: 'подъём ковра',
          },
        },
        arrow(
          'splash',
          p(CUT_X, edge.y + 0.55, 0.85),
          p(CUT_X, edge.y + 0.12, 0.24),
          WATER,
          'Дождь с ветром бьёт в угол',
          0.03,
        ),
        note('corner', 'Слабое место: угол', p(CUT_X, edge.y, 0.22)),
        note('field', 'Ковёр на поле', p(CUT_X, cover(CUT_X, 1.1), 1.1)),
      ],
    },
    {
      id: 'wind-uplift',
      title: 'Ветер тянет ковёр вверх',
      items: [
        wind('c1', 0.7, 0.7, 1.7, 'Углы: сильнее всего'),
        wind('c2', length - 0.7, 0.7, 1.7),
        wind('c3', 0.7, width - 0.7, 1.7),
        wind('c4', length - 0.7, width - 0.7, 1.7),
        ...[4, 7.5, 11].flatMap((x, i) => [
          wind(`e${i}`, x * (length / 15), 0.7, 1.05, i === 1 ? 'Края: сильно' : undefined),
          wind(`n${i}`, x * (length / 15), width - 0.7, 1.05),
        ]),
        wind('m1', length * 0.37, middle, 0.5),
        wind('m2', length * 0.63, middle, 0.5, 'Середина: слабее'),
      ],
    },
    {
      id: 'protection',
      title: 'Что делает верхний слой',
      items: [
        note('gravel', 'Гравий: тень, пригруз, защита', p(5, surface('roof.gravel', 5, 3), 3)),
        note('coping', 'Крышка с капельником', p(4.5, boundsOf(model, 'parapet').y[1] + 0.05, 0)),
        note(
          'drain',
          'Решётку воронки чистят',
          p(drains[0]!, surface('roof.gravel', drains[0]!, middle) + 0.05, middle),
        ),
        arrow(
          'drip',
          p(6.5, boundsOf(model, 'parapet').y[1], -0.3),
          p(6.5, 1.9, -0.3),
          WATER,
          undefined,
          0.05,
        ),
      ],
    },
    ...details,
  ]
}
