import type { Experiment, SceneContext } from '@/domain/education'
import type { SoilType } from '@/domain/environment'
import { box, num, plain } from './shared/helpers'
import { framePeriod, GROUND_TYPES, groundTypeOf, spectralAcceleration } from './shared/seismic'

/** Height of the comparison building, m: eight storeys. */
const TOWER = 25
/** Height of a bar for 1 g, m. */
const SCALE = 14

const groundOf = ({ environment }: SceneContext) => groundTypeOf(environment.soil.id)
const low = (context: SceneContext) =>
  spectralAcceleration(framePeriod(context.model.params.storeyHeight), groundOf(context))
const tall = (context: SceneContext) => spectralAcceleration(framePeriod(TOWER), groundOf(context))

const experiment: Experiment = {
  id: 'ground-shaking',
  title: 'Один толчок, разный грунт',
  question: 'Чей ответ изменится сильнее, если под домом другой грунт: наш низкий или восьмиэтажный сосед?',
  stageIds: ['11-seismic-design', '06-geology-geotechnics'],
  baseline: 'Зона 3, ускорение скалы 0,25 g. Дома прежние, меняется только грунт под ними.',
  parameterLabel: 'Тип грунта',
  control: {
    type: 'options',
    options: [
      { value: 'rock', label: 'A: скала' },
      { value: 'gravel', label: 'B: плотный гравий' },
      { value: 'sand', label: 'C: песок средней плотности' },
      { value: 'soft-saturated', label: 'D: рыхлый или мягкий' },
    ],
    initial: 'soft-saturated',
  },
  apply: (state, value) => ({
    ...state,
    environment: { ...state.environment, soilId: value as SoilType },
  }),
  view: {
    at: 'empty-plot',
    layers: [],
    camera: { target: { x: 11, y: 11, z: 0 }, alpha: -Math.PI / 2 + 0.15, beta: 1.42, radius: 48 },
    overlays: ['shaking'],
  },
  overlays: (context) => {
    const { length, storeyHeight } = context.model.params
    const ground = groundOf(context)
    const bars = [
      { id: 'low', x: -3, value: low(context) },
      { id: 'tall', x: 26, value: tall(context) },
    ]
    return [
      {
        id: 'shaking',
        title: `Грунт типа ${ground}: ответ двух домов`,
        items: [
          {
            id: 'ground',
            label: `Грунт типа ${ground}`,
            labelAt: { x: 8.5, y: -1, z: -4 },
            geometry: [box({ x: 11, y: -1, z: 0 }, 34, 2, 8)],
            look: plain(context.environment.soil.layers.at(-1)!.color),
          },
          {
            id: 'house',
            label: 'Наш дом',
            labelAt: { x: length / 2 - 1, y: storeyHeight + 0.6, z: 0 },
            geometry: [box({ x: length / 2 - 1, y: storeyHeight / 2, z: 0 }, length - 3, storeyHeight, 6)],
            look: plain('#d8cdb8'),
          },
          {
            id: 'tower',
            label: 'Восемь этажей',
            labelAt: { x: 19.5, y: TOWER + 0.8, z: 0 },
            geometry: Array.from({ length: 8 }, (_, i) =>
              box({ x: 19.5, y: (TOWER / 8) * (i + 0.5), z: 0 }, 7, TOWER / 8 - 0.25, 6),
            ),
            look: plain('#b9c4cf'),
          },
          ...bars.map(({ id, x, value }) => ({
            id: `bar-${id}`,
            label: `${num(value, 2)} g`,
            labelAt: { x, y: value * SCALE + 0.8, z: 0 },
            geometry: [box({ x, y: (value * SCALE) / 2, z: 0 }, 1.6, value * SCALE, 1.6)],
            look: plain('#c0392b'),
          })),
        ],
      },
    ]
  },
  metrics: [
    {
      label: 'Коэффициент грунта S',
      unit: '×',
      digits: 2,
      formula: 'таблица 3.2 кипрского приложения, спектр типа 1',
      value: (context) => GROUND_TYPES[groundOf(context)].s,
    },
    {
      label: 'Ускорение земли у поверхности',
      unit: 'g',
      digits: 2,
      formula: '0,25 × S',
      value: (context) => 0.25 * GROUND_TYPES[groundOf(context)].s,
    },
    {
      label: 'Ответ нашего дома',
      unit: 'g',
      digits: 2,
      formula: 'упругий спектр при периоде 0,075 × высота^0,75',
      value: low,
    },
    {
      label: 'Ответ дома 25 м',
      unit: 'g',
      digits: 2,
      formula: 'упругий спектр при периоде 0,075 × 25^0,75 ≈ 0,84 с',
      value: tall,
    },
  ],
  explain: (before, after) => {
    const [from, to] = [groundOf(before), groundOf(after)]
    if (from === to) return `Тип грунта прежний: ${to}. Выберите другой и сравните два красных столбика.`
    const [house, tower] = [low(after) - low(before), tall(after) - tall(before)]
    const softer = GROUND_TYPES[to].tc > GROUND_TYPES[from].tc
    return (
      `Грунт ${from} сменился на ${to}. Ответ нашего дома: ${num(low(before), 2)} → ${num(low(after), 2)} g, ` +
      `ответ восьмиэтажного: ${num(tall(before), 2)} → ${num(tall(after), 2)} g. ` +
      `Сильнее изменилось ускорение ${Math.abs(tower) > Math.abs(house) ? 'высокого' : 'низкого'} дома. ` +
      (softer
        ? 'Новый грунт качается медленнее, ближе к ритму высокого дома. Низкий жёсткий дом отвечает быстро, и для него важнее коэффициент S. '
        : 'Новый грунт качается быстрее, дальше от ритма высокого дома. Для низкого жёсткого дома важнее коэффициент S. ') +
      'Столбики показывают ускорение. Насколько дом сдвинется и что повредится, считают отдельно.'
    )
  },
  limits:
    'Это упругий ответ. В расчёте дома его уменьшают с учётом пластичности. Период взят по приближённой формуле для каркаса без стен. Тип грунта назначает геотехник по скважинам, а не по названию.',
}

export default experiment
