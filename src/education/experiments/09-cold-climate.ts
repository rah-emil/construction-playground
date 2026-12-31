import { adjustmentsFor, CLIMATES, resolveEnvironment } from '@/environment'
import type { Experiment } from '@/domain/education'
import { box, GROUND, num, plain, skinOf, wallU, withParams } from './shared/helpers'

const CUT = 9.3
/** Indoor temperature of the example, °C. */
const INSIDE = 20
const coldest = (minimum: number) => Math.max(0, INSIDE - minimum)

const experiment: Experiment = {
  id: 'cold-climate',
  title: 'Перевезём дом туда, где зима',
  question: 'Что придётся изменить в кипрском доме, если на улице −35 °C?',
  stageIds: ['02-building-physics', '07-water-climate-hazards', '32-facade'],
  baseline:
    'План дома прежний. Меняется климат, а утеплитель становится не тоньше учебного минимума для этого места.',
  parameterLabel: 'Климат участка',
  control: {
    type: 'options',
    options: CLIMATES.map((climate) => ({ value: climate.id, label: climate.name.ru })),
    initial: 'cold-continental',
  },
  apply: (state, value) => {
    const environment = { ...state.environment, climateId: String(value) }
    const minimum = adjustmentsFor(resolveEnvironment(environment))
    const { params } = state
    return {
      ...withParams(state, {
        facade: 'etics',
        wallInsulationThickness: Math.max(params.wallInsulationThickness, minimum.wallInsulationMin),
        roofInsulationThickness: Math.max(params.roofInsulationThickness, minimum.roofInsulationMin),
      }),
      environment,
    }
  },
  view: {
    at: { operation: 'fac.finish' },
    layers: [
      'terrain',
      'foundation',
      'walls',
      'frame',
      'insulation',
      'facade',
      'finishes',
      'slab',
      'roof',
      'waterproofing',
    ],
    section: { axis: 'x', position: CUT },
    camera: { target: { x: CUT, y: 0.9, z: 0 }, alpha: -0.2, beta: 1.3, radius: 10.5 },
  },
  overlays: ({ model, environment }) => {
    const { climate } = environment
    const frost = climate.frostDepth
    const skin = skinOf(model.params)
    const roofTop = model.params.storeyHeight
    const items = [
      {
        id: 'outside',
        label: `Самый холодный день: ${num(climate.minTemperature, 0)} °C`,
        labelAt: { x: CUT + 0.05, y: 2.2, z: -skin - 1.1 },
      },
      {
        id: 'wall-insulation',
        dimension: {
          from: { x: CUT + 0.03, y: 1.6, z: 0 },
          to: { x: CUT + 0.03, y: 1.6, z: -model.params.wallInsulationThickness },
        },
      },
      {
        id: 'roof-insulation',
        label: `Утеплитель крыши: ${num(model.params.roofInsulationThickness * 100, 0)} см`,
        labelAt: { x: CUT + 0.05, y: roofTop + 0.1 + model.params.roofInsulationThickness, z: 2.6 },
      },
    ]
    return [
      {
        id: 'cold',
        title: 'Мороз и утеплитель на разрезе',
        items:
          frost > 0
            ? [
                ...items,
                {
                  id: 'frost',
                  label: `Земля промерзает на ${num(frost)} м`,
                  labelAt: { x: CUT + 0.05, y: GROUND - frost, z: -1.5 },
                  geometry: [box({ x: CUT - 0.04, y: GROUND - frost / 2, z: -2.2 }, 0.03, frost, 4.2)],
                  look: plain('#9ed2f0', 0.75),
                },
              ]
            : items,
      },
    ]
  },
  metrics: [
    {
      label: 'Самая низкая температура',
      unit: '°C',
      digits: 0,
      formula: 'из профиля климата',
      value: ({ environment }) => environment.climate.minTemperature,
    },
    {
      label: 'Глубина промерзания',
      unit: 'm',
      digits: 2,
      formula: 'из профиля климата',
      value: ({ environment }) => environment.climate.frostDepth,
    },
    {
      label: 'Утеплитель стен',
      unit: 'm',
      digits: 2,
      formula: 'не тоньше: 0,04 + 0,0035 × (5 − t мин.) + добавка за жару',
      value: ({ model }) => model.params.wallInsulationThickness,
    },
    {
      label: 'Утеплитель крыши',
      unit: 'm',
      digits: 2,
      formula: 'не тоньше: 0,06 + 0,005 × (5 − t мин.) + добавка за жару и солнце',
      value: ({ model }) => model.params.roofInsulationThickness,
    },
    {
      label: 'Потери 1 м² стены в самый холодный день',
      unit: 'Вт/м²',
      digits: 1,
      formula: 'q = U × (20 − t мин.)',
      value: ({ model, environment }) => wallU(model.params) * coldest(environment.climate.minTemperature),
    },
  ],
  explain: (before, after) => {
    const a = before.environment.climate
    const b = after.environment.climate
    if (a.id === b.id) return 'Климат тот же. Выберите другой, например холодный континентальный.'
    const colder = b.minTemperature < a.minTemperature
    return (
      `${colder ? 'Зима стала холоднее' : 'Зима стала мягче или осталась прежней'}: ${num(a.minTemperature, 0)} → ${num(b.minTemperature, 0)} °C. ` +
      'Поток тепла пропорционален разнице температур. Когда разница растёт, стену приходится утеплять сильнее, чтобы потери не выросли во столько же раз. ' +
      (b.frostDepth > 0
        ? `Вторая перемена спрятана в земле: она промерзает на ${num(b.frostDepth)} м. Влажный пылеватый грунт при замерзании поднимается, поэтому подошву, трубы и колодцы опускают ниже или защищают утеплителем. `
        : 'Земля здесь не промерзает, и морозное пучение проекту не угрожает. ') +
      'Обогрев, окна и кровля тоже будут другими.'
    )
  },
  limits:
    'Минимумы утеплителя — учебные формулы, не норма страны. Модель не меняет окна, отопление и снеговую нагрузку. Плитный фундамент в холодном климате требует отдельного решения против пучения.',
}

export default experiment
