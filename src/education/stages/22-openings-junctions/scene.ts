import type { OverlayItem, StageOverlays } from '@/domain/education'
import type { MaterialLook } from '@/domain/catalog'
import type { BuildingModel } from '@/domain/building'
import type { Primitive, Vec3 } from '@/domain/geometry'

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

const HEAT: MaterialLook = { color: '#d97706', pattern: 'plain' }
const LOAD: MaterialLook = { color: '#c2410c', pattern: 'plain' }
const COLD: MaterialLook = { color: '#2563eb', pattern: 'plain', opacity: 0.6 }
const FAULT: MaterialLook = { color: '#b91c1c', pattern: 'plain' }
const SOUND: MaterialLook = { color: '#7c3aed', pattern: 'plain' }
const OK: MaterialLook = { color: '#4d7c0f', pattern: 'plain' }
/** Cut through a solid part of the south wall, m. */
const CUT_X = 9.3

export const overlays: StageOverlays = ({ model }) => {
  const { length, width, storeyHeight } = model.params
  const z = width + 0.06
  const beam = storeyHeight - 0.5
  // North window of bedroom 2: the clear opening is the lintel without its bearings.
  const lintel = boundsOf(model, 'lintel.bedroom-2')
  const frame = boundsOf(model, 'window.bedroom-2')
  const [x0, x1] = [frame.x[0] - 0.012, frame.x[1] + 0.012]
  const [y0, y1] = [frame.y[0] - 0.012, lintel.y[0]]
  const middle = (x0 + x1) / 2
  const room = (id: string) => model.rooms.find((item) => item.id === id)!
  const living = room('living')
  const bedroom = room('bedroom-1')
  const wallX = (living.x1 + bedroom.x0) / 2
  const zone = (id: string, x: [number, number], y: [number, number], label?: string): OverlayItem => ({
    id,
    ...(label ? { label, labelAt: p((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, -0.05) } : {}),
    geometry: [box(x[0], y[0], -0.03, x[1], y[1], -0.005)],
    look: { color: '#dc2626', pattern: 'plain', opacity: 0.75 },
  })
  const axes = [0, 1, 2, 3].map((i) => 0.15 + (i * (length - 0.3)) / 3)
  const sag = (offset: number): Vec3[] =>
    Array.from({ length: 13 }, (_, i) =>
      p(
        axes[0]! + 0.15 + ((axes[1]! - axes[0]! - 0.3) * i) / 12,
        beam - offset * Math.sin((Math.PI * i) / 12),
        -0.05,
      ),
    )

  return [
    {
      id: 'opening-size',
      title: 'Размер проёма',
      items: [
        { id: 'width', dimension: { from: p(x0, y0 - 0.15, z), to: p(x1, y0 - 0.15, z) } },
        { id: 'height', dimension: { from: p(x0 - 0.15, y0, z), to: p(x0 - 0.15, y1, z) } },
        {
          id: 'diagonals',
          geometry: [line(0.012, p(x0, y0, z), p(x1, y1, z)), line(0.012, p(x1, y0, z), p(x0, y1, z))],
          look: OK,
          label: 'Диагонали равны: углы прямые',
          labelAt: p(middle, (y0 + y1) / 2, z),
        },
        note('level', 'Низ проверяют уровнем', p(x1 - 0.2, y0, z)),
      ],
    },
    {
      id: 'lintel-work',
      title: 'Работа перемычки',
      items: [
        {
          id: 'triangle',
          geometry: [line(0.02, p(x0, y1 + 0.2, z), p(middle, beam - 0.03, z), p(x1, y1 + 0.2, z))],
          look: LOAD,
        },
        ...[-0.45, 0, 0.45].map((shift, i) =>
          arrow(
            `load-${i}`,
            p(middle + shift, beam + 0.35, z),
            p(middle + shift, y1 + 0.22, z),
            LOAD,
            i === 1 ? 'Вес кладки над проёмом' : undefined,
            0.04,
          ),
        ),
        arrow(
          'left',
          p((lintel.x[0] + x0) / 2, y1, z),
          p((lintel.x[0] + x0) / 2, y0 + 0.2, z),
          LOAD,
          undefined,
          0.05,
        ),
        arrow(
          'right',
          p((lintel.x[1] + x1) / 2, y1, z),
          p((lintel.x[1] + x1) / 2, y0 + 0.2, z),
          LOAD,
          undefined,
          0.05,
        ),
        {
          id: 'bearing',
          dimension: { from: p(lintel.x[0], y1 - 0.06, z), to: p(x0, y1 - 0.06, z), text: 'опирание' },
        },
        note('to-pier', 'Простенок принимает силу', p((lintel.x[0] + x0) / 2, y0 + 0.35, z)),
        note('tension', 'Снизу перемычка растянута', p(middle, y1 - 0.02, z)),
      ],
    },
    {
      id: 'corner-cracks',
      title: 'Трещины от углов',
      items: [
        {
          id: 'a',
          geometry: [
            line(
              0.018,
              p(x0, y1, z),
              p(x0 - 0.12, y1 + 0.12, z),
              p(x0 - 0.12, y1 + 0.26, z),
              p(x0 - 0.32, y1 + 0.36, z),
            ),
          ],
          look: FAULT,
        },
        {
          id: 'b',
          geometry: [
            line(
              0.018,
              p(x1, y0, z),
              p(x1 + 0.13, y0 - 0.12, z),
              p(x1 + 0.13, y0 - 0.32, z),
              p(x1 + 0.36, y0 - 0.48, z),
            ),
          ],
          look: FAULT,
        },
        {
          id: 'c',
          geometry: [
            line(
              0.018,
              p(x0, y0, z),
              p(x0 - 0.13, y0 - 0.14, z),
              p(x0 - 0.13, y0 - 0.34, z),
              p(x0 - 0.3, y0 - 0.5, z),
            ),
          ],
          look: FAULT,
        },
        note('why', 'Напряжения собираются в углах', p(x1 + 0.2, y0 - 0.3, z)),
        note('bent', 'Перемычка прогнулась', p(middle, y1, z)),
        {
          id: 'sag',
          geometry: [
            line(
              0.022,
              p(x0, y1, z),
              p(x0 + (x1 - x0) * 0.25, y1 - 0.05, z),
              p(middle, y1 - 0.07, z),
              p(x0 + (x1 - x0) * 0.75, y1 - 0.05, z),
              p(x1, y1, z),
            ),
          ],
          look: FAULT,
        },
      ],
    },
    {
      id: 'top-gap',
      title: 'Прогиб балки, преувеличен',
      items: [
        {
          id: 'straight',
          geometry: [line(0.012, ...sag(0))],
          look: { color: '#475569', pattern: 'plain' },
          label: 'Низ балки до нагрузки',
          labelAt: p(axes[0]! + 0.7, beam, -0.05),
        },
        { id: 'bent', geometry: [line(0.03, ...sag(0.22))], look: FAULT },
        note('bent-text', 'Балка прогнулась', p((axes[0]! + axes[1]!) / 2, beam - 0.22, -0.05)),
        arrow(
          'press',
          p((axes[0]! + axes[1]!) / 2, storeyHeight + 0.9, -0.05),
          p((axes[0]! + axes[1]!) / 2, storeyHeight, -0.05),
          LOAD,
          'Вес крыши',
          0.09,
        ),
        note('joint', 'Мягкий шов сжимается', p(axes[1]! - 0.5, beam - 0.01, -0.05)),
      ],
    },
    {
      id: 'tie-force',
      title: 'Стена не выпадает',
      items: [
        arrow('out', p(4.2, 1.75, 1.5), p(4.2, 1.75, 0.35), LOAD, 'Толчок поперёк стены', 0.08),
        arrow('hold', p(4.86, 1.45, 0.33), p(4.86, 1.45, 1), OK, 'Связь удерживает', 0.05),
        note('column', 'Колонна', p(axes[1]!, 2.2, 0.3)),
        note('ties', 'Связи через равные промежутки', p(4.75, 0.95, 0.27)),
      ],
    },
    {
      id: 'bridges',
      title: 'Мостики холода',
      items: [
        ...axes.map((x, i) =>
          zone(`column-${i}`, [x - 0.15, x + 0.15], [0, beam], i === 1 ? 'Колонна' : undefined),
        ),
        zone('beam', [0, length], [beam, storeyHeight], 'Балка и край плиты'),
        zone('base', [0, length], [-0.25, 0], 'Край плиты пола'),
        ...['living-terrace', 'dining-terrace', 'bedroom-1-terrace'].map((id, i) => {
          const b = boundsOf(model, `lintel.${id}`)
          return zone(`lintel-${i}`, b.x, b.y, i === 0 ? 'Перемычка' : undefined)
        }),
      ],
    },
    {
      id: 'heat-bare',
      title: 'Тепло без утеплителя',
      items: [
        arrow(
          'beam',
          p(CUT_X, beam + 0.25, 0.95),
          p(CUT_X, beam + 0.25, -0.95),
          HEAT,
          'Через бетон: сильный поток',
          0.13,
        ),
        arrow('wall', p(CUT_X, 1.6, 0.95), p(CUT_X, 1.6, -0.6), HEAT, 'Через блоки: слабее', 0.05),
        {
          id: 'cold',
          geometry: [box(CUT_X - 0.6, beam - 0.18, 0.25, CUT_X, beam, 0.32)],
          look: COLD,
          label: 'Холодный угол: конденсат и плесень',
          labelAt: p(CUT_X, beam - 0.12, 0.34),
        },
      ],
    },
    {
      id: 'heat-covered',
      title: 'Непрерывный утеплитель',
      items: [
        arrow(
          'beam',
          p(CUT_X, beam + 0.25, 0.95),
          p(CUT_X, beam + 0.25, -0.5),
          HEAT,
          'Поток через балку упал',
          0.045,
        ),
        arrow('wall', p(CUT_X, 1.6, 0.95), p(CUT_X, 1.6, -0.5), HEAT, 'Поток через стену упал', 0.03),
        note('blanket', 'Одна сплошная шуба', p(CUT_X, 2.2, -0.08)),
        note('gap', 'Проверить: парапет и цоколь', p(CUT_X, storeyHeight + 0.45, -0.05)),
      ],
    },
    {
      id: 'sound-paths',
      title: 'Пути звука',
      items: [
        {
          id: 'source',
          geometry: [{ type: 'sphere', center: p(wallX - 2.2, 1.2, 2), radius: 0.16 }],
          look: SOUND,
          label: 'Телевизор',
          labelAt: p(wallX - 2.2, 1.4, 2),
        },
        arrow('direct', p(wallX - 2, 1.2, 2), p(wallX + 1.6, 1.2, 2), SOUND, undefined, 0.09),
        note('direct-text', 'Прямо через перегородку', p(wallX + 0.7, 1.3, 2)),
        {
          id: 'round',
          geometry: [
            line(
              0.045,
              p(wallX - 2.2, 1.2, 2.2),
              p(length * 0.225, 1.2, living.z1 - 0.3),
              p(length * 0.225, 1.2, living.z1 + 0.6),
              p(wallX + 0.65, 1.2, living.z1 + 0.6),
              p(wallX + 0.65, 1.2, living.z1 - 0.2),
            ),
          ],
          look: SOUND,
        },
        arrow(
          'door',
          p(wallX + 0.65, 1.2, living.z1 - 0.1),
          p(wallX + 0.65, 1.2, living.z1 - 1.3),
          SOUND,
          undefined,
          0.08,
        ),
        note('door-text', 'Через коридор и щели двери', p(wallX + 0.65, 1.3, living.z1 - 0.7)),
        {
          id: 'flank',
          geometry: [
            line(
              0.04,
              p(wallX - 2, 1.2, 1.7),
              p(wallX - 1.1, 1.2, 0.15),
              p(wallX + 1.1, 1.2, 0.15),
              p(wallX + 1.7, 1.2, 1),
            ),
          ],
          look: LOAD,
          label: 'В обход по наружной стене',
          labelAt: p(wallX + 0.6, 1.2, 0.15),
        },
      ],
    },
  ]
}
