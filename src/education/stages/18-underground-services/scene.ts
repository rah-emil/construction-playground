import type { MaterialLook } from '@/domain/catalog'
import type { OverlayItem, SceneContext, StageOverlays } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { details } from './details'

const flat = (color: string, opacity = 1): MaterialLook => ({ color, pattern: 'plain', opacity })
const WATER = flat('#2f7fb8')
const HEAT = flat('#d9541e')
const FAULT = flat('#b91c1c')
const GOOD = flat('#2e9b57')
const CUT_X = 7.4

const p = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const centimetres = (value: number) => `${Math.round(value * 100)} см`

/** Main drain under the slab, from the kitchen to the outside, as it is drawn in the model. */
export function trunkLine(model: SceneContext['model']) {
  const pipes = (model.elements.find((e) => e.id === 'sewer.under-slab')?.geometry ?? []).filter(
    (g) => g.type === 'tube',
  )
  const trunk = pipes[0]?.points
  const start = trunk?.at(-2) ?? p(6.05, -0.8, 4.4)
  const end = trunk?.at(-1) ?? p(6.05, -0.92, model.params.width + 0.6)
  /** Top of the kitchen pipe: it goes down here and bends towards the trunk. */
  const inlet = trunk?.[0] ?? p(start.x, 0.1, start.z)
  /** Tops of the short pipes that stick out of the slab. */
  const stubs = pipes.slice(1).map((pipe) => pipe.points[0]!)
  return { inlet, start, end, stubs, length: end.z - start.z, drop: start.y - end.y }
}

function topOf(geometry: Primitive[] | undefined, fallback: Vec3): Vec3 {
  const body = geometry?.find((g) => g.type === 'cylinder')
  return body ? (body.from.y > body.to.y ? body.from : body.to) : fallback
}

