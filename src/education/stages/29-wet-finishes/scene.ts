import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'

const look = (color: string, opacity?: number): MaterialLook => ({ color, pattern: 'plain', opacity })
const WATER = look('#3b82c4')
const BAD = look('#d9482b')
const PLASTER = look('#ddd6c8')
const BRICK = look('#b5674a')
const CONCRETE = look('#9ea3a6')
const SCREED = look('#bdb7aa')
const FOAM = look('#e8b04b')
const SEAL = look('#2c8f9e')
const TILE = look('#efe7d8')
const GLUE = look('#8f8a82')

const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const note = (id: string, label: string, labelAt: Vec3): OverlayItem => ({ id, label, labelAt })
const flow = (id: string, from: Vec3, to: Vec3, colour: MaterialLook, label?: string): OverlayItem => ({
  id,
  label,
  arrow: { from, to, flow: true, width: 0.07 },
  look: colour,
})
const solid = (
  id: string,
  geometry: Primitive[],
  colour: MaterialLook,
  label?: string,
  labelAt?: Vec3,
): OverlayItem => ({ id, geometry, look: colour, label, labelAt })
const box = (x: number, y: number, z: number, w: number, h: number, d: number): Primitive => ({
  type: 'box',
  center: v(x, y, z),
  size: v(w, h, d),
})
/** A flat slope along x: from height ya at xa to yb at xb. */
const slope = (
  xa: number,
  ya: number,
  xb: number,
  yb: number,
  thick: number,
  z: number,
  depth: number,
): Primitive => ({
  type: 'gridSolid',
  x0: Math.min(xa, xb),
  z0: z - depth / 2,
  x1: Math.max(xa, xb),
  z1: z + depth / 2,
  nx: 1,
  nz: 1,
  bottom: [ya - thick, yb - thick, ya - thick, yb - thick],
  top: [ya, yb, ya, yb],
})

/** Free-standing schemes stand south of the house and are seen from the south. */
const Z = -4

const GUIDES: OverlayItem[] = [
  solid(
    'blocks',
    [0, 1, 2, 3, 4, 5].flatMap((row) =>
      [0, 1, 2, 3, 4].map((i) =>
        box(5.3 + i * 1.1, 0.3 + row * 0.5, Z + 0.04 * ((i * 3 + row * 2) % 4), 1.06, 0.46, 0.5),
      ),
    ),
    BRICK,
    'Неровная кладка',
    v(5.4, 2.4, Z - 0.3),
  ),
  solid(
    'guides',
    [6.2, 7.6, 9].map((x) => box(x, 1.55, Z - 0.36, 0.07, 3, 0.16)),
    look('#e8edf0'),
    'Маяки по лазеру',
    v(6.2, 3, Z - 0.4),
  ),
  solid('layer', [box(8.3, 1.1, Z - 0.34, 1.3, 2.1, 0.17), box(6.9, 0.6, Z - 0.34, 1.3, 1.1, 0.17)], PLASTER),
  solid(
    'rule',
    [box(8.3, 2.2, Z - 0.5, 1.7, 0.14, 0.1)],
    look('#4b5563'),
    'Правило срезает лишнее',
    v(8.6, 2.25, Z - 0.5),
  ),
  flow('pull', v(8.3, 2.4, Z - 0.6), v(8.3, 3.1, Z - 0.6), WATER),
  note('plaster', 'Штукатурка между маяками', v(6.9, 0.6, Z - 0.45)),
]

const EDGE: OverlayItem[] = [
  solid('slab', [box(7.8, 0.15, Z, 5.2, 0.5, 1.4)], CONCRETE, 'Плита', v(9.8, 0.15, Z - 0.7)),
  solid('wall', [box(5.45, 1.75, Z, 0.5, 2.7, 1.4)], BRICK, 'Стена', v(5.45, 2.8, Z)),
  solid('foam', [box(8.05, 0.65, Z, 4.7, 0.5, 1.4)], FOAM, 'Утеплитель', v(9.8, 0.65, Z - 0.7)),
  solid('strip', [box(5.8, 1.05, Z, 0.16, 1.35, 1.42)], WATER, 'Краевая лента', v(5.8, 1.7, Z)),
  solid('screed', [box(8.15, 1.2, Z, 4.5, 0.6, 1.4)], SCREED, 'Стяжка', v(9.8, 1.2, Z - 0.7)),
  solid(
    'pipes',
    [6.6, 7.4, 8.2, 9].map((x) => ({
      type: 'cylinder' as const,
      from: v(x, 1.05, Z - 0.74),
      to: v(x, 1.05, Z + 0.7),
      radius: 0.09,
    })),
    BAD,
  ),
  flow('push', v(7.5, 1.9, Z), v(6, 1.9, Z), BAD, 'Тёплая стяжка расширяется'),
]

