import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { details } from './details'

const look = (color: string, opacity?: number): MaterialLook => ({ color, pattern: 'plain', opacity })
const LIVE = look('#c2410c')
const RETURN = look('#2f6fb0')
const FAULT = look('#dc2626')
const EARTH = look('#4d8c2a')
const SIGNAL = look('#8b4fb0')
const GREY = look('#cfd6dc')

const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const note = (id: string, label: string, labelAt: Vec3): OverlayItem => ({ id, label, labelAt })
const flow = (id: string, from: Vec3, to: Vec3, colour: MaterialLook, label?: string): OverlayItem => ({
  id,
  label,
  arrow: { from, to, flow: true, width: 0.07 },
  look: colour,
})
const solid = (id: string, geometry: Primitive[], colour: MaterialLook, label?: string, labelAt?: Vec3) => ({
  id,
  geometry,
  look: colour,
  label,
  labelAt,
})
const box = (x: number, y: number, z: number, w: number, h: number, d: number): Primitive => ({
  type: 'box',
  center: v(x, y, z),
  size: v(w, h, d),
})
const wire = (points: Vec3[], radius = 0.035): Primitive => ({ type: 'tube', points, radius })

/** Free-standing schemes stand south of the house and are seen from the south. */
const Z = -4

/** A washing machine with a live wire on its case, with or without the earth wire. */
function faultScheme(earthed: boolean): OverlayItem[] {
  const items: OverlayItem[] = [
    solid('ground', [box(7.5, 0.05, Z, 5, 0.1, 1.6)], look('#a88b68')),
    solid('machine', [box(6.6, 0.85, Z, 1.2, 1.5, 0.9)], GREY, 'Металлический корпус', v(6.6, 1.7, Z)),
    solid('live', [wire([v(5.2, 2.9, Z), v(5.7, 2.9, Z), v(5.7, 1.3, Z), v(6.05, 1.3, Z)])], LIVE),
    note('live-label', 'Фаза коснулась корпуса', v(5.75, 2.5, Z)),
    solid(
      'person',
      [
        { type: 'sphere', center: v(8.6, 1.95, Z), radius: 0.2 },
        { type: 'cylinder', from: v(8.6, 0.9, Z), to: v(8.6, 1.72, Z), radius: 0.22, radiusTo: 0.17 },
        { type: 'cylinder', from: v(8.48, 0.1, Z), to: v(8.52, 0.95, Z), radius: 0.09 },
        { type: 'cylinder', from: v(8.74, 0.1, Z), to: v(8.7, 0.95, Z), radius: 0.09 },
        { type: 'cylinder', from: v(8.5, 1.55, Z), to: v(7.22, 1.3, Z), radius: 0.06 },
      ],
      look('#e0b48c'),
    ),
  ]
  if (earthed)
    items.push(
      solid('earth-wire', [wire([v(6.6, 0.4, Z - 0.5), v(6.6, -0.6, Z - 0.5), v(6.6, -1, Z)], 0.05)], EARTH),
      flow('earth-current', v(6.3, 0.9, Z - 0.6), v(6.3, -0.9, Z - 0.6), FAULT, 'Ток уходит по проводу'),
      solid(
        'rcd',
        [box(5.3, 2.9, Z, 0.55, 0.8, 0.4)],
        look('#2f6fb0'),
        'УЗО видит утечку и отключает',
        v(5.5, 3.3, Z),
      ),
      solid('electrode', [box(6.6, -1.05, Z, 1.6, 0.08, 0.3)], EARTH, 'Заземлитель', v(7.3, -1.05, Z)),
    )
  else
    items.push(
      flow('hand', v(7.3, 1.45, Z - 0.2), v(8.35, 1.65, Z - 0.2), FAULT),
      flow('body', v(8.95, 1.7, Z - 0.2), v(8.95, 0.15, Z - 0.2), FAULT, 'Ток идёт через человека'),
      note('silent', 'До касания ничего не заметно', v(7.4, 2.7, Z)),
    )
  return items
}