export const overlays: StageOverlays = ({ model }) => {
  const { width: W } = model.params
  const { inlet, start, end, stubs } = trunkLine(model)
  const x = start.x
  const toilet = stubs[0] ?? p(5.7, 0.1, 7.9)
  const drain = stubs.at(-1) ?? p(1, 0.1, 7)
  const sleeve = model.elements.find((e) => e.id === 'water.sleeve')?.geometry.find((g) => g.type === 'tube')
  const entry = sleeve?.points.at(-1) ?? p(1.4, 0.4, W - 0.45)
  const service = model.elements
    .find((e) => e.id === 'power.connection')
    ?.geometry.find((g) => g.type === 'tube')
  const wire = service?.points[Math.floor(service.points.length / 2)]
  const gravel = model.elements.find((e) => e.id === 'earth.backfill')?.geometry.find((g) => g.type === 'box')
  const ring = gravel ? gravel.center.y - gravel.size.y / 2 : -0.85
  const platform = gravel ? gravel.center.y + gravel.size.y / 2 : -0.5
  const gravelZ = gravel?.center.z ?? -0.43
  const gravelWidth = gravel?.size.z ?? 0.74
  const chamber = topOf(model.elements.find((e) => e.id === 'sewer.chamber')?.geometry, p(x, -0.3, W + 1.7))

  return [
    {
      id: 'route-names',
      title: 'Куда ведут трубы',
      items: [
        { id: 'kitchen', label: 'От кухни', labelAt: p(inlet.x, 0.2, inlet.z) },
        { id: 'toilets', label: 'Выпуски двух санузлов', labelAt: p(toilet.x, 0.2, toilet.z) },
        { id: 'technical', label: 'Слив техпомещения', labelAt: p(drain.x, 0.2, drain.z) },
        { id: 'sleeves', label: 'Гильзы: вода и запасная', labelAt: p(entry.x, 0.5, entry.z) },
        {
          id: 'out',
          label: 'К смотровому колодцу',
          labelAt: p(x, end.y + 0.4, W + 1.6),
          arrow: { from: p(x, end.y, W + 0.7), to: p(x, end.y - 0.03, W + 2.4), flow: true, width: 0.12 },
          look: flat('#8a5a2b'),
        },
      ],
    },
    {
      id: 'fall',
      title: 'Уклон трубы',
      items: [
        {
          id: 'flow',
          label: 'Сток идёт сам',
          labelAt: p(x + 0.2, start.y - 0.3, (start.z + end.z) / 2 - 1),
          arrow: {
            from: p(x + 0.2, start.y - 0.16, start.z + 0.4),
            to: p(x + 0.2, end.y - 0.16, end.z - 0.4),
            flow: true,
            width: 0.06,
          },
          look: WATER,
        },
        {
          id: 'level',
          label: 'Горизонталь для сравнения',
          labelAt: p(x + 0.2, start.y + 0.35, start.z + 1.4),
          geometry: [
            {
              type: 'cylinder',
              from: p(x + 0.2, start.y, start.z),
              to: p(x + 0.2, start.y, end.z + 0.4),
              radius: 0.016,
            },
          ],
          look: FAULT,
        },
        {
          id: 'drop',
          dimension: {
            from: p(x + 0.2, start.y, end.z + 0.25),
            to: p(x + 0.2, end.y, end.z + 0.25),
            text: `ниже на ${centimetres(start.y - end.y)}`,
          },
        },
        { id: 'kitchen', label: 'Кухня: начало', labelAt: p(inlet.x, 0.12, inlet.z) },
        { id: 'out', label: 'Выход из дома', labelAt: p(x, 0.05, W) },
      ],
    },
    {
      id: 'sleeve-detail',
      title: 'Труба в гильзе',
      items: [
        {
          id: 'settle',
          label: 'Дом немного осядет',
          labelAt: p(x + 0.5, 0.5, W - 0.25),
          arrow: { from: p(x + 0.5, 0.42, W - 0.25), to: p(x + 0.5, 0.08, W - 0.25), width: 0.07 },
          look: HEAT,
        },
        { id: 'sleeve', label: 'Гильза закреплена в бетоне', labelAt: p(x, end.y + 0.12, W - 0.45) },
        { id: 'pipe', label: 'Труба проходит с зазором', labelAt: p(x, end.y, W + 0.45) },
      ],
    },
    {
      id: 'earthing-why',
      title: 'Почему кольцо снаружи',
      items: [
        { id: 'ring', label: 'Кольцо лежит в грунте', labelAt: p(3.6, ring + 0.05, W + 0.7) },
        { id: 'lead', label: 'Вывод к будущему щиту', labelAt: p(0.75, 0.45, W + 0.1) },
        { id: 'membrane', label: 'Мембрана отделит бетон от земли', labelAt: p(3.4, -0.2, 6.6) },
        ...[1.9, 2.6, 3.3].map((dx, i): OverlayItem => ({
          id: `current-${i}`,
          label: i === 0 ? 'Ток уходит в землю' : undefined,
          labelAt: p(dx - 0.2, ring - 0.2, W + 1.3),
          arrow: {
            from: p(dx, ring + 0.1, W + 0.72),
            to: p(dx, ring - 0.04, W + 1.5),
            flow: true,
            width: 0.05,
          },
          look: FAULT,
        })),
      ],
    },
    {
      id: 'side-water',
      title: 'Вода сбоку',
      items: [
        ...[-0.32, -0.52].map((y, i): OverlayItem => ({
          id: `water-${i}`,
          label: i === 0 ? 'Влага из грунта' : undefined,
          labelAt: p(CUT_X, -0.12, -0.75),
          arrow: { from: p(CUT_X + 0.02, y, -0.75), to: p(CUT_X + 0.02, y, -0.05), flow: true, width: 0.035 },
          look: WATER,
        })),
        { id: 'coat', label: 'Гидроизоляция останавливает её', labelAt: p(CUT_X, 0.12, -0.02) },
        { id: 'steel', label: 'Сталь остаётся сухой', labelAt: p(CUT_X, -0.3, 0.3) },
        { id: 'join', label: 'Стык с мембраной под плитой', labelAt: p(CUT_X, -0.63, 0.05) },
      ],
    },
    {
      id: 'edge-heat',
      title: 'Тепло через край плиты',
      items: [
        ...[-0.08, -0.18].map((y, i): OverlayItem => ({
          id: `heat-${i}`,
          label: i === 0 ? 'Тепло идёт к холодному краю' : undefined,
          labelAt: p(CUT_X, 0.25, 0.9),
          arrow: { from: p(CUT_X + 0.02, y, 1.3), to: p(CUT_X + 0.02, y, 0.05), flow: true, width: 0.035 },
          look: HEAT,
        })),
        { id: 'xps', label: 'XPS: не мокнет и держит грунт', labelAt: p(CUT_X - 0.6, 0.02, -0.04) },
        { id: 'stone', label: 'Защищает слой от камней', labelAt: p(CUT_X, -0.5, -0.1) },
      ],
    },
    {
      id: 'backfill-layers',
      title: 'Слои засыпки',
      items: [
        // Two lifts of about 20 cm on the face of the cut.
        ...['#8a6a42', '#c9a36c'].map((color, i): OverlayItem => {
          const lift = (platform - ring) / 2
          return {
            id: `lift-${i}`,
            label: i === 0 ? 'Слой, уплотнили — следующий' : undefined,
            labelAt: p(CUT_X, ring + lift, -0.45),
            geometry: [
              {
                type: 'box',
                center: p(CUT_X + 0.01, ring + lift * (i + 0.5), gravelZ),
                size: p(0.02, lift - 0.02, gravelWidth),
              },
            ],
            look: flat(color, 0.9),
            onTop: true,
          }
        }),
        {
          id: 'plate',
          label: 'Виброплита',
          labelAt: p(CUT_X - 0.5, platform + 0.75, -0.42),
          geometry: [
            { type: 'box', center: p(CUT_X - 0.5, platform + 0.05, -0.42), size: p(0.7, 0.08, 0.45) },
            { type: 'box', center: p(CUT_X - 0.5, platform + 0.24, -0.42), size: p(0.4, 0.3, 0.32) },
            {
              type: 'cylinder',
              from: p(CUT_X - 0.75, platform + 0.2, -0.42),
              to: p(CUT_X - 1.3, platform + 0.8, -0.42),
              radius: 0.025,
            },
          ],
          look: flat('#e0a030'),
        },
        {
          id: 'away',
          label: 'Дождь — от дома',
          labelAt: p(CUT_X, platform + 0.35, -1.9),
          arrow: {
            from: p(CUT_X, platform + 0.22, -0.9),
            to: p(CUT_X, platform + 0.08, -2.5),
            flow: true,
            width: 0.05,
          },
          look: WATER,
        },
      ],
    },
    {
      id: 'connection-names',
      title: 'Три ввода',
      items: [
        { id: 'chamber', label: 'Колодец для прочистки', labelAt: p(chamber.x, chamber.y + 0.25, chamber.z) },
        { id: 'sewer', label: 'Канализация: уклон к улице', labelAt: p(x, end.y - 0.05, W + 5.2) },
        { id: 'water', label: 'Вода', labelAt: p(entry.x - 0.1, -0.9, W + 5.8) },
        ...(wire ? [{ id: 'power', label: 'Электричество: по воздуху', labelAt: wire }] : []),
      ],
    },
    {
      id: 'wrong-stub',
      title: 'Выпуск не на месте',
      items: [
        {
          id: 'now',
          label: 'Труба стоит здесь',
          labelAt: p(toilet.x, 0.45, toilet.z),
          geometry: [
            {
              type: 'cylinder',
              from: p(toilet.x, 0, toilet.z),
              to: p(toilet.x, 0.3, toilet.z),
              radius: 0.09,
            },
          ],
          look: FAULT,
        },
        {
          id: 'needed',
          label: 'А нужна здесь',
          labelAt: p(toilet.x, 0.45, toilet.z - 0.9),
          geometry: [
            {
              type: 'cylinder',
              from: p(toilet.x, 0, toilet.z - 0.9),
              to: p(toilet.x, 0.3, toilet.z - 0.9),
              radius: 0.09,
            },
          ],
          look: GOOD,
        },
      ],
    },
    {
      id: 'broken-slab',
      title: 'Вскрытая плита',
      items: [
        {
          id: 'hole',
          label: 'Вырубили плиту, сетку и мембрану',
          labelAt: p(toilet.x, 0.5, toilet.z - 0.45),
          geometry: [{ type: 'box', center: p(toilet.x, 0.012, toilet.z - 0.45), size: p(0.9, 0.02, 1.7) }],
          look: flat('#4b3a35'),
        },
        {
          id: 'rubble',
          geometry: [
            ...[
              [-0.7, 0.2],
              [0.75, -0.3],
              [-0.65, -0.9],
              [0.7, 0.5],
            ].map(([dx, dz]): Primitive => ({
              type: 'box',
              center: p(toilet.x + dx!, 0.09, toilet.z - 0.45 + dz!),
              size: p(0.28, 0.17, 0.22),
              rotY: dx! * 40,
            })),
          ],
          look: flat('#9aa1a8'),
        },
      ],
    },
    ...details,
  ]
}
