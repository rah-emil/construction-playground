import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { BASE_ORDER, schedule, WEEKS } from './schedule'

const look = (color: string, opacity?: number): MaterialLook => ({ color, pattern: 'plain', opacity })
const RED = look('#d9480f')
const BLUE = look('#2f7fb8')
const GREEN = look('#6f9a52')
const YELLOW = look('#e0a100')
const GREY = look('#b9bcc0')
const PALE = look('#8fb8d6', 0.4)

const p = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Primitive => ({
  type: 'box',
  center: p((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: p(x1 - x0, y1 - y0, z1 - z0),
})
const person = (x: number, z: number): Primitive[] => [
  { type: 'cylinder', from: p(x, -0.3, z), to: p(x, 1.5, z), radius: 0.38 },
  { type: 'sphere', center: p(x, 1.95, z), radius: 0.38 },
]

const gate = (x: number): Primitive[] => [
  box(x - 0.2, 0, 0, x + 0.2, 3.4, 0.5),
  box(x - 0.2, 0, 3.5, x + 0.2, 3.4, 4),
  box(x - 0.2, 3.4, 0, x + 0.2, 3.9, 4),
]

export const overlays: StageOverlays = ({ model }) => {
  const { length, width } = model.params

  const paper: Overlay = {
    id: 'paper',
    title: 'Участок настоящий, дом пока на бумаге',
    items: [
      {
        id: 'house',
        label: 'Дом: только проект',
        labelAt: p(length / 2, 3.9, width / 2),
        geometry: [
          box(0, 0, 0, length, 3.3, 0.25),
          box(0, 0, width - 0.25, length, 3.3, width),
          box(0, 0, 0.25, 0.25, 3.3, width - 0.25),
          box(length - 0.25, 0, 0.25, length, 3.3, width - 0.25),
        ],
        look: look('#2f7fb8', 0.45),
      },
      { id: 'line', label: 'Участок уже настоящий', labelAt: p(length / 2, -0.2, -8) },
      { id: 'street', label: 'Подключения: ждут договора', labelAt: p(length / 2, 0, 18.5) },
    ],
  }

  const gateNames = [
    '1. Вопрос до покупки',
    '2. Планировочное разрешение',
    '3. Разрешение на строительство',
    '4. Проверки на стройке',
    '5. Финальное свидетельство',
  ]
  const gates: Overlay = {
    id: 'gates',
    title: 'Пять дверей до новоселья',
    items: [
      { id: 'road', geometry: [box(-2, -0.15, 0.6, 22, 0, 3.4)], look: GREY },
      ...gateNames.map((label, i): OverlayItem => ({
        id: `gate-${i}`,
        label,
        labelAt: p(i * 5, i % 2 ? 5.6 : 4, 2),
        geometry:
          i % 2 ? [...gate(i * 5), box(i * 5 - 0.05, 3.9, 1.95, i * 5 + 0.05, 5.6, 2.05)] : gate(i * 5),
        look: [YELLOW, BLUE, BLUE, RED, GREEN][i],
      })),
      { id: 'way', arrow: { from: p(-2, 0.7, 2), to: p(23, 0.7, 2), flow: true, width: 0.26 }, look: GREEN },
    ],
  }

  const owner = p(length / 2, 1, -5)
  const crew: { id: string; label: string; x: number; z: number; look: MaterialLook }[] = [
    { id: 'design', label: 'Архитектор и инженеры', x: -3.5, z: 1, look: BLUE },
    { id: 'control', label: 'Надзор: сверяет с проектом', x: -3.5, z: 8.5, look: GREEN },
    { id: 'contractor', label: 'Подрядчик с лицензией', x: length + 3.5, z: 1, look: RED },
    { id: 'safety', label: 'Координатор безопасности', x: length + 3.5, z: 8.5, look: YELLOW },
  ]
  const roles: Overlay = {
    id: 'roles',
    title: 'Кто стоит вокруг дома',
    items: [
      {
        id: 'owner',
        label: 'Владелец: решает и платит',
        labelAt: p(owner.x, 2.5, owner.z),
        geometry: person(owner.x, owner.z),
        look: look('#374151'),
      },
      ...crew.map((c): OverlayItem => ({
        id: c.id,
        label: c.label,
        labelAt: p(c.x, 2.5, c.z),
        geometry: person(c.x, c.z),
        look: c.look,
      })),
      {
        id: 'to-design',
        arrow: { from: p(owner.x - 0.8, 0.2, owner.z), to: p(-3, 0.2, 0.2), width: 0.12 },
        look: BLUE,
      },
      {
        id: 'to-contractor',
        arrow: { from: p(owner.x + 0.8, 0.2, owner.z), to: p(length + 3, 0.2, 0.2), width: 0.12 },
        look: RED,
      },
      { id: 'check', arrow: { from: p(-3, 0.4, 8.5), to: p(-0.4, 0.8, 8.5), width: 0.16 }, look: GREEN },
    ],
  }

  const holds: Overlay = {
    id: 'holds',
    title: 'Стоп: сначала смотрим, потом закрываем',
    items: [
      {
        id: 'steel',
        label: 'Арматура видна в последний раз',
        labelAt: p(5, 3.6, 0),
        arrow: { from: p(5, 5, 0.2), to: p(5, 3.5, 0.2), width: 0.2 },
        look: RED,
      },
      {
        id: 'cover',
        label: 'Зазор до опалубки',
        labelAt: p(length, 3.2, 4.9),
        arrow: { from: p(length + 1.8, 3.1, 4.9), to: p(length + 0.2, 3.1, 4.9), width: 0.16 },
        look: YELLOW,
      },
      {
        id: 'sleeves',
        label: 'Гильзы и коробки на месте',
        labelAt: p(6.2, 4.4, 6.4),
        arrow: { from: p(6.2, 4.6, 6.4), to: p(6.2, 3.3, 6.4), width: 0.16 },
        look: BLUE,
      },
      {
        id: 'inspector',
        label: 'Инженер подписывает до бетона',
        labelAt: p(-2, 2.5, -1.5),
        geometry: person(-2, -1.5),
        look: GREEN,
      },
    ],
  }

  const parts: { id: string; label: string; height: number; look: MaterialLook }[] = [
    { id: 'shell', label: 'Коробка', height: 2.6, look: GREY },
    { id: 'finish', label: 'Сети, окна, отделка', height: 3, look: BLUE },
    { id: 'site', label: 'Двор и подключения', height: 1.4, look: GREEN },
    { id: 'soft', label: 'Проект, сборы, налог', height: 1.4, look: YELLOW },
    { id: 'reserve', label: 'Резерв', height: 1, look: RED },
  ]
  let level = 0
  const stack = parts.map((part): OverlayItem => {
    const from = level
    level += part.height
    return {
      id: part.id,
      label: part.label,
      labelAt: p(10.9, (from + level) / 2, 0),
      geometry: [box(6.5, from + 0.03, 0, 9.8, level - 0.03, 3)],
      look: part.look,
    }
  })
  const budget: Overlay = {
    id: 'budget',
    title: 'Цена из рекламы и цена дома',
    items: [
      {
        id: 'advert',
        label: '«Дом за метр»: одна коробка',
        labelAt: p(1.6, 2.7, 0),
        geometry: [box(0, 0.03, 0, 3.3, 2.57, 3)],
        look: GREY,
      },
      ...stack,
      {
        id: 'gap',
        label: 'Об этом спросите сразу',
        labelAt: p(5, 6.4, 1),
        arrow: { from: p(5, 2.7, 1), to: p(5, 9.3, 1), width: 0.2 },
        look: RED,
      },
    ],
  }

  const reserveSteps: [string, number, number][] = [
    ['Идея', 3, 2.6],
    ['Грунт изучен', 3.6, 1.9],
    ['Проект готов', 4.1, 1.2],
    ['Каркас стоит', 4.4, 0.7],
  ]
  const reserve: Overlay = {
    id: 'reserve',
    title: 'Неизвестного становится меньше',
    items: reserveSteps.flatMap(([label, known, unknown], i): OverlayItem[] => [
      {
        id: `known-${i}`,
        label,
        labelAt: p(i * 4 + 1.2, -0.7, 0),
        geometry: [box(i * 4, 0, 0, i * 4 + 2.4, known, 2.4)],
        look: GREY,
      },
      {
        id: `unknown-${i}`,
        label: i === 0 ? 'Резерв на неизвестное' : undefined,
        labelAt: p(1.2, known + unknown, 0),
        geometry: [box(i * 4, known + 0.05, 0, i * 4 + 2.4, known + unknown, 2.4)],
        look: RED,
      },
    ]),
  }

  const changeSteps: [string, number, MaterialLook][] = [
    ['На чертеже', 0.35, GREEN],
    ['До бетона', 1.1, YELLOW],
    ['После кладки', 2.8, look('#e07b2a')],
    ['После отделки', 5.6, look('#b91c1c')],
  ]
  const changes: Overlay = {
    id: 'changes',
    title: 'Перенести одну дверь',
    items: changeSteps.map(([label, height, colour], i): OverlayItem => ({
      id: `change-${i}`,
      label,
      labelAt: p(i * 4 + 1.2, height + 0.1, 0),
      geometry: [box(i * 4, 0, 0, i * 4 + 2.4, height, 2.4)],
      look: colour,
    })),
  }

  const plan = schedule({ order: BASE_ORDER })
  // One week = 0.9 m, rows go down from the top.
  const W = 0.9
  const row = (n: number, from: number, to: number): Primitive =>
    box(from * W + 0.04, 8 - n * 1.5, 0, to * W - 0.04, 9 - n * 1.5, 1)
  const bar = (
    id: string,
    label: string,
    n: number,
    from: number,
    to: number,
    material: MaterialLook,
  ): OverlayItem => ({
    id,
    label,
    labelAt: p(((from + to) / 2) * W, 9 - n * 1.5, 0),
    geometry: [row(n, from, to)],
    look: material,
  })
  const gantt: Overlay = {
    id: 'gantt',
    title: 'Красная цепочка решает всё',
    items: [
      bar('foundation', `Фундамент: ${WEEKS.foundation}`, 0, 0, WEEKS.foundation, RED),
      bar('frame', `Каркас: ${WEEKS.frame}`, 1, WEEKS.foundation, plan.frameEnd, RED),
      bar('walls', `Стены: ${WEEKS.walls}`, 2, plan.frameEnd, plan.wallsEnd, RED),
      bar('order', `Окна делают: ${WEEKS.windowLead}`, 3, BASE_ORDER, plan.windowsReady, BLUE),
      { id: 'float', geometry: [row(3, plan.windowsReady, plan.wallsEnd)], look: PALE },
      { id: 'install', geometry: [row(3, plan.installStart, plan.finishStart)], look: RED },
      bar('finish', `Отделка: ${WEEKS.finish}`, 4, plan.finishStart, plan.finishEnd, RED),
      bar('fence', `Забор: ${WEEKS.fence}`, 5, plan.wallsEnd, plan.fenceEnd, BLUE),
      { id: 'fence-float', geometry: [row(5, plan.fenceEnd, plan.finishEnd)], look: PALE },
      {
        id: 'total',
        dimension: { from: p(0, -0.6, 0), to: p(plan.end * W, -0.6, 0), text: `${plan.end} неделя` },
      },
    ],
  }

  const handover: Overlay = {
    id: 'handover',
    title: 'Что получают вместе с ключами',
    items: [
      { id: 'permit', label: 'Дом совпал с разрешением', labelAt: p(3, 3.9, 0) },
      { id: 'a9', label: 'Финальное свидетельство A9', labelAt: p(length - 1, 3.9, 2) },
      { id: 'file', label: 'Чертежи скрытых сетей', labelAt: p(length / 2, 1.4, -0.2) },
      { id: 'meters', label: 'Постоянные подключения', labelAt: p(length, 0.8, width - 1) },
    ],
  }

  return [paper, gates, roles, holds, budget, reserve, changes, gantt, handover]
}
