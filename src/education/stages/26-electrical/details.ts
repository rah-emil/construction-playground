import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, OverlayItem } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { amps, CABLES, eveningPower, INSULATION, INSULATION_LIMIT, lineLoss, PHASES } from './current'

/** Free-standing schemes south of the house. */
const Z = -4
const v = (x: number, y: number, z = Z): Vec3 => ({ x, y, z })
const look = (color: string, opacity?: number): MaterialLook => ({ color, pattern: 'plain', opacity })
const box = (x: number, y: number, w: number, h: number, d = 0.5, z = Z): Primitive => ({
  type: 'box',
  center: v(x, y, z),
  size: { x: w, y: h, z: d },
})
const solid = (
  id: string,
  geometry: Primitive[],
  colour: MaterialLook,
  label?: string,
  labelAt?: Vec3,
): OverlayItem => ({
  id,
  geometry,
  look: colour,
  ...(label ? { label, labelAt } : {}),
})
const note = (id: string, label: string, labelAt: Vec3): OverlayItem => ({ id, label, labelAt })
const RED = look('#c2410c')
const BLUE = look('#2f6fb0')
const GREEN = look('#2e7d4f')
const GREY = look('#cfd6dc')
const DARK = look('#4b5563')
const LIT = look('#f6c945')

/** 1 m of the drawing = 20 A. */
const bar = (id: string, x: number, current: number, colour: MaterialLook, name: string) =>
  solid(
    id,
    [box(x, current / 40, 0.8, current / 20)],
    colour,
    `${name}: ${Math.round(current)} А`,
    v(x, current / 20 + 0.05),
  )

/** One panel with four rooms. `off` tells which rooms lost power. */
function house(id: string, x: number, guards: number, off: number[]): OverlayItem[] {
  const rooms = [0, 1, 2, 3].map((i) => x + i * 0.85)
  const middle = x + 1.275
  const lamp = (at: number) => box(at, 0.9, 0.65, 0.65)
  return [
    solid(
      `${id}-guards`,
      guards === 1 ? [box(middle, 2.9, 0.6, 0.6)] : rooms.map((at) => box(at, 2.9, 0.45, 0.6)),
      BLUE,
    ),
    solid(
      `${id}-wires`,
      [
        ...rooms.map((at) => box(at, 1.85, 0.05, guards === 1 ? 1.25 : 1.5, 0.05)),
        // One guard feeds all rooms through a common bar.
        ...(guards === 1 ? [box(middle, 2.48, 2.6, 0.05, 0.05), box(middle, 2.55, 0.05, 0.14, 0.05)] : []),
      ],
      DARK,
    ),
    ...(off.length < 4 ? [solid(`${id}-on`, rooms.filter((_, i) => !off.includes(i)).map(lamp), LIT)] : []),
    solid(`${id}-off`, rooms.filter((_, i) => off.includes(i)).map(lamp), DARK),
    note(`${id}-leak`, 'Утечка во дворе', v(rooms[3]!, 0.5)),
  ]
}

/** Losses of a 45 m line at 32 A: the thicker the cable, the less is lost. 1 m = 10 V. */
const LINE = { current: 32, length: 45 }
const losses = CABLES.map((cable) => ({ cable, ...lineLoss(cable, LINE.current, LINE.length) }))

export const details: Overlay[] = [
  {
    id: 'house-power',
    title: 'Один вечер: одна фаза и три',
    items: [
      bar('one', 5.2, amps(eveningPower), RED, 'Одна фаза'),
      ...PHASES.map((phase, i) =>
        bar(`three-${i}`, 7.4 + i * 1.5, amps(phase.kilowatts), GREEN, phase.label),
      ),
      note('three-title', 'На трёх фазах', v(8.9, 2.6)),
    ],
  },
  {
    id: 'rcd-split',
    title: 'Одна утечка: что погаснет',
    items: [
      ...house('one', 4.4, 1, [0, 1, 2, 3]),
      note('one-text', 'Одно УЗО: темно везде', v(5.675, 3.3)),
      ...house('many', 8, 4, [3]),
      note('many-text', 'Своя защита: погас двор', v(9.275, 3.3)),
      note('fridge', 'Холодильник работает', v(8.85, 1.3)),
    ],
  },
  {
    id: 'bath-space',
    title: 'Вода и розетка',
    items: [
      solid('floor', [box(8, 0.05, 6.4, 0.1, 2)], look('#b9b2a3')),
      solid('bath', [box(6.1, 0.4, 1.7, 0.6, 1)], look('#f8fafc'), 'Ванна', v(6.1, 0.75)),
      solid('near', [box(6.1, 1.225, 2.9, 2.25, 1.8)], look('#dc2626', 0.18), 'Особое место', v(6.1, 2.4)),
      {
        id: 'distance',
        dimension: { from: v(6.95, 1.1, Z - 0.6), to: v(9.95, 1.1, Z - 0.6), text: 'не ближе 3 м' },
      },
      solid('socket', [box(10.1, 1.1, 0.3, 0.3, 0.1)], GREEN, 'Розетка', v(10.1, 1.3)),
      solid('bad-socket', [box(7.9, 1.7, 0.3, 0.3, 0.1)], RED, 'Здесь нельзя', v(7.9, 1.9)),
    ],
  },
  {
    id: 'voltage-loss',
    title: `Потери на ${LINE.length} м при ${LINE.current} А`,
    items: [
      ...losses.map((x, i) =>
        solid(
          `loss-${i}`,
          [box(5 + i * 1.7, x.volts / 20, 0.9, x.volts / 10)],
          x.percent <= 5 ? GREEN : RED,
          `${String(x.cable.size).replace('.', ',')} мм²: ${Math.round(x.volts)} В`,
          v(5 + i * 1.7, x.volts / 10 + 0.05),
        ),
      ),
      solid('limit', [box(7.5, 1.15, 6.6, 0.04, 0.6)], LIT, 'Предел 11,5 В', v(10.8, 1.17)),
    ],
  },
  {
    id: 'test-sheet',
    title: 'Изоляция каждой линии, МОм',
    items: [
      solid('board', [box(7.5, 2.9, 6, 0.5)], GREY, 'Щит отключён', v(7.5, 3.2)),
      ...INSULATION.map((line, i) => {
        const x = 5.2 + i * 1.5
        const bad = line.value < INSULATION_LIMIT
        return solid(
          `line-${i}`,
          [{ type: 'cylinder', from: v(x, 0.6), to: v(x, 2.65), radius: 0.12 }],
          bad ? RED : GREEN,
          `${line.label}: ${String(line.value).replace('.', ',')}`,
          v(x, i % 2 ? 0.5 : 1.5),
        )
      }),
      note('fault', 'Меньше 1: ищем повреждение', v(9.7, 2)),
    ],
  },
]