const RCD_SCHEME: OverlayItem[] = [
  solid('rcd', [box(6.6, 1.7, Z, 1, 2.2, 0.5)], GREY, 'УЗО сравнивает два тока', v(6.6, 2.95, Z)),
  solid('load', [box(9.1, 1.7, Z, 0.8, 2, 0.6)], look('#b9c3cb'), 'Прибор', v(9.1, 2.8, Z)),
  flow('out', v(5.1, 2.3, Z - 0.35), v(8.6, 2.3, Z - 0.35), LIVE, 'Ушло 10,00 А'),
  flow('back', v(8.6, 1.1, Z - 0.35), v(5.1, 1.1, Z - 0.35), RETURN, 'Вернулось 9,97 А'),
  flow('leak', v(9.1, 0.65, Z - 0.35), v(9.1, -0.7, Z - 0.35), FAULT, 'Утечка 0,03 А'),
]

const PANEL_SCHEME: OverlayItem[] = [
  solid('case', [box(7.5, 1.7, Z + 0.25, 4.6, 3.2, 0.2)], look('#e6eaed')),
  solid('main', [box(5.75, 2.3, Z, 0.6, 1, 0.3)], look('#4b5563'), 'Главный выключатель', v(5.9, 2.95, Z)),
  solid('rcd', [box(6.7, 2.3, Z, 0.7, 1, 0.3)], look('#2f6fb0'), 'УЗО', v(6.7, 2.2, Z - 0.2)),
  solid(
    'mcb',
    [0, 1, 2, 3, 4].map((i) => box(7.45 + i * 0.45, 2.3, Z, 0.36, 1, 0.3)),
    look('#e08a3c'),
    'Автоматы: по одному на линию',
    v(8.4, 2.95, Z),
  ),
  solid('bar', [box(7.5, 0.75, Z, 3.6, 0.14, 0.2)], EARTH, 'Шина заземления', v(6.4, 0.75, Z)),
  ...['Духовка', 'Кухня', 'Комнаты', 'Свет', 'Санузлы'].map((name, i) =>
    flow(`line-${i}`, v(7.45 + i * 0.45, 1.75, Z), v(7.45 + i * 0.45, i % 2 ? -0.45 : 0.1, Z), LIVE, name),
  ),
]

