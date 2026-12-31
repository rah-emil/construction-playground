import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, OverlayItem, SceneContext, StageOverlays } from '@/domain/education'
import type { BoxPrimitive, Vec3 } from '@/domain/geometry'
import { levelsFor, SIZE } from '@/construction'
import { CUT_X, CUT_Y, CUT_Z } from './cuts'

const plain = (color: string): MaterialLook => ({ color, pattern: 'plain', opacity: 1 })
const MARK = plain('#1f4e79')
const KNIFE = plain('#c2410c')
const PAPER = plain('#fbfaf5')
const INK = plain('#1f2933')
const FLOOR = plain('#e6edf2')

const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): BoxPrimitive => ({
  type: 'box',
  center: v((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: v(x1 - x0, y1 - y0, z1 - z0),
})

/** 0.9 -> "+0,900": the way levels are written on drawings. */
export function levelMark(height: number): string {
  const value = Math.abs(height).toFixed(3).replace('.', ',')
  return Math.abs(height) < 0.0005 ? '±0,000' : `${height > 0 ? '+' : '−'}${value}`
}

/** Grid lines read from the columns: letters along the house, numbers across it. */
function gridOf({ model }: SceneContext) {
  const letters = new Map<string, number>()
  const numbers = new Map<string, number>()
  for (const element of model.elements) {
    const match = /^column\.([A-Z]+)(\d+)$/.exec(element.id)
    const body = element.geometry[0]
    if (!match || body?.type !== 'box') continue
    letters.set(match[1]!, body.center.x)
    numbers.set(match[2]!, body.center.z)
  }
  return { letters: [...letters], numbers: [...numbers] }
}

export const overlays: StageOverlays = (context) => {
  const list: Overlay[] = [
    { id: 'axes', title: 'Сетка осей', items: axes(context) },
    { id: 'plan', title: 'План', items: plan(context) },
    { id: 'elevation', title: 'Отметки фасада', items: elevation(context) },
    { id: 'section-x', title: 'Поперечный разрез', items: sectionX(context) },
    { id: 'section-z', title: 'Продольный разрез', items: sectionZ(context) },
    { id: 'node', title: 'Узел: край крыши', items: node(context) },
    { id: 'electrical-sheet', title: 'Лист электрики', items: electrical(context) },
    { id: 'scale', title: 'Один план в трёх масштабах', items: scale(context) },
  ]
  return list
}

function axes(context: SceneContext): OverlayItem[] {
  const { length: L, width: W } = context.model.params
  const { letters, numbers } = gridOf(context)
  const y = 3
  const line = (id: string, from: Vec3, to: Vec3, label: string): OverlayItem => ({
    id,
    label,
    labelAt: from,
    look: MARK,
    geometry: [{ type: 'cylinder', from, to, radius: 0.025 }],
  })
  const items = [
    ...letters.map(([name, x]) => line(`axis-${name}`, v(x, y, -1.6), v(x, y, W + 0.8), name)),
    ...numbers.map(([name, z]) => line(`axis-${name}`, v(-1.6, y, z), v(L + 0.8, y, z), name)),
  ]
  const [a, b] = letters
  const [first, second] = numbers
  if (a && b) items.push({ id: 'bay-x', dimension: { from: v(a[1], y, -0.9), to: v(b[1], y, -0.9) } })
  if (first && second)
    items.push({ id: 'bay-z', dimension: { from: v(-0.9, y, first[1]), to: v(-0.9, y, second[1]) } })
  if (b && second)
    items.push({
      id: 'address',
      label: `Колонна ${b[0]}${second[0]}`,
      labelAt: v(b[1] + 0.2, y, second[1] + 0.2),
    })
  return items
}

function plan({ model }: SceneContext): OverlayItem[] {
  const { length: L, width: W } = model.params
  const y = CUT_Y + 0.02
  const living = model.rooms.find((room) => room.id === 'living')
  const items: OverlayItem[] = [
    { id: 'length', dimension: { from: v(0, y, -1.3), to: v(L, y, -1.3) } },
    { id: 'width', dimension: { from: v(L + 1.2, y, 0), to: v(L + 1.2, y, W) } },
    { id: 'wall', label: 'Рассечено: штриховка', labelAt: v(L * 0.33, y, 0.12) },
    {
      id: 'section-line',
      label: 'Место разреза 1–1',
      labelAt: v(CUT_X, y, W + 1.4),
      look: KNIFE,
      arrow: { from: v(CUT_X, y, W + 1), to: v(CUT_X - 1.3, y, W + 1), width: 0.09 },
    },
    {
      id: 'section-line-south',
      look: KNIFE,
      arrow: { from: v(CUT_X, y, -0.6), to: v(CUT_X - 1.3, y, -0.6), width: 0.09 },
    },
    { id: 'entrance', label: 'Вход', labelAt: v(L * 0.227, y, W - 0.05) },
  ]
  if (living)
    items.push(
      {
        id: 'living-length',
        dimension: { from: v(living.x0, y, living.z0 + 1.1), to: v(living.x1, y, living.z0 + 1.1) },
      },
      { id: 'below', label: 'Ниже ножа: пол и мебель', labelAt: v(living.x0 + 2, 0.3, living.z0 + 2.6) },
    )
  return items
}

/** Short pointer with a level mark, like on a paper elevation. */
function marks(
  rows: [id: string, name: string, y: number][],
  at: (y: number) => [from: Vec3, to: Vec3, labelAt?: Vec3],
) {
  const zero = 0.15
  return rows.map(([id, name, y]): OverlayItem => {
    const [from, to] = at(y)
    return {
      id,
      look: MARK,
      arrow: { from, to, width: 0.045 },
      label: `${levelMark(y - zero)} ${name}`,
      labelAt: from,
    }
  })
}

function elevation({ model }: SceneContext): OverlayItem[] {
  const levels = levelsFor(model.params)
  const L = model.params.length
  return marks(
    [
      ['parapet', 'верх парапета', levels.parapetTop],
      ['lintel', 'верх окон', levels.lintel],
      ['floor', 'чистый пол', levels.finishedFloor],
      ['ground', 'земля у дома', levels.ground],
    ],
    (y) => [v(L + 1.7, y, -0.2), v(L + 0.25, y, -0.2)],
  )
}

function sectionX({ model }: SceneContext): OverlayItem[] {
  const levels = levelsFor(model.params)
  const W = model.params.width
  const x = CUT_X
  return [
    ...marks(
      [
        ['slab', 'плита крыши', levels.roofSlabTop],
        ['ceiling', 'потолок', levels.ceiling],
        ['floor', 'чистый пол', levels.finishedFloor],
        ['bottom', 'низ балок фундамента', -0.6],
      ],
      (y) => [v(x, y, W + 1.4), v(x, y, W + 0.25)],
    ),
    { id: 'height', dimension: { from: v(x, levels.finishedFloor, 3), to: v(x, levels.ceiling, 3) } },
    { id: 'kitchen', label: 'Кухня', labelAt: v(x, 1.3, 1.6) },
    { id: 'corridor', label: 'Коридор', labelAt: v(x, 0.7, 5.5) },
    { id: 'bathroom', label: 'Ванная', labelAt: v(x, 1.3, 7.7) },
  ]
}

function sectionZ(context: SceneContext): OverlayItem[] {
  const { model } = context
  const levels = levelsFor(model.params)
  const { letters } = gridOf(context)
  const z = CUT_Z
  const items: OverlayItem[] = letters.map(([name, x]) => ({
    id: `axis-${name}`,
    label: name,
    labelAt: v(x, levels.parapetTop + 0.9, z),
    look: MARK,
    arrow: { from: v(x, levels.parapetTop + 0.9, z), to: v(x, levels.parapetTop + 0.1, z), width: 0.04 },
  }))
  letters.slice(1).forEach(([name, x], i) => {
    items.push({
      id: `bay-${name}`,
      dimension: { from: v(letters[i]![1], -1.3, z), to: v(x, -1.3, z) },
    })
  })
  for (const id of ['living', 'bedroom-1']) {
    const room = model.rooms.find((item) => item.id === id)
    if (room) items.push({ id, label: room.name.ru, labelAt: v((room.x0 + room.x1) / 2, 1.3, z) })
  }
  return items
}

function node({ model }: SceneContext): OverlayItem[] {
  const levels = levelsFor(model.params)
  const x = CUT_X
  const top = levels.roofSlabTop
  const insulation = model.params.roofInsulationThickness
  const screed = model.elements.find((element) => element.id === 'roof.falls')?.geometry[0]
  /** The screed is thickest at the edge: the water runs towards the middle of the roof. */
  const falls = screed?.type === 'gridSolid' ? Math.max(...screed.top) : top + 0.04
  return [
    { id: 'slab', label: 'Плита крыши', labelAt: v(x, top - SIZE.roofSlab / 2, 0.95) },
    { id: 'falls', label: 'Стяжка с уклоном', labelAt: v(x, (top + falls) / 2, 0.6) },
    { id: 'insulation', label: 'Утеплитель', labelAt: v(x, falls + insulation / 2, 0.95) },
    { id: 'gravel', label: 'Гравий поверх мембраны', labelAt: v(x, falls + insulation + 0.05, 1.3) },
    { id: 'upstand', label: 'Мембрана поднята на парапет', labelAt: v(x, levels.parapetTop - 0.14, 0.23) },
    { id: 'coping', label: 'Крышка парапета', labelAt: v(x, levels.parapetTop + 0.03, 0.05) },
    { id: 'facade', label: 'Утеплитель фасада', labelAt: v(x, top - 0.35, -0.05) },
    { id: 'beam', label: 'Балка', labelAt: v(x, levels.beamBottom + 0.1, 0.15) },
  ]
}

function electrical({ model }: SceneContext): OverlayItem[] {
  const at = (id: string, y: number): Vec3 => {
    const room = model.rooms.find((item) => item.id === id) ?? model.rooms[0]!
    return v((room.x0 + room.x1) / 2, y, (room.z0 + room.z1) / 2)
  }
  return [
    { id: 'panel', label: 'Щит: начало линий', labelAt: at('technical', 1.6) },
    { id: 'trunk', label: 'Магистраль в коридоре', labelAt: at('corridor', 2.6) },
    { id: 'living', label: 'Линии гостиной', labelAt: at('living', 2.5) },
    { id: 'bedroom', label: 'Линии спальни', labelAt: at('bedroom-1', 2.5) },
  ]
}

/** Paper and ruler are drawn ten times larger than life. */
const PAPER_SCALE = 10

function scale({ model }: SceneContext): OverlayItem[] {
  const { length: L, width: W } = model.params
  const y = 1.6
  const sheet = { width: 0.42 * PAPER_SCALE, depth: 0.297 * PAPER_SCALE }
  const items: OverlayItem[] = []
  const places = [
    { denominator: 50, x: 2.6, z: 3.9 },
    { denominator: 100, x: 7.2, z: 3.9 },
    { denominator: 200, x: 2.6, z: 0.5 },
  ]
  for (const { denominator, x, z } of places) {
    const k = PAPER_SCALE / denominator
    const x0 = x + (sheet.width - L * k) / 2
    const z0 = z + (sheet.depth - W * k) / 2
    items.push(
      {
        id: `sheet-${denominator}`,
        look: PAPER,
        geometry: [box(x, y - 0.03, z, x + sheet.width, y, z + sheet.depth)],
      },
      {
        id: `walls-${denominator}`,
        look: INK,
        geometry: [box(x0, y, z0, x0 + L * k, y + 0.015, z0 + W * k)],
      },
      {
        id: `rooms-${denominator}`,
        look: FLOOR,
        label: `1:${denominator}`,
        labelAt: v(x + 0.4, y, z + sheet.depth - 0.25),
        geometry: model.rooms.map((room) =>
          box(x0 + room.x0 * k, y + 0.015, z0 + room.z0 * k, x0 + room.x1 * k, y + 0.03, z0 + room.z1 * k),
        ),
      },
      {
        id: `size-${denominator}`,
        dimension: {
          from: v(x0, y, z0 - 0.25),
          to: v(x0 + L * k, y, z0 - 0.25),
          text: `${((L * 100) / denominator).toFixed(1).replace('.', ',')} см на листе`,
        },
      },
    )
  }
  const ruler = { x: 7.8, z: 1.8, length: 0.3 * PAPER_SCALE }
  items.push(
    {
      id: 'ruler',
      look: plain('#e2b84a'),
      label: 'Линейка 30 см',
      labelAt: v(ruler.x + 1.5, y, ruler.z - 0.1),
      geometry: [box(ruler.x, y - 0.03, ruler.z, ruler.x + ruler.length, y, ruler.z + 0.35)],
    },
    {
      id: 'ticks',
      look: INK,
      geometry: Array.from({ length: 31 }, (_, i) => {
        const x = ruler.x + (i * ruler.length) / 30
        const long = i % 10 === 0 ? 0.2 : i % 5 === 0 ? 0.14 : 0.08
        return box(x - 0.006, y, ruler.z + 0.35 - long, x + 0.006, y + 0.006, ruler.z + 0.35)
      }),
    },
  )
  return items
}
