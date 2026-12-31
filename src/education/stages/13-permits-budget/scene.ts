import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { formatNumber } from '@/services/format'
import {
  cashFlow,
  fullOffer,
  homeVat,
  MISSING,
  OFFER_LINES,
  OFFERS,
  offerTotal,
  OWN_MONEY,
  permitFee,
  PUBLISHED,
} from './money'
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

  const euro = (value: number) => `${formatNumber(value, 0)} €`
  const plate = (x0: number, z0: number, x1: number, z1: number, h: number) => box(x0, 0.02, z0, x1, h, z1)
  // Areas are drawn to scale: 15 x 9.6 house, 10 x 2 veranda, 5 x 4 car port, 8 x 4 pool.
  const feeParts: {
    id: string
    label: string
    area: number
    pool?: boolean
    at: Vec3
    shape: Primitive
    look: MaterialLook
  }[] = [
    {
      id: 'rooms',
      label: 'Дом',
      area: 144,
      at: p(7.5, 0.7, 6.5),
      shape: plate(0, 2, 15, 11.6, 0.5),
      look: BLUE,
    },
    {
      id: 'veranda',
      label: 'Веранда под плитой',
      area: 20,
      at: p(2.4, 0.6, 0.9),
      shape: plate(0, -0.1, 10, 1.9, 0.4),
      look: YELLOW,
    },
    {
      id: 'car',
      label: 'Навес из плиты',
      area: 20,
      at: p(17.8, 0.6, 9),
      shape: plate(15.3, 6, 20.3, 10, 0.4),
      look: YELLOW,
    },
    {
      id: 'pool',
      label: 'Вода бассейна',
      area: 32,
      pool: true,
      at: p(6, 0.4, -4),
      shape: plate(2, -6, 10, -2, 0.2),
      look: look('#38a3c7'),
    },
  ]
  const fees: Overlay = {
    id: 'fees',
    title: 'Что меряет новый сбор',
    items: feeParts.map((part): OverlayItem => ({
      id: part.id,
      label: `${part.label}: ${part.area} м² → ${euro(permitFee(part.pool ? { covered: 0, pool: part.area } : { covered: part.area }))}`,
      labelAt: part.at,
      geometry: [part.shape],
      look: part.look,
    })),
  }

  // 1 m of the drawing = 200 EUR per m².
  const perMetre: Overlay = {
    id: 'per-metre',
    title: 'Три источника, три ответа',
    items: [
      { id: 'axis', geometry: [box(0, -0.2, 0, 16, 0, 1)], look: GREY },
      ...[0, 1000, 2000, 3000].map((value): OverlayItem => ({
        id: `tick-${value}`,
        label: value ? euro(value) : '0',
        labelAt: p(value / 200, -0.9, 0),
        geometry: [box(value / 200 - 0.04, -0.6, 0, value / 200 + 0.04, 7.4, 0.1)],
        look: GREY,
      })),
      ...PUBLISHED.map((row, i): OverlayItem => {
        const y = 5.6 - i * 2.4
        const to = row.to ?? row.from
        return {
          id: row.id,
          label: `${row.label}: ${row.to ? `${row.from}–${row.to}` : row.from}`,
          labelAt: p(row.to ? (row.from + to) / 400 : row.from / 200, y + 1.2, 0),
          geometry: [
            box(
              row.to ? row.from / 200 : row.from / 200 - 0.15,
              y,
              0.1,
              row.to ? to / 200 : row.from / 200 + 0.15,
              y + 1,
              1,
            ),
          ],
          look: [GREY, GREEN, BLUE][i],
        }
      }),
    ],
  }

  // 1 m of the drawing = 25 000 EUR.
  const tower = (key: 'a' | 'b', x: number): OverlayItem[] => {
    let y = 0
    return OFFERS[key].lines.map((amount, i): OverlayItem => {
      const from = y
      y += (amount ?? MISSING[i]!) / 25_000
      return {
        id: `${key}-${i}`,
        label:
          amount === null
            ? `Нет в цене: ${OFFER_LINES[i]!.toLowerCase()}`
            : `${OFFER_LINES[i]}: ${euro(amount)}`,
        labelAt: p(key === 'a' ? x - 0.4 : x + 3.6, (from + y) / 2, 0),
        geometry: [box(x, from + 0.03, 0, x + 3.2, y - 0.03, 3)],
        look: amount === null ? look('#d9480f', 0.35) : [GREY, BLUE, GREEN, YELLOW][i],
      }
    })
  }
  const tender: Overlay = {
    id: 'tender',
    title: 'Два предложения по одному списку',
    items: [
      ...tower('a', 2),
      ...tower('b', 8),
      { id: 'sum-a', label: `А: в договоре ${euro(offerTotal(OFFERS.a.lines))}`, labelAt: p(3.6, -0.8, 0) },
      { id: 'sum-b', label: `Б: в договоре ${euro(offerTotal(OFFERS.b.lines))}`, labelAt: p(9.6, -0.8, 0) },
      { id: 'full-a', label: `На самом деле ${euro(fullOffer(OFFERS.a.lines))}`, labelAt: p(3.6, 9.9, 0) },
    ],
  }

  // 1 m of the drawing = 10 000 EUR.
  const vat: Overlay = {
    id: 'vat',
    title: 'Один метр за порогом',
    items: [130, 160, 190, 191].map((area, i): OverlayItem => {
      const tax = homeVat(area, 2000)
      return {
        id: `vat-${area}`,
        label: `${area} м²: налог ${euro(tax.vat)}`,
        labelAt: p(i * 4 + 1.2, tax.vat / 10_000 + 0.1, 0),
        geometry: [box(i * 4, 0, 0, i * 4 + 2.4, tax.vat / 10_000, 2.4)],
        look: tax.lost ? RED : GREEN,
      }
    }),
  }

  // 1 m of the drawing = 20 000 EUR.
  const flow = (id: string, title: string, plan: { advance: number; finishParts: number }): Overlay => {
    const result = cashFlow(plan)
    const last = result.points.length
    const bars = [
      ...result.points.map((x) => ({ label: x.label, own: x.own })),
      { label: 'После банка', own: result.final },
    ]
    return {
      id,
      title,
      items: [
        ...bars.map((x, i): OverlayItem => ({
          id: `own-${i}`,
          label: `${x.label}: ${formatNumber(x.own / 1000, 0)}`,
          labelAt: p(i * 3 + 1, x.own / 20_000 + (i % 2 ? 1.1 : 0.1), 0),
          geometry: [
            box(i * 3, 0, 0, i * 3 + 2, x.own / 20_000, 2),
            ...(i % 2
              ? [box(i * 3 + 0.97, x.own / 20_000, 0, i * 3 + 1.03, x.own / 20_000 + 1.1, 0.06)]
              : []),
          ],
          look: i === last ? GREEN : x.own > OWN_MONEY ? RED : BLUE,
        })),
        {
          id: 'limit',
          label: `Есть ${OWN_MONEY / 1000}`,
          labelAt: p(-1.4, OWN_MONEY / 20_000, 0),
          geometry: [
            box(-1.4, OWN_MONEY / 20_000 - 0.05, 2.1, last * 3 + 2.6, OWN_MONEY / 20_000 + 0.05, 2.2),
          ],
          look: YELLOW,
        },
      ],
    }
  }
  const cash = flow('cash', 'Сколько своих денег уже вложено, тысяч евро', { advance: 0.1, finishParts: 1 })

  return [
    paper,
    gates,
    fees,
    roles,
    holds,
    perMetre,
    budget,
    tender,
    vat,
    reserve,
    changes,
    cash,
    gantt,
    handover,
  ]
}