export const overlays: StageOverlays = ({ model }) => {
  const { length: L, width: W } = model.params
  const parts = (id: string) => model.elements.find((element) => element.id === id)?.geometry ?? []
  const boxAt = (id: string, fallback: Vec3) => {
    const part = parts(id).find((item) => item.type === 'box')
    return part?.type === 'box' ? part.center : fallback
  }
  const room = (id: string) => model.rooms.find((item) => item.id === id) ?? model.rooms[0]!
  const middle = (id: string, y: number) => {
    const r = room(id)
    return v((r.x0 + r.x1) / 2, y, (r.z0 + r.z1) / 2)
  }
  const panel = boxAt('electrical.panel', v(2.2, 1.6, 8.6))
  const router = boxAt('data.router', v(2.2, 1.65, 7.85))
  const entry = parts('power.connection').flatMap((part) => (part.type === 'tube' ? part.points : []))
  const pole = entry[0] ?? v(-0.8, 7.8, 18.3)
  const mast = entry[entry.length - 1] ?? v(1, 5.2, 9.8)
  const living = room('living')
  const lamps = parts('luminaire.living').flatMap((part) => (part.type === 'cylinder' ? [part.from] : []))
  const kitchenX = L * 0.45
  const counterZ = living.z1 - 0.35
  const access = [middle('corridor', 2.5), v(L * 0.62, 2.5, W * 0.3)]

  const list: Overlay[] = [
    {
      id: 'supply',
      title: 'Путь энергии',
      items: [
        flow(
          'from-grid',
          v(pole.x, pole.y + 0.25, pole.z),
          v(mast.x, mast.y + 0.25, mast.z),
          LIVE,
          'От опоры сети',
        ),
        note('meter', 'Счётчик снаружи', v(mast.x, 1.9, mast.z)),
        note('panel', 'Щит', v(panel.x, panel.y + 0.4, panel.z)),
        flow('to-rooms', v(3, 3, W * 0.61), v(L * 0.7, 3, W * 0.61), LIVE, 'Группы по коридору'),
      ],
    },
    {
      id: 'earthing',
      title: 'Контакт с грунтом',
      items: [
        ...[0.15, 0.5, 0.85].map((k, i) =>
          flow(
            `spread-${i}`,
            v(L * k, -0.95, -0.7),
            v(L * k, -1.9, -1.5),
            EARTH,
            i === 1 ? 'Ток аварии уходит в грунт' : undefined,
          ),
        ),
        note('ring', 'Кольцо снаружи плиты', v(L + 0.68, -0.86, W * 0.3)),
        note('steel', 'Соединение с арматурой', v(L * 0.3, -0.45, 0.2)),
        note('membrane', 'Мембрана отделяет плиту от грунта', v(L * 0.55, -0.1, W * 0.6)),
      ],
    },
    { id: 'fault-earthed', title: 'Корпус заземлён', items: faultScheme(true) },
    { id: 'fault-open', title: 'Корпус без заземления', items: faultScheme(false) },
    { id: 'rcd-balance', title: 'Как думает УЗО', items: RCD_SCHEME },
    { id: 'panel-scheme', title: 'Назначение аппаратов в щите', items: PANEL_SCHEME },
    {
      id: 'circuits',
      title: 'Группы и трассы',
      items: [
        note('trunk', 'Главная трасса в коридоре', middle('corridor', 2.8)),
        note('drop', 'Опуск строго вертикально', v(living.x0, 1.4, living.z0 + 1)),
        note('panel', 'Щит', v(panel.x, panel.y, panel.z)),
      ],
    },
    {
      id: 'light',
      title: 'Три слоя света',
      items: [
        ...lamps.map((lamp, i) => ({
          id: `ambient-${i}`,
          label: i === 0 ? 'Общий свет' : undefined,
          labelAt: v(lamp.x, 1.7, lamp.z),
          geometry: [
            {
              type: 'cylinder' as const,
              from: v(lamp.x, lamp.y, lamp.z),
              to: v(lamp.x, 0.17, lamp.z),
              radius: 0.12,
              radiusTo: 1.5,
            },
          ],
          look: look('#f6c945', 0.22),
        })),
        {
          id: 'task',
          label: 'Рабочий свет на столешницу',
          labelAt: v(kitchenX, 1.35, counterZ),
          geometry: [box(kitchenX, 1.32, counterZ, 2.2, 0.5, 0.45)],
          look: look('#f97316', 0.35),
        },
        {
          id: 'accent',
          label: 'Акцент на стену',
          labelAt: v(living.x0 + 0.2, 1.6, living.z1 - 0.8),
          geometry: [
            {
              type: 'cylinder',
              from: v(living.x0 + 0.7, 2.6, living.z1 - 0.8),
              to: v(living.x0 + 0.1, 1.1, living.z1 - 0.8),
              radius: 0.05,
              radiusTo: 0.45,
            },
          ],
          look: look('#d946ef', 0.3),
        },
      ],
    },
    {
      id: 'data-star',
      title: 'Звезда и точки доступа',
      items: [
        note('cabinet', 'Слаботочный шкаф', v(router.x, router.y + 0.3, router.z)),
        ...access.map((point, i) => ({
          id: `access-${i}`,
          label: i === 0 ? 'Точка доступа' : 'Вторая точка за стенами',
          labelAt: point,
          geometry: [
            {
              type: 'cylinder' as const,
              from: v(point.x, 0.2, point.z),
              to: v(point.x, 0.22, point.z),
              radius: 3.6,
            },
          ],
          look: look(i === 0 ? '#8b4fb0' : '#2f7fb8', 0.25),
        })),
      ],
    },
    {
      id: 'smart',
      title: 'Датчик, правило, устройство',
      items: [
        solid('sensor', [{ type: 'sphere', center: middle('living', 1.8), radius: 0.16 }], SIGNAL),
        note('sensor-label', '1. Датчик: солнце и жара', middle('living', 2)),
        flow('to-hub', middle('living', 1.8), v(router.x + 0.2, 2, router.z), SIGNAL),
        note('hub', '2. Правило в шкафу', v(router.x, router.y + 0.4, router.z)),
        flow('to-shade', v(router.x - 0.2, 2, router.z - 0.3), v(0.35, 2, 2.48), SIGNAL),
        note('shade', '3. Штора на западном окне', v(0.2, 1.8, 2.48)),
      ],
    },
  ]
  return [...list, ...details]
}
