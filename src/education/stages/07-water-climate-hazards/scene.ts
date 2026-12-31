import type { Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import type { MaterialLook } from '@/domain/catalog'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { highestGroundwater } from '@/environment'

const look = (color: string, opacity?: number): MaterialLook => ({ color, pattern: 'plain', opacity })
const WATER = look('#2f7fb8')
const WET = look('#1d4ed8')
const HEAT = look('#d97706')
const FAULT = look('#b91c1c')
const GREEN = look('#4d7c0f')
const EARTH = look('#8a6a43')

const p = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const tube = (radius: number, ...points: Vec3[]): Primitive => ({ type: 'tube', radius, points })
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Primitive => ({
  type: 'box',
  center: p((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: p(x1 - x0, y1 - y0, z1 - z0),
})
const number = (value: number, digits = 1) => value.toFixed(digits).replace('.', ',')

/** Plane of the cut used by the first substages, m. */
const CUT_X = 7.4
const GROUND = -0.3
const MONTHS = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек']

/** Body between two profiles along x, extruded along z. */
function profile(
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  top: (x: number) => number,
  bottom: (x: number) => number,
): Primitive {
  const nx = 24
  const row = (f: (x: number) => number) =>
    Array.from({ length: nx + 1 }, (_, i) => f(x0 + ((x1 - x0) * i) / nx))
  return {
    type: 'gridSolid',
    x0,
    x1,
    z0,
    z1,
    nx,
    nz: 1,
    top: [...row(top), ...row(top)],
    bottom: [...row(bottom), ...row(bottom)],
  }
}

export const overlays: StageOverlays = ({ model, environment }) => {
  const { length, width } = model.params
  const { site, climate } = environment
  const tan = Math.tan((site.slope * Math.PI) / 180)
  /** Natural surface of the empty plot: it falls to the south. */
  const land = (z: number) => GROUND + tan * (z - width / 2)
  // The drawn block of soil is shallow: very deep water is marked at its lower edge.
  const drawn = (depth: number) => Math.min(depth, 9)
  const wet = highestGroundwater(site)

  const cycle: Overlay = {
    id: 'water-path',
    title: 'Путь дождя',
    items: [
      ...[-7, 0, 7, 14].map((z, i): OverlayItem => ({
        id: `rain-${i}`,
        label: i === 2 ? 'Дождь' : undefined,
        labelAt: p(CUT_X, land(z) + 4, z),
        arrow: { from: p(CUT_X, land(z) + 4, z), to: p(CUT_X, land(z) + 1.2, z), flow: true, width: 0.16 },
        look: WATER,
      })),
      {
        id: 'runoff',
        label: 'Поверхностный сток',
        labelAt: p(CUT_X, land(2) + 0.5, 2),
        arrow: {
          from: p(CUT_X, land(11) + 0.35, 11),
          to: p(CUT_X, land(-9) + 0.35, -9),
          flow: true,
          width: 0.14,
        },
        look: WET,
      },
      ...[-4, 4, 12].map((z, i): OverlayItem => ({
        id: `soak-${i}`,
        label: i === 0 ? 'Впитывание' : undefined,
        arrow: { from: p(CUT_X, land(z) - 0.3, z), to: p(CUT_X, land(z) - 2.8, z), flow: true, width: 0.15 },
        look: WATER,
      })),
      {
        id: 'vapour',
        label: 'Испарение',
        labelAt: p(CUT_X, land(16) + 2.6, 16.6),
        arrow: {
          from: p(CUT_X, land(16.6) + 0.2, 16.6),
          to: p(CUT_X, land(16.6) + 2.8, 16.6),
          flow: true,
          width: 0.16,
        },
        look: HEAT,
      },
    ],
  }

  const table: Overlay = {
    id: 'water-table',
    title: 'Уровень грунтовой воды',
    items: [
      // Dimension lines are drawn above the cut face, a thin solid would be hidden in it.
      {
        id: 'dry-line',
        dimension: {
          from: p(CUT_X, land(-10.8) - drawn(site.groundwaterDepth), -10.8),
          to: p(CUT_X, land(18.8) - drawn(site.groundwaterDepth), 18.8),
          text: 'Обычный уровень',
        },
      },
      {
        id: 'wet-line',
        dimension: {
          from: p(CUT_X, land(-10.8) - drawn(wet), -10.8),
          to: p(CUT_X, land(18.8) - drawn(wet), 18.8),
          text: 'После дождей',
        },
      },
      {
        id: 'depth',
        dimension: {
          from: p(CUT_X, land(-5), -5),
          to: p(CUT_X, land(-5) - drawn(wet), -5),
          text: `${number(wet)} м до высокой воды`,
        },
      },
      {
        id: 'well',
        label: 'Наблюдательная скважина',
        labelAt: p(CUT_X, land(12) + 0.9, 12),
        geometry: [
          {
            type: 'cylinder',
            from: p(CUT_X, land(12) + 0.8, 12),
            to: p(CUT_X, land(12) - drawn(site.groundwaterDepth) - 0.6, 12),
            radius: 0.12,
          },
        ],
        look: look('#475569'),
      },
      {
        id: 'capillary',
        label: 'Капилляры тянут воду выше',
        labelAt: p(CUT_X, land(16) - drawn(wet) + 0.8, 16),
        arrow: {
          from: p(CUT_X, land(16) - drawn(wet), 16),
          to: p(CUT_X, land(16) - drawn(wet) + 0.9, 16),
          flow: true,
          width: 0.16,
        },
        look: WATER,
      },
    ],
  }

  // Pool of the model: x 2..9, z -8.4..-4.9, underside 2.0 m below the ground.
  const highWater: Overlay = {
    id: 'high-water',
    title: 'Вес против выталкивания',
    items: [
      {
        id: 'level',
        dimension: { from: p(5.5, -1, -10.4), to: p(5.5, -1, -8.6), text: 'Вода в грунте' },
      },
      { id: 'level-2', dimension: { from: p(5.5, -1, -4.7), to: p(5.5, -1, -1.6), text: 'Вода в грунте' } },
      ...[-7.8, -6.65, -5.5].map((z, i): OverlayItem => ({
        id: `up-${i}`,
        label: i === 1 ? 'Вода давит на дно снизу' : undefined,
        labelAt: p(5.5, -3.3, z),
        arrow: { from: p(5.5, -3.5, z), to: p(5.5, -2.1, z), flow: true, width: 0.12 },
        look: WET,
      })),
      {
        id: 'weight',
        label: 'Вес чаши и воды в ней',
        labelAt: p(5.5, 0.9, -6.65),
        arrow: { from: p(5.5, 0.9, -6.65), to: p(5.5, -1.7, -6.65), width: 0.12 },
        look: HEAT,
      },
    ],
  }

  const north = width + 6.5
  const runoff: Overlay = {
    id: 'runoff',
    title: 'Вода со склона',
    items: [
      ...[-3, 2.5, 7.5, 12.5, 18].map((x, i): OverlayItem => ({
        id: `slope-${i}`,
        label: i === 3 ? 'Сток с земли выше участка' : undefined,
        labelAt: p(x, land(18) + 0.9, 18.5),
        arrow: {
          from: p(x, land(18.8) + 0.5, 18.8),
          to: p(x, land(north) + 0.35, north + 0.6),
          flow: true,
          width: 0.14,
        },
        look: WET,
      })),
      {
        id: 'swale',
        label: 'Перехватывающая канава',
        labelAt: p(3, land(north) + 0.2, north),
        geometry: [
          tube(
            0.2,
            p(-5.6, land(north) + 0.05, north - 0.4),
            p(length / 2, land(north) + 0.12, north),
            p(length + 5, land(north) + 0.05, north - 0.4),
          ),
        ],
        look: look('#38bdf8'),
      },
      ...[-5.6, length + 5].map((x, i): OverlayItem => ({
        id: `around-${i}`,
        label: i === 1 ? 'Обход дома вниз по рельефу' : undefined,
        labelAt: p(x, 0.4, 3),
        arrow: {
          from: p(x, land(north) + 0.3, north - 0.6),
          to: p(x, land(-9) + 0.4, -9),
          flow: true,
          width: 0.16,
        },
        look: WET,
      })),
    ],
  }

  const ring = (y: number): Primitive =>
    tube(
      0.05,
      p(-0.5, y, -0.5),
      p(length + 0.5, y, -0.5),
      p(length + 0.5, y, width + 0.5),
      p(-0.5, y, width + 0.5),
      p(-0.5, y, -0.5),
    )
  const FLOOD = [
    { id: 'often', y: -0.15, label: 'Частый паводок', look: look('#7dd3fc') },
    { id: 'rare', y: 0.1, label: 'Редкий паводок', look: look('#0284c7') },
    { id: 'extreme', y: 0.7, label: 'Очень редкий паводок', look: look('#1e3a8a') },
  ]
  const flood: Overlay = {
    id: 'flood',
    title: 'Уровни паводка (придуманы для примера)',
    items: [
      ...FLOOD.map((level, i): OverlayItem => ({
        id: level.id,
        label: level.label,
        labelAt: p(length - 1 - i * 5, level.y, width + 0.5),
        geometry: [ring(level.y)],
        look: level.look,
      })),
      {
        id: 'floor',
        label: 'Уровень чистого пола',
        labelAt: p(length + 0.15, 0.15, 3),
        geometry: [
          tube(
            0.05,
            p(length + 0.15, 0.15, 0),
            p(length + 0.15, 0.15, width + 0.15),
            p(0, 0.15, width + 0.15),
          ),
        ],
        look: FAULT,
      },
    ],
  }

  // Stand-alone section of a slope, higher to the east.
  const surface = (x: number) => (x < 3 ? 0 : x < 15 ? ((x - 3) / 12) * 6 : 6)
  const slip = (x: number) => {
    const t = (x - 3) / 12.5
    return Math.max(-1.6, surface(x) - 2.7 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))))
  }
  const landslide: Overlay = {
    id: 'landslide',
    title: 'Разрез склона',
    items: [
      {
        id: 'stable',
        label: 'Неподвижный грунт',
        labelAt: p(15.5, 1, 0),
        geometry: [
          profile(
            -1,
            20,
            0,
            6,
            (x) => (x > 3 && x < 15.5 ? slip(x) : surface(x)),
            () => -3,
          ),
        ],
        look: EARTH,
      },
      {
        id: 'mass',
        label: 'Подвижная часть',
        labelAt: p(7.6, 1.6, 0),
        geometry: [profile(3, 15.5, 0, 6, (x) => surface(x) + 0.02, slip)],
        look: look('#d6a45c'),
      },
      {
        id: 'slip',
        label: 'Поверхность скольжения',
        labelAt: p(11.5, slip(11.5), -0.05),
        geometry: [
          tube(
            0.08,
            ...Array.from({ length: 25 }, (_, i) => p(3 + (12.5 * i) / 24, slip(3 + (12.5 * i) / 24), -0.05)),
          ),
        ],
        look: FAULT,
      },
      {
        id: 'house',
        label: 'Дом добавляет вес',
        labelAt: p(13, 6.8, 1.2),
        geometry: [box(11.7, surface(12.9), 1.2, 14.3, surface(12.9) + 1.9, 4.6)],
        look: look('#e5e7eb'),
      },
      {
        id: 'move',
        arrow: {
          from: p(10.2, surface(10.2) + 1.6, -0.3),
          to: p(5.4, surface(5.4) + 1.2, -0.3),
          width: 0.24,
        },
        label: 'Сползание',
        labelAt: p(7.6, surface(7.6) + 1.6, -0.3),
        look: FAULT,
      },
      {
        id: 'rain',
        arrow: { from: p(16.4, 9, 0.5), to: p(16.4, 6.2, 0.5), flow: true, width: 0.12 },
        label: 'Вода утяжеляет и ослабляет грунт',
        labelAt: p(17, 9, 0.5),
        look: WATER,
      },
      {
        id: 'toe',
        label: 'Подрезка убирает опору',
        labelAt: p(2.2, 0.5, -0.3),
        arrow: { from: p(-0.5, 0.5, -0.3), to: p(3.2, 0.5, -0.3), width: 0.16 },
        look: HEAT,
      },
    ],
  }

  const gullies = [0.5, 4, 7.5, 11, 14.5]
  const erosion: Overlay = {
    id: 'erosion',
    title: 'Эрозия на голой земле',
    items: [
      ...gullies.map((x, i): OverlayItem => ({
        id: `gully-${i}`,
        label: i === 1 ? 'Промоины' : undefined,
        labelAt: p(x, -0.4, 6),
        geometry: [
          tube(
            0.13,
            p(x, -0.5, 11),
            p(x + 0.5, -0.5, 7),
            p(x - 0.3, -0.5, 3),
            p(x + 0.3, -0.5, -2),
            p(x, -0.5, -6),
          ),
        ],
        look: look('#5b4022'),
      })),
      {
        id: 'fan',
        label: 'Смытый грунт ложится внизу',
        labelAt: p(7.5, -0.2, -7.4),
        geometry: gullies.map((x): Primitive => ({
          type: 'cylinder',
          from: p(x, -0.55, -7),
          to: p(x, -0.2, -7),
          radius: 1.5,
          radiusTo: 0.3,
        })),
        look: look('#b98b54'),
      },
      ...[2.2, 9.2].map((x, i): OverlayItem => ({
        id: `flow-${i}`,
        label: i === 1 ? 'Поток набирает скорость' : undefined,
        labelAt: p(x, 0.4, 5),
        arrow: { from: p(x, 0.2, 10.5), to: p(x, 0, -5), flow: true, width: 0.12 },
        look: WET,
      })),
      {
        id: 'grass',
        label: 'Здесь корни держат почву',
        labelAt: p(20, land(4) + 0.6, 4),
        arrow: { from: p(20, land(4) + 2.4, 4), to: p(20, land(4) + 0.2, 4), width: 0.1 },
        look: GREEN,
      },
    ],
  }

  // Bars: rain, line: temperature. 100 mm = 3 m, 10 degrees = 1.5 m.
  const wettest = climate.monthlyPrecipitation.indexOf(Math.max(...climate.monthlyPrecipitation))
  const hottest = climate.monthlyTemperature.indexOf(Math.max(...climate.monthlyTemperature))
  const rainScale = Math.min(0.03, 6 / Math.max(...climate.monthlyPrecipitation))
  const heat = (t: number) => 2.4 + t * 0.15
  const year: Overlay = {
    id: 'climate-year',
    title: 'Год: осадки и температура',
    items: [
      ...climate.monthlyPrecipitation.map((mm, i): OverlayItem => ({
        id: `rain-${i}`,
        label: MONTHS[i],
        labelAt: p(i * 1.3 + 0.45, -0.75, 0),
        geometry: [box(i * 1.3, 0, 0, i * 1.3 + 0.9, Math.max(0.03, mm * rainScale), 0.9)],
        look: i === wettest ? WET : look('#60a5fa'),
      })),
      {
        id: 'temperature',
        geometry: [
          tube(0.07, ...climate.monthlyTemperature.map((t, i) => p(i * 1.3 + 0.45, heat(t), -0.3))),
          ...climate.monthlyTemperature.map((t, i): Primitive => ({
            type: 'sphere',
            center: p(i * 1.3 + 0.45, heat(t), -0.3),
            radius: 0.14,
          })),
        ],
        look: HEAT,
      },
      {
        id: 'hot',
        label: `Средняя ${number(climate.monthlyTemperature[hottest]!)} °C`,
        labelAt: p(hottest * 1.3 + 0.45, heat(climate.monthlyTemperature[hottest]!) + 0.2, -0.3),
      },
      {
        id: 'wettest',
        label: `${number(climate.monthlyPrecipitation[wettest]!, 0)} мм дождя`,
        labelAt: p(wettest * 1.3 + 0.45, climate.monthlyPrecipitation[wettest]! * rainScale + 0.1, 0),
      },
    ],
  }

  return [cycle, table, highWater, runoff, flood, landslide, erosion, year]
}