const dryingScheme = (covered: boolean): OverlayItem[] => [
  solid('foam', [box(7.5, 0.3, Z, 5, 0.5, 1.4)], FOAM, 'Утеплитель и плёнка', v(9.1, 0.3, Z - 0.7)),
  solid('wet', [box(7.5, 0.85, Z, 5, 0.6, 1.4)], look('#8d8a80'), 'Внутри ещё сыро', v(6.2, 0.8, Z - 0.7)),
  solid('dry', [box(7.5, 1.25, Z, 5, 0.2, 1.4)], SCREED, 'Сверху уже светло', v(9.1, 1.25, Z - 0.7)),
  ...(covered
    ? [
        solid(
          'cover',
          [box(7.5, 1.42, Z, 5, 0.12, 1.4)],
          look('#a8743f'),
          'Паркет закрыл выход',
          v(7.5, 1.5, Z),
        ),
        ...[5.9, 7.5, 9.1].map((x, i) => flow(`stuck-${i}`, v(x, 0.75, Z - 0.8), v(x, 1.3, Z - 0.8), BAD)),
        flow('swell', v(6.7, 1.6, Z), v(6.7, 2.5, Z), BAD, 'Доски вздуваются'),
      ]
    : [5.7, 6.9, 8.1, 9.3].map((x, i) =>
        flow(
          `vapour-${i}`,
          v(x, 1.45, Z),
          v(x, 2.7, Z),
          WATER,
          i === 1 ? 'Влага уходит только вверх' : undefined,
        ),
      )),
]

/** Section of a shower floor, layers drawn thicker than in reality. The drain is on the right. */
const SHOWER: OverlayItem[] = [
  solid('base', [box(7.4, 0.05, Z, 5.2, 0.3, 1.4)], CONCRETE),
  solid('fall', [slope(5.2, 1, 9.2, 0.65, 0.45, Z, 1.4)], SCREED, 'Уклон в стяжке', v(6.6, 0.55, Z - 0.7)),
  solid(
    'membrane',
    [slope(5.2, 1.12, 9.2, 0.77, 0.12, Z, 1.4), box(5.14, 2, Z, 0.12, 2, 1.4)],
    SEAL,
    'Мембрана на пол и стену',
    v(5.15, 2.5, Z - 0.7),
  ),
  solid('glue', [slope(5.32, 1.26, 9.2, 0.92, 0.14, Z, 1.4), box(5.27, 2.05, Z, 0.14, 1.9, 1.4)], GLUE),
  solid(
    'tiles',
    [slope(5.45, 1.42, 9.2, 1.08, 0.16, Z, 1.4), box(5.42, 2.2, Z, 0.16, 1.6, 1.4)],
    TILE,
    'Плитка: ещё не защита',
    v(7.3, 1.25, Z),
  ),
  solid('wall', [box(4.95, 1.6, Z, 0.26, 2.9, 1.4)], BRICK),
  solid(
    'drain',
    [{ type: 'cylinder', from: v(9.5, 1.02, Z), to: v(9.5, -0.6, Z), radius: 0.28 }],
    look('#4b5563'),
    'Трап',
    v(9.6, 0.2, Z - 0.3),
  ),
  flow('water', v(6.2, 1.75, Z), v(9.2, 1.45, Z), WATER, 'Вода по уклону'),
]

export const overlays: StageOverlays = ({ model }) => {
  const { length: L, width: W } = model.params
  const room = (id: string) => model.rooms.find((item) => item.id === id) ?? model.rooms[0]!
  const living = room('living')
  const bath = room('bathroom-1')
  const x = living.x1 - 0.5

  const list: Overlay[] = [
    {
      id: 'prep',
      title: 'Что проверить до штукатурки',
      items: [
        note('joint', 'Стык бетона и кирпича: сетка', v(L / 3, 1.6, W - 0.3)),
        note('cable', 'Кабель измерен, фото есть', v(living.x0 + 0.05, 1.5, 1.2)),
        note('dust', 'Пыль убрать, блок увлажнить', v(living.x1 - 1.6, 1.4, living.z1 + 0.1)),
        note('window', 'Рамы закрыть плёнкой', v(L * 0.25, 1.4, 0.15)),
      ],
    },
    { id: 'guides', title: 'Маяки и правило', items: GUIDES },
    {
      id: 'sandwich',
      title: 'Слои пола в разрезе',
      items: [
        note('slab', 'Бетонная плита', v(x, -0.08, 1.05)),
        {
          id: 'foam',
          dimension: { from: v(x + 0.02, 0, 0.68), to: v(x + 0.02, 0.06, 0.68), text: 'Утеплитель 60 мм' },
        },
        {
          id: 'screed',
          dimension: { from: v(x + 0.02, 0.06, 1.22), to: v(x + 0.02, 0.135, 1.22), text: 'Стяжка 75 мм' },
        },
        note('pipe', 'Труба тёплого пола', v(x, 0.075, 0.95)),
        note('plaster', 'Штукатурка 15 мм', v(x, 0.24, living.z0 + 0.01)),
      ],
    },
    { id: 'edge', title: 'Стяжка плавает', items: EDGE },
    { id: 'drying', title: 'Стяжка сохнет', items: dryingScheme(false) },
    { id: 'trapped', title: 'Влага заперта', items: dryingScheme(true) },
    {
      id: 'wet-zone',
      title: 'Слабые места мембраны',
      items: [
        note('corner', 'Лента в углу', v(bath.x0 + 0.05, 0.16, bath.z1 - 1.5)),
        note('wall', 'В душе — до верха', v(bath.x0 + 0.1, 1.7, bath.z1 - 0.3)),
        note('pipe', 'Манжета на трубе', v(bath.x0 + 0.05, 0.6, bath.z0 + 1)),
        note('door', 'Порог', v((bath.x0 + bath.x1) / 2 + 0.3, 0.2, bath.z0 + 0.05)),
      ],
    },
    { id: 'shower', title: 'Пол душа в разрезе', items: SHOWER },
  ]
  return list
}
