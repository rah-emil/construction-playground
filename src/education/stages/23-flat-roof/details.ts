import type { MaterialLook } from '@/domain/catalog'
import type { DemoPart, Overlay, OverlayItem } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { samples } from './samples'

/** Stand-alone sections on the empty plot. They are enlarged and not to scale unless a size is written. */
const p = (x: number, y: number, z = 0): Vec3 => ({ x, y, z })
const box = (x0: number, y0: number, x1: number, y1: number, z0 = 0, z1 = 2): Primitive => ({
  type: 'box',
  center: p((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: p(x1 - x0, y1 - y0, z1 - z0),
})
const plain = (color: string, opacity?: number): MaterialLook => ({ color, pattern: 'plain', opacity })
const CONCRETE: MaterialLook = { color: '#a5abb0', pattern: 'concrete' }
const FOAM: MaterialLook = { color: '#f0c95a', pattern: 'insulation' }
const SEAL = plain('#1f2937')
const WATER = plain('#2f7fb8', 0.55)
const FLOW = plain('#2f7fb8')
const METAL = plain('#64748b')
const FAULT = plain('#b91c1c')
const GOOD = plain('#2e7d4f')

/** Body of a section. With a `card` it can be selected; water and marks have none. */
const part = (
  id: string,
  look: MaterialLook,
  geometry: Primitive[],
  card?: DemoPart,
  label?: string,
  labelAt?: Vec3,
): OverlayItem => ({
  id,
  look,
  geometry,
  ...(card ? { part: card } : {}),
  ...(label ? { label, labelAt } : {}),
})
const note = (id: string, label: string, labelAt: Vec3): OverlayItem => ({ id, label, labelAt })
const flow = (id: string, from: Vec3, to: Vec3, look = FLOW, label?: string): OverlayItem => ({
  id,
  arrow: { from, to, width: 0.1, flow: true },
  look,
  ...(label ? { label, labelAt: from } : {}),
})

/** Layer between two heights that change from `x0` to `x1`. */
const slope = (x0: number, x1: number, bottom: [number, number], top: [number, number]): Primitive => ({
  type: 'gridSolid',
  x0,
  x1,
  z0: 0,
  z1: 2,
  nx: 1,
  nz: 1,
  top: [...top, ...top],
  bottom: [...bottom, ...bottom],
})

/** One outlet, 5 m wide, the roof falls to it from both sides. A proud rim stops the water. */
function outlet(id: string, x: number, proud: boolean): OverlayItem[] {
  const [far, near] = [1.75, 1.4]
  const rim = proud ? 1.8 : 1.3
  return [
    part(`${id}-slab`, CONCRETE, [box(x, 0, x + 2, 0.6), box(x + 3, 0, x + 5, 0.6)], samples.slab),
    part(
      `${id}-foam`,
      FOAM,
      [
        slope(x, x + 2, [0.6, 0.6], [far - 0.1, near - 0.1]),
        slope(x + 3, x + 5, [0.6, 0.6], [near - 0.1, far - 0.1]),
      ],
      samples.outletFoam,
    ),
    part(
      `${id}-seal`,
      SEAL,
      [
        slope(x, x + 2, [far - 0.1, near - 0.1], [far, near]),
        slope(x + 3, x + 5, [near - 0.1, far - 0.1], [near, far]),
        // The membrane goes over the rim and down into the bowl without a break.
        ...(proud
          ? []
          : [
              box(x + 2, 1.3, x + 2.18, near),
              box(x + 2.82, 1.3, x + 3, near),
              box(x + 2.12, 0.85, x + 2.18, near),
              box(x + 2.82, 0.85, x + 2.88, near),
            ]),
      ],
      proud ? samples.outletSealCut : samples.outletSeal,
    ),
    part(
      `${id}-bowl`,
      METAL,
      [
        box(x + 2, 0.5, x + 2.12, rim),
        box(x + 2.88, 0.5, x + 3, rim),
        box(x + 2.12, 0.5, x + 2.3, 0.62),
        box(x + 2.7, 0.5, x + 2.88, 0.62),
        box(x + 2.3, -1.2, x + 2.36, 0.62),
        box(x + 2.64, -1.2, x + 2.7, 0.62),
      ],
      proud ? samples.bowlProud : samples.bowl,
    ),
  ]
}

/** Roof with parapets, 6 m wide, outlet blocked, water up to `level`. */
function tub(id: string, x: number, level: number, sill?: number): OverlayItem[] {
  const wall = (x0: number): Primitive[] => [box(x0, 0.6, x0 + 0.4, 2.8)]
  return [
    part(`${id}-slab`, CONCRETE, [box(x, 0, x + 6, 0.6), ...wall(x)], samples.tub),
    part(
      `${id}-right`,
      CONCRETE,
      sill === undefined
        ? wall(x + 5.6)
        : [
            box(x + 5.6, 0.6, x + 6, sill),
            box(x + 5.6, sill + 0.5, x + 6, 2.8),
            box(x + 5.6, sill, x + 6, sill + 0.5, 1.2, 2),
          ],
      sill === undefined ? samples.parapetClosed : samples.parapetOpen,
    ),
    part(`${id}-water`, WATER, [box(x + 0.4, 0.6, x + 5.6, level)]),
    part(
      `${id}-leaves`,
      plain('#8a6d3b'),
      [box(x + 2.6, 0.6, x + 3.4, 0.85, -0.1, 0.8)],
      samples.leaves,
      sill === undefined ? 'Забито' : undefined,
      p(x + 3, 0.7),
    ),
  ]
}

const penetrationBase = (x: number, seal: DemoPart): OverlayItem[] => [
  part(`base-${x}`, CONCRETE, [box(x, 0, x + 6, 0.5)], samples.slab),
  part(`foam-${x}`, FOAM, [box(x, 0.5, x + 6, 1.1)], samples.foam),
  part(`seal-${x}`, SEAL, [box(x, 1.1, x + 6, 1.2)], seal),
]
const pipe = (x: number, z = 1): Primitive => ({
  type: 'cylinder',
  from: p(x, 0, z),
  to: p(x, 3, z),
  radius: 0.16,
})

export const details: Overlay[] = [
  {
    id: 'outlet',
    title: 'Край воронки: ниже ковра или выше',
    items: [
      ...outlet('good', 0, false),
      flow('g1', p(0.4, 1.85, 0.3), p(1.95, 1.56, 0.3)),
      flow('g2', p(4.6, 1.85, 0.3), p(3.05, 1.56, 0.3)),
      flow('g3', p(2.5, 1.5, 0.3), p(2.5, -1.1, 0.3)),
      note('g-text', 'Край ниже: вода уходит', p(2.5, 2.3)),
      ...outlet('bad', 6.4, true),
      part('puddle', WATER, [
        slope(6.4, 8.4, [1.75, 1.4], [1.76, 1.76]),
        slope(9.4, 11.4, [1.4, 1.75], [1.76, 1.76]),
      ]),
      note('b-text', 'Край торчит: лужа осталась', p(8.9, 2.3)),
      note('membrane', 'Ковёр', p(0.6, 1.45)),
      note('foam', 'Утеплитель', p(0.6, 1)),
      note('slab', 'Плита', p(0.6, 0.3)),
    ],
  },
  {
    id: 'overflow',
    title: 'Воронки забиты: кто остановит воду',
    items: [
      ...tub('high', 0, 2.75),
      note('high-text', 'Без слива: вода до верха', p(1.4, 2.8)),
      flow('high-load', p(4.6, 4.2, 1), p(4.6, 2.9, 1), FAULT, 'Лишние тонны на плите'),
      ...tub('low', 7.2, 1.35, 1.15),
      note('low-text', 'Слив остановил воду', p(9.2, 1.4)),
      flow('spill', p(13, 1.35, 0.6), p(14.2, 0.4, 0.6), FLOW, 'Струю видно с земли'),
    ],
  },
  {
    id: 'penetrations',
    title: 'Дыры, о которых подумали, и дыры наспех',
    items: [
      ...penetrationBase(0, samples.wholeSeal),
      part('good-pipe', METAL, [pipe(1.3)], samples.pipe),
      part(
        'collar',
        GOOD,
        [{ type: 'cylinder', from: p(1.3, 1.2, 1), to: p(1.3, 2, 1), radius: 0.24 }],
        samples.collar,
      ),
      {
        id: 'collar-size',
        dimension: { from: p(0.7, 1.2, 0.6), to: p(0.7, 2, 0.6), text: '150 мм от ковра' },
      },
      note('collar-text', 'Манжета вокруг трубы', p(1.3, 2.1, 1)),
      part('pads', GOOD, [box(3, 1.2, 3.8, 1.6, 0.4, 1.6), box(4.8, 1.2, 5.6, 1.6, 0.4, 1.6)], samples.pads),
      part(
        'good-frame',
        METAL,
        [
          box(3.3, 1.6, 3.5, 2.6, 0.9, 1.1),
          box(5.1, 1.6, 5.3, 2.6, 0.9, 1.1),
          box(3.1, 2.6, 5.5, 2.75, 0.5, 1.5),
        ],
        samples.frame,
      ),
      note('pads-text', 'Рама на опорах, ковёр цел', p(4.3, 2.8, 1)),
      ...penetrationBase(7.2, samples.piercedSeal),
      part('bad-pipes', METAL, [pipe(8), pipe(8.36), pipe(8.72)], samples.tightPipes),
      note('bad-pipes-text', 'Между трубами не заделать', p(8.36, 3.05, 1)),
      part(
        'bad-frame',
        METAL,
        [
          box(10.4, 1.3, 10.6, 2.4, 0, 0.2),
          box(12.2, 1.3, 12.4, 2.4, 0, 0.2),
          box(10.2, 1.2, 10.8, 1.3, 0, 0.4),
          box(12, 1.2, 12.6, 1.3, 0, 0.4),
          box(10.2, 2.4, 12.6, 2.55, 0, 1),
        ],
        samples.boltedFrame,
      ),
      part(
        'bolts',
        FAULT,
        [box(10.24, 0.2, 10.34, 1.4, -0.03, 0.1), box(12.46, 0.2, 12.56, 1.4, -0.03, 0.1)],
        samples.bolts,
      ),
      note('bolts-text', 'Болты прошили ковёр', p(11.4, 0.9, -0.05)),
    ],
  },
  {
    id: 'leak',
    title: 'Дыра здесь, пятно там',
    items: [
      part(
        'slab',
        CONCRETE,
        [box(0, 0, 7.9, 0.6), box(8.1, 0, 11, 0.6), box(0, 0.6, 0.4, 2.6)],
        samples.leakSlab,
      ),
      part('film', plain('#2563eb'), [box(0.4, 0.6, 7.9, 0.68), box(8.1, 0.6, 11, 0.68)], samples.leakFilm),
      part('foam', FOAM, [box(0.4, 0.8, 11, 1.6)], samples.leakFoam),
      part('seal', SEAL, [box(1, 1.6, 11, 1.7), box(0.4, 1.6, 0.8, 1.7)], samples.leakSeal),
      flow('in', p(0.9, 3.1, -0.1), p(0.9, 1.7, -0.1), FAULT, 'Вода вошла у края'),
      flow('down', p(0.9, 1.65, -0.1), p(0.9, 0.78, -0.1)),
      flow('along', p(1, 0.74, -0.1), p(7.9, 0.74, -0.1)),
      flow('drip', p(8, 0.7, -0.1), p(8, -1, -0.1)),
      note('along-text', 'Идёт под утеплителем', p(4.4, 0.75, -0.1)),
      note('stain', 'Пятно в комнате', p(8, -1.1, -0.1)),
    ],
  },
]
