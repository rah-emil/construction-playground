import type { Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import type { MaterialLook } from '@/domain/catalog'
import type { Level } from '@/domain/environment'
import type { Primitive, Vec3 } from '@/domain/geometry'

const look = (color: string, opacity?: number): MaterialLook => ({ color, pattern: 'plain', opacity })
const GREEN = look('#5b8c2a')
const AMBER = look('#e0a100')
const RED = look('#b91c1c')
const GREY = look('#94a3b8')
const BLUE = look('#2f7fb8')

const p = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Primitive => ({
  type: 'box',
  center: p((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: p(x1 - x0, y1 - y0, z1 - z0),
})
const tube = (radius: number, ...points: Vec3[]): Primitive => ({ type: 'tube', radius, points })

const urgency = (level: Level): MaterialLook => (level === 'high' ? RED : level === 'medium' ? AMBER : GREEN)
/** For access and networks "high" is good. */
const lack = (level: Level): MaterialLook => (level === 'high' ? GREEN : level === 'medium' ? AMBER : RED)

export const overlays: StageOverlays = ({ model, environment }) => {
  const { length, width } = model.params
  const { site } = environment
  const land = (z: number) => -0.3 + Math.tan((site.slope * Math.PI) / 180) * (z - width / 2)

  // Tiles lie on a level board: two columns of questions.
  const rows: { id: string; label: string; look: MaterialLook }[] = [
    { id: 'title', label: 'Право и границы', look: GREY },
    { id: 'zone', label: 'Зона застройки', look: GREY },
    { id: 'access', label: 'Подъезд машин', look: lack(site.machineAccess) },
    { id: 'networks', label: 'Сети', look: lack(site.utilities) },
    { id: 'flood', label: 'Паводок', look: urgency(site.flood) },
    { id: 'slide', label: 'Оползень', look: urgency(site.landslide) },
    { id: 'quake', label: 'Землетрясения', look: urgency(site.seismicity) },
    { id: 'near', label: 'Соседние здания', look: urgency(site.neighbours) },
  ]
  const matrix: Overlay = {
    id: 'decision-matrix',
    title: 'Матрица решения: цвет = срочность вопроса',
    items: rows.map((row, i): OverlayItem => {
      const x = i % 2 === 0 ? -5.5 : 8
      const z = 13 - Math.floor(i / 2) * 6.4
      return {
        id: row.id,
        label: row.label,
        labelAt: p(x + 6.2, 2.4, z - 2.6),
        geometry: [box(x, 1.6, z - 5.2, x + 12.4, 2.1, z)],
        look: row.look,
      }
    }),
  }

  const stops: Overlay = {
    id: 'stop-factors',
    title: 'Три вопроса, которые не лечатся деньгами',
    items: [
      {
        id: 'border',
        label: 'Спорная граница',
        labelAt: p(22.3, land(4) + 1.2, 4),
        geometry: [box(22.2, land(4) - 1.2, -10.8, 22.5, land(4) + 1.2, 18.8)],
        look: look('#b91c1c', 0.65),
      },
      {
        id: 'road',
        label: 'Нет законного подъезда',
        labelAt: p(9, land(18.6) + 2, 18.6),
        geometry: [
          tube(0.22, p(6.5, land(18) + 0.3, 18.6), p(11.5, land(18) + 3.3, 18.6)),
          tube(0.22, p(11.5, land(18) + 0.3, 18.6), p(6.5, land(18) + 3.3, 18.6)),
        ],
        look: RED,
      },
      {
        id: 'zone',
        label: 'Жилой дом здесь запрещён',
        labelAt: p(length / 2, 4, width / 2),
        geometry: [box(0, land(5) + 0.4, 0, length, 3.6, width)],
        look: look('#b91c1c', 0.28),
      },
    ],
  }

  const setback = { x: 3, z: 3 }
  const envelope: Overlay = {
    id: 'allowed-volume',
    title: 'Разрешённый объём (отступы учебные)',
    items: [
      {
        id: 'volume',
        label: 'Здесь можно разместить дом',
        labelAt: p(-7.5 + setback.x, 6.7, -11 + setback.z),
        geometry: [box(-7.5 + setback.x, -0.3, -11 + setback.z, 22.5 - setback.x, 6.7, 19 - setback.z)],
        look: look('#38bdf8', 0.2),
      },
      {
        id: 'side',
        label: 'Отступ от границы',
        labelAt: p(21, 0.6, -4),
        dimension: { from: p(22.5 - setback.x, 0.2, -4), to: p(22.5, 0.2, -4), text: 'отступ' },
      },
      {
        id: 'height',
        dimension: {
          from: p(22.5 - setback.x, -0.3, -11 + setback.z),
          to: p(22.5 - setback.x, 6.7, -11 + setback.z),
          text: 'предел высоты',
        },
      },
    ],
  }

  const street = 24
  const networks: Overlay = {
    id: 'networks',
    title: 'Что подходит к участку',
    items: [
      {
        id: 'street',
        label: 'Улица выше дома',
        labelAt: p(-5, land(19) + 0.2, 22),
        geometry: [box(-7.5, land(19) - 0.4, 19.6, 22.5, land(19), street)],
        look: look('#64748b'),
      },
      {
        id: 'water',
        label: 'Вода: есть ли давление?',
        labelAt: p(0, land(17) + 0.8, 17),
        arrow: { from: p(0, land(19) + 0.6, 21.5), to: p(0, 0.4, width + 0.6), flow: true, width: 0.3 },
        look: BLUE,
      },
      {
        id: 'power',
        label: 'Электричество: хватит ли мощности?',
        labelAt: p(5.5, land(19) + 3.4, 20),
        arrow: { from: p(5.5, land(19) + 3.6, 21.5), to: p(5.5, 2.4, width + 0.4), flow: true, width: 0.24 },
        look: AMBER,
      },
      {
        id: 'sewer',
        label: land(19) > 0.3 ? 'Сток вверх: нужен насос' : 'Сток: хватит ли уклона?',
        labelAt: p(11.5, land(16) + 0.8, 15.5),
        arrow: {
          from: p(11.5, -0.3, width + 0.8),
          to: p(11.5, land(19) + 0.3, 21.5),
          flow: true,
          width: 0.3,
        },
        look: look('#7c4a1e'),
      },
      {
        id: 'truck',
        label: 'Проедет ли миксер?',
        labelAt: p(18, land(19) + 2.6, 21),
        geometry: [
          box(15.5, land(19) + 0.5, 20.6, 17.4, land(19) + 2.6, 23),
          box(17.6, land(19) + 0.5, 20.6, 22, land(19) + 3, 23),
        ],
        look: look('#f59e0b'),
      },
    ],
  }

  const place = (z: number, top: number): Primitive => box(1, top, z, 13, top + 3, z + 6)
  const upper = land(12.5)
  const lower = land(-6)
  const position: Overlay = {
    id: 'position',
    title: 'Два места на одном участке',
    items: [
      {
        id: 'up',
        label: 'Вариант А: вверху, ближе к улице',
        labelAt: p(7, upper + 3, 12),
        geometry: [place(9.8, upper)],
        look: look('#7fb069', 0.85),
      },
      {
        id: 'down',
        label: 'Вариант Б: внизу, дальше от шума',
        labelAt: p(7, lower + 3, -6),
        geometry: [place(-9, lower)],
        look: look('#6fa8dc', 0.85),
      },
      {
        id: 'short',
        arrow: { from: p(16, land(18.5) + 0.5, 18.5), to: p(16, land(13) + 0.5, 13), width: 0.3 },
        label: 'Короткие сети',
        look: GREEN,
      },
      {
        id: 'long',
        arrow: { from: p(19.5, land(18.5) + 0.5, 18.5), to: p(19.5, land(-6) + 0.5, -6), width: 0.3 },
        label: 'Длинные сети и дорога',
        look: AMBER,
      },
      {
        id: 'water',
        arrow: { from: p(-3, land(6) + 0.6, 6), to: p(-3, land(-8) + 0.6, -8), flow: true, width: 0.3 },
        label: 'Вода течёт к варианту Б',
        look: BLUE,
      },
    ],
  }

  const holes = [p(-4, 0, -7), p(18, 0, 14)]
  const unknown: Overlay = {
    id: 'unknown',
    title: 'Между скважинами — предположение',
    items: [
      ...holes.map((h, i): OverlayItem => ({
        id: `hole-${i}`,
        label: i === 0 ? 'Здесь мы знаем' : 'И здесь знаем',
        labelAt: p(h.x, land(h.z) + 1.4, h.z),
        geometry: [
          {
            type: 'cylinder',
            from: p(h.x, land(h.z) + 1.2, h.z),
            to: p(h.x, land(h.z) - 4.5, h.z),
            radius: 0.35,
          },
        ],
        look: GREEN,
      })),
      {
        id: 'gap',
        label: 'А под домом — догадка',
        labelAt: p(length / 2, land(5) + 2.2, 4),
        geometry: [box(0, land(5) + 0.3, 0, length, land(5) + 2.2, width)],
        look: look('#94a3b8', 0.55),
      },
      {
        id: 'next',
        label: 'Следующая скважина нужнее здесь',
        labelAt: p(length, land(0) + 4.4, 0.5),
        arrow: { from: p(length, land(0) + 4.4, 0.5), to: p(length, land(0) + 0.1, 0.5), width: 0.3 },
        look: AMBER,
      },
    ],
  }

  const steps = ['Осмотр', 'Проверки', 'Проект', 'Фундамент', 'Готовый дом']
  const price: Overlay = {
    id: 'change-cost',
    title: 'Цена позднего открытия (без масштаба)',
    items: [
      ...steps.map((label, i): OverlayItem => {
        const height = 0.4 + 0.42 * i * i
        return {
          id: `step-${i}`,
          label,
          labelAt: p(i * 3 + 1.1, height, 0),
          geometry: [box(i * 3, 0, 0, i * 3 + 2.2, height, 2.2)],
          look: i < 2 ? GREEN : i < 3 ? AMBER : RED,
        }
      }),
      {
        id: 'freedom',
        label: 'Свобода выбора уменьшается',
        labelAt: p(7, -1.2, 0),
        arrow: { from: p(0, -1.2, 0), to: p(14.2, -1.2, 0), width: 0.2 },
        look: BLUE,
      },
    ],
  }

  const gate = (x: number): Primitive[] => [
    box(x, 0, 0, x + 0.4, 4, 0.5),
    box(x, 0, 4, x + 0.4, 4, 4.5),
    box(x, 3.6, 0, x + 0.4, 4, 4.5),
  ]
  const gates: Overlay = {
    id: 'gates',
    title: 'Трое ворот перед покупкой',
    items: [
      { id: 'floor', geometry: [box(-3, -0.2, -0.8, 19, 0, 5.3)], look: look('#d6d3c9') },
      ...['1. Право', '2. Риски', '3. Бюджет'].map((label, i): OverlayItem => ({
        id: `gate-${i}`,
        label,
        labelAt: p(2.2 + i * 6, 4.1, 2.2),
        geometry: gate(2 + i * 6),
        look: BLUE,
      })),
      ...[-2, 4, 10].map((x, i): OverlayItem => ({
        id: `go-${i}`,
        arrow: { from: p(x, 1, 2.2), to: p(x + 3.4, 1, 2.2), width: 0.32 },
        look: GREEN,
      })),
      {
        id: 'after',
        label: 'Проект дома',
        labelAt: p(18, 1.2, 2.2),
        arrow: { from: p(15, 1, 2.2), to: p(18.5, 1, 2.2), width: 0.32 },
        look: GREEN,
      },
      {
        id: 'pause',
        label: 'Не хватает данных: пауза',
        labelAt: p(7.2, 0.4, -3),
        arrow: { from: p(7.2, 0.4, 0.6), to: p(7.2, 0.4, -3.4), width: 0.26 },
        look: AMBER,
      },
      {
        id: 'exit',
        label: 'Стоп-фактор: выход',
        labelAt: p(13.2, 0.4, -3),
        arrow: { from: p(13.2, 0.4, 0.6), to: p(13.2, 0.4, -3.4), width: 0.26 },
        look: RED,
      },
    ],
  }

  return [matrix, stops, envelope, networks, position, unknown, price, gates]
}
