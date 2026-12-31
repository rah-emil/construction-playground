import type { MaterialLook } from '@/domain/catalog'
import type { OverlayItem, StageOverlays } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'

const flat = (color: string, opacity = 1): MaterialLook => ({ color, pattern: 'plain', opacity })
const TRUCK = flat('#e0a030', 0.75)
const PEOPLE = flat('#3f9b52', 0.85)
const DANGER = flat('#c0392b', 0.6)
const WATER = flat('#2f7fb8')
const STORE = flat('#7a5ea8', 0.7)
const HOUSE = flat('#4b5b6b')

export const overlays: StageOverlays = ({ model, environment }) => {
  const { length: L, width: W } = model.params
  const slope = Math.tan((environment.site.slope * Math.PI) / 180)
  /** Natural ground of the plot: falls to the south, level -0.30 at the middle of the house. */
  const ground = (z: number) => -0.3 + slope * (z - W / 2)
  const at = (x: number, z: number, up = 0.1): Vec3 => ({ x, y: ground(z) + up, z })

  /** Thin coloured patch lying on the slope. */
  const patch = (x0: number, z0: number, x1: number, z1: number, up = 0.06): Primitive => ({
    type: 'gridSolid',
    x0,
    z0,
    x1,
    z1,
    nx: 1,
    nz: 1,
    top: [ground(z0) + up, ground(z0) + up, ground(z1) + up, ground(z1) + up],
    bottom: [ground(z0) + 0.01, ground(z0) + 0.01, ground(z1) + 0.01, ground(z1) + 0.01],
  })
  const outline = (
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    up: number,
    radius: number,
  ): Primitive => ({
    type: 'tube',
    radius,
    points: [at(x0, z0, up), at(x1, z0, up), at(x1, z1, up), at(x0, z1, up), at(x0, z0, up)],
  })
  /** Posts with two rails around a rectangle. */
  const barrier = (x0: number, z0: number, x1: number, z1: number): Primitive[] => {
    const corners = [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ] as const
    const posts = corners.flatMap(([ax, az], i) => {
      const [bx, bz] = corners[(i + 1) % 4]!
      const count = Math.round(Math.hypot(bx - ax, bz - az) / 2.4)
      return Array.from({ length: count }, (_, k): Primitive => {
        const x = ax + ((bx - ax) * k) / count
        const z = az + ((bz - az) * k) / count
        return { type: 'cylinder', from: at(x, z, 0), to: at(x, z, 1.1), radius: 0.035 }
      })
    })
    return [...posts, outline(x0, z0, x1, z1, 1.05, 0.03), outline(x0, z0, x1, z1, 0.55, 0.03)]
  }

  const houseMark: OverlayItem = {
    id: 'house',
    label: 'Место дома',
    labelAt: at(L / 2, W / 2, 0.2),
    geometry: [outline(0, 0, L, W, 0.12, 0.06)],
    look: HOUSE,
  }
  const rain: OverlayItem[] =
    environment.site.slope > 0.3
      ? [18.5, 20.5].map((x, i) => ({
          id: `rain-${i}`,
          label: i === 0 ? 'Дождь стекает по уклону' : undefined,
          arrow: { from: at(x, 11, 0.4), to: at(x, 0, 0.4), flow: true, width: 0.12 },
          look: WATER,
        }))
      : [{ id: 'rain', label: 'Ровно: вода застаивается', labelAt: at(19, 5, 0.3) }]

  return [
    {
      id: 'before-start',
      title: 'Что проверить до работ',
      items: [
        houseMark,
        {
          id: 'cable',
          label: 'Старый кабель? Ищут прибором',
          labelAt: at(12.5, 14.4, 0.3),
          geometry: [
            { type: 'tube', radius: 0.07, points: [at(16, 19), at(14, 14.8), at(4, 14), at(-7.5, 13)] },
          ],
          look: flat('#c0392b'),
        },
        {
          id: 'trial-pit',
          label: 'Шурф: вручную, сбоку от кабеля',
          labelAt: at(1.2, 13.8, 0.9),
          geometry: [
            patch(0.6, 13.2, 1.8, 14.4, 0.12),
            { type: 'cylinder', from: at(2.6, 13.8, 0), to: at(2.6, 13.8, 0.6), radius: 0.7, radiusTo: 0.05 },
          ],
          look: flat('#4a3524'),
        },
        {
          id: 'tree',
          label: 'Дерево: оставить или убрать?',
          labelAt: at(-4.6, -5, 4.2),
          geometry: [
            { type: 'cylinder', from: at(-4.6, -5, 0), to: at(-4.6, -5, 1.8), radius: 0.14 },
            { type: 'sphere', center: at(-4.6, -5, 2.7), radius: 1.3 },
          ],
          look: flat('#5f8f45'),
        },
        ...rain,
      ],
    },
    {
      id: 'clear-zones',
      title: 'Зоны расчистки',
      items: [
        {
          id: 'work-zone',
          label: 'Рабочая зона: корни убрать',
          labelAt: at(L / 2, W + 1.4, 0.2),
          geometry: [patch(-2.8, -3, L + 2.5, W + 2.8)],
          look: flat('#d9822b', 0.45),
        },
        { ...houseMark, label: undefined },
        {
          id: 'root-void',
          label: 'Корень сгниёт — останется пустота',
          labelAt: at(4.5, 3.2, 0.9),
          geometry: [
            { type: 'cylinder', from: at(4.5, 3.2, 0), to: at(4.5, 3.2, 0.45), radius: 0.32, radiusTo: 0.26 },
            ...[0, 1.3, 2.5, 3.8, 5].map((angle): Primitive => ({
              type: 'cylinder',
              from: at(4.5, 3.2, 0.12),
              to: at(4.5 + Math.cos(angle) * 1.2, 3.2 + Math.sin(angle) * 1.2, 0.07),
              radius: 0.07,
              radiusTo: 0.02,
            })),
          ],
          look: flat('#6b4a2f'),
        },
        {
          id: 'garden',
          label: 'Будущий сад: техника не ездит',
          labelAt: at(7.5, -7.2, 0.2),
          geometry: [patch(-7, -10.6, 22, -3.4)],
          look: flat('#4d9a4a', 0.5),
        },
      ],
    },
    {
      id: 'two-entrances',
      title: 'Люди и машины отдельно',
      items: [
        {
          id: 'truck',
          label: 'Машины: широкие ворота',
          labelAt: at(10.3, 21.4, 0.6),
          arrow: { from: at(10.3, 23, 0.5), to: at(10.3, 16, 0.5), flow: true, width: 0.3 },
          look: TRUCK,
        },
        {
          id: 'person',
          label: 'Люди: своя калитка',
          labelAt: at(3.4, 20.6, 0.6),
          arrow: { from: at(3.4, 21.8, 0.5), to: at(3.4, 16.6, 0.5), flow: true, width: 0.14 },
          look: PEOPLE,
        },
        {
          id: 'board',
          label: 'Щит: кто отвечает за стройку',
          labelAt: at(5.9, 19, 2.3),
          geometry: [{ type: 'box', center: at(5.9, 19, 1.35), size: { x: 1.5, y: 1, z: 0.05 } }],
          look: flat('#f2f2ee'),
        },
      ],
    },
    {
      id: 'logistics',
      title: 'План площадки',
      items: [
        { ...houseMark, label: 'Дом' },
        {
          id: 'edge',
          label: 'Без груза: край котлована',
          labelAt: at(-1.7, W / 2 - 2, 0.2),
          geometry: [
            patch(-2.4, -2.4, L + 2.4, -0.9),
            patch(-2.4, W + 0.9, L + 2.4, W + 2.4),
            patch(-2.4, -0.9, -0.9, W + 0.9),
            patch(L + 0.9, -0.9, L + 2.4, W + 0.9),
          ],
          look: DANGER,
        },
        {
          id: 'road',
          label: 'Въезд и разгрузка',
          labelAt: at(10.3, 15.6, 0.2),
          geometry: [patch(7.6, 12.4, 15.4, 18.8)],
          look: TRUCK,
        },
        {
          id: 'walk',
          label: 'Путь людей',
          labelAt: at(3.4, 16.2, 0.2),
          geometry: [patch(2.8, 12.4, 4, 18.8)],
          look: PEOPLE,
        },
        {
          id: 'store',
          label: 'Блоки и смеси',
          labelAt: at(-5.6, 7.6, 1.5),
          geometry: [outline(-7.2, 5.2, -4.1, 10, 0.12, 0.07)],
          look: STORE,
        },
        {
          id: 'spoil',
          label: 'Место отвала грунта',
          labelAt: at(20, -5.4, 0.2),
          geometry: [patch(17.7, -7.7, 22.2, -3.1)],
          look: flat('#8b6b4a', 0.8),
        },
      ],
    },
    {
      id: 'facility-names',
      title: 'Временные помещения',
      items: [
        { id: 'cabin', label: 'Бытовка: чертежи, тень, отдых', labelAt: at(20.5, 14.5, 3) },
        { id: 'store', label: 'Склад: цемент держат сухим', labelAt: at(20.6, 8, 2.9) },
        { id: 'toilet', label: 'Туалет и вода для рук', labelAt: at(21.2, 3.6, 2.8) },
      ],
    },
    {
      id: 'temporary-supply',
      title: 'Электричество и вода',
      items: [
        { id: 'board', label: 'Щит с УЗО, под замком', labelAt: at(16.2, 17.9, 1.95) },
        { id: 'line', label: 'Кабель поднят над проходом', labelAt: at(18.2, 17, 2.35) },
        { id: 'tank', label: 'Запас воды для бетона', labelAt: at(17.8, 17.6, 0.7) },
      ],
    },
    {
      id: 'daily-hazards',
      title: 'Опасные места и защита',
      items: [
        {
          id: 'barrier',
          label: 'Барьер вокруг выемки',
          labelAt: at(L + 1.8, 2, 1.3),
          geometry: barrier(-1.8, -1.8, L + 1.8, W + 1.8),
          look: flat('#d35400'),
        },
        {
          id: 'walk',
          label: 'Проход людей отделён',
          labelAt: at(5, 13.6, 0.3),
          geometry: [patch(2.8, 13, 4, 18.8), patch(4, 13, 18.4, 14)],
          look: PEOPLE,
        },
        {
          id: 'shade',
          label: `Тень и вода: летом до ${Math.round(environment.climate.maxTemperature)} °C`,
          labelAt: at(18.3, 9.5, 2.9),
          geometry: [
            ...[
              [17.4, 8],
              [19.2, 8],
              [17.4, 11],
              [19.2, 11],
            ].map(([x, z]): Primitive => ({
              type: 'cylinder',
              from: at(x!, z!, 0),
              to: at(x!, z!, 2.4),
              radius: 0.04,
            })),
            { type: 'box', center: at(18.3, 9.5, 2.45), size: { x: 2.2, y: 0.05, z: 3.4 } },
          ],
          look: flat('#5f8fa8', 0.9),
        },
        {
          id: 'assembly',
          label: 'Место сбора при тревоге',
          labelAt: at(0, 16.5, 0.5),
          geometry: [patch(-1, 15.5, 1, 17.5)],
          look: flat('#2e8b57'),
        },
      ],
    },
    {
      id: 'heap-at-edge',
      title: 'Отвал у края',
      items: [
        {
          id: 'heap',
          label: 'Тонны грунта давят на край',
          labelAt: at(L + 2, 3, 2),
          geometry: [
            {
              type: 'cylinder',
              from: at(L + 2.2, 3, 0),
              to: at(L + 2.2, 3, 1.6),
              radius: 1.9,
              radiusTo: 0.4,
            },
          ],
          look: flat('#8b6b4a'),
        },
        {
          id: 'push',
          label: 'Стенку выдавит сюда',
          labelAt: at(L - 1.6, 3, 0.5),
          arrow: { from: at(L + 0.3, 3, 0.2), to: at(L - 2.6, 3, 0.2), width: 0.16 },
          look: DANGER,
        },
        { ...houseMark, label: undefined },
      ],
    },
    {
      id: 'heap-uphill',
      title: 'Отвал в проезде',
      items: [
        {
          id: 'heap',
          label: 'Отвал закрыл въезд',
          labelAt: at(10.3, 14.6, 2.1),
          geometry: [
            {
              type: 'cylinder',
              from: at(10.3, 14.6, 0),
              to: at(10.3, 14.6, 1.7),
              radius: 2.2,
              radiusTo: 0.4,
            },
          ],
          look: flat('#8b6b4a'),
        },
        {
          id: 'mixer',
          label: 'Миксеру не проехать',
          labelAt: at(10.3, 20.4, 0.8),
          arrow: { from: at(10.3, 23, 0.5), to: at(10.3, 17.6, 0.5), width: 0.25 },
          look: DANGER,
        },
      ],
    },
    {
      id: 'heap-right',
      title: 'Отвал в стороне',
      items: [
        {
          id: 'heap',
          label: 'Отвал вдали от края',
          labelAt: at(20, -5.4, 2.2),
          geometry: [
            { type: 'cylinder', from: at(20, -5.4, 0), to: at(20, -5.4, 1.8), radius: 2.1, radiusTo: 0.4 },
          ],
          look: flat('#8b6b4a'),
        },
        {
          id: 'gap',
          dimension: { from: at(L, -0.4, 0.3), to: at(18.4, -4, 0.3), text: 'свободная полоса' },
        },
        { ...houseMark, label: undefined },
      ],
    },
  ]
}
