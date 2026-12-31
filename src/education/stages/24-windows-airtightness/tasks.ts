import type { SceneContext, StageTask, StageView } from '@/domain/education'

const text = (value: number, digits = 1) => value.toFixed(digits).replace('.', ',')
const FAN = 1200

/** Glass of the two south openings of the living room, without frames: panes are the thin tall boxes. */
const southGlass = ({ model }: SceneContext) =>
  model.elements
    .filter((e) => e.id === 'window.living-terrace' || e.id === 'window.dining-terrace')
    .flatMap((e) => e.geometry)
    .reduce(
      (sum, b) => sum + (b.type === 'box' && b.size.z < 0.03 && b.size.y > 1 ? b.size.x * b.size.y : 0),
      0,
    )

const SILL_VIEW: StageView = {
  at: { operation: 'windows.sealing' },
  layers: ['walls', 'openings'],
  section: { axis: 'z', position: 2.48 },
  camera: { target: { x: 0.08, y: 1.1, z: 2.48 }, alpha: 1.5, beta: 1.32, radius: 1.8 },
}

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'solar-gain',
    title: 'Стекло как обогреватель',
    intro:
      'Два южных проёма гостиной занимают около 13 м², из них примерно 11 м² стекло, остальное рамы. На стекло падает учебный поток 500 Вт/м². Сохраните ширину окон не меньше 0,9 от проекта и снизьте нагрев до 1500 Вт, как у одного бытового обогревателя.',
    controls: [
      { id: 'scale', label: 'Ширина окон', unit: '×', min: 0.6, max: 1.5, step: 0.1, initial: 1 },
      {
        id: 'g',
        label: 'Солнечный фактор стекла g',
        unit: '',
        min: 0.25,
        max: 0.7,
        step: 0.05,
        initial: 0.6,
      },
      { id: 'shade', label: 'Наружная тень закрывает', unit: '%', min: 0, max: 90, step: 10, initial: 0 },
    ],
    compute: ({ scale = 1, g = 0.6, shade = 0 }, context) => {
      const area = southGlass(context)
      const power = area * g * (1 - shade / 100) * 500
      const solved = power <= 1500 && scale >= 0.9
      return {
        outputs: [
          {
            label: 'Площадь стекла',
            value: area,
            unit: 'м²',
            digits: 1,
            formula: 'проёмы модели без рам и порогов',
          },
          {
            label: 'Тепло от солнца',
            value: power,
            unit: 'Вт',
            digits: 0,
            formula: 'площадь × g × (1 − тень) × 500',
          },
        ],
        solved,
        feedback: solved
          ? shade > 0
            ? 'Готово. Вид из окна сохранён, а лишнее тепло осталось снаружи.'
            : 'Цель достигнута одним стеклом. Но зимой оно тоже не пустит солнце, а наружную тень можно убрать.'
          : power > 1500
            ? 'Комната всё ещё получает слишком много тепла. Сильнее всего помогает наружная тень.'
            : 'Тепла мало, но окна стали узкими. Верните ширину и работайте со стеклом и тенью.',
      }
    },
    toParams: ({ scale = 1 }) => ({ windowScale: scale }),
    view: {
      at: { operation: 'windows.doors' },
      layers: ['terrain', 'soil', 'earthworks', 'foundation', 'frame', 'slab', 'walls', 'openings', 'roof'],
      highlight: ['window.living-terrace', 'window.dining-terrace'],
      camera: { target: { x: 6.8, y: 1.6, z: 0 }, alpha: -1.4, beta: 1.32, radius: 19 },
    },
    limits:
      'Поток 500 Вт/м² и предел 1500 Вт учебные. Окно не станет шире, чем позволяют колонны. Реальный расчёт идёт по часам и учитывает рассеянный свет.',
  },
  {
    type: 'calculation',
    id: 'n50',
    title: 'Прочитайте результат теста',
    intro: `Вентилятор держит разницу давления 50 Па и для этого вытягивает ${FAN} м³ воздуха в час. Число n50 показывает, сколько раз за час сменился бы весь воздух. Найдите его.`,
    givens: ({ model }) => [
      { label: 'Поток вентилятора', value: FAN, unit: 'м³/ч' },
      { label: 'Объём дома из модели', value: Number(model.metrics.volume.toFixed(0)), unit: 'м³' },
    ],
    answer: ({ model }) => {
      const value = FAN / model.metrics.volume
      return {
        value,
        unit: '1/ч',
        tolerance: 0.1,
        solution: `${FAN} ÷ ${text(model.metrics.volume, 0)} = ${text(value, 2)} раза в час при 50 Па. В обычный день давление намного меньше, поэтому и обмен меньше.`,
      }
    },
    limits:
      'Для настоящего теста внутренний объём считают по правилам метода испытания. Поток в задаче придуман.',
  },
  {
    type: 'choice',
    id: 'sill-sealant',
    title: 'Монтажник хочет «всё загерметизировать»',
    intro:
      'Под окном уложен поддон для воды. Монтажник предлагает закрыть снаружи и нижний шов сплошным герметиком. Как закончить низ?',
    options: [
      {
        id: 'all',
        label: 'Да, четыре стороны снаружи сплошным швом',
        verdict: 'bad',
        explanation:
          'Любой герметик однажды треснет. Вода попадёт на поддон, но не сможет выйти и пойдёт в стену.',
        view: { ...SILL_VIEW, overlays: ['sill-water'] },
      },
      {
        id: 'none',
        label: 'Низ не герметизировать ни снаружи, ни внутри',
        verdict: 'bad',
        explanation:
          'Воде будет хорошо, но под рамой останется сквозная щель. Через неё пойдут воздух, пыль, шум и муравьи.',
        view: SILL_VIEW,
      },
      {
        id: 'inside',
        label: 'Внутри закрыть сплошь, снаружи внизу оставить выход',
        verdict: 'good',
        explanation:
          'Внутренний шов держит воздух. Наружный выход выпускает случайную воду. Каждая сторона делает свою работу.',
        view: {
          ...SILL_VIEW,
          overlays: ['sill-water'],
          camera: { target: { x: 0.08, y: 1.13, z: 2.48 }, alpha: 1.5, beta: 1.35, radius: 1.3 },
        },
      },
    ],
    limits: 'Форму выхода воды задаёт узел оконной системы и фасада.',
  },
]
