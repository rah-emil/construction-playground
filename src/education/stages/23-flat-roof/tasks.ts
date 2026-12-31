import type { SceneContext, StageTask, StageView } from '@/domain/education'

const text = (value: number, digits = 1) => value.toFixed(digits).replace('.', ',')
const SAG = 20
const rain = ({ model, environment }: SceneContext) => {
  const depth = environment.climate.monthlyPrecipitation[0] ?? 0
  return { depth, area: model.metrics.roofArea, litres: depth * model.metrics.roofArea }
}
const WET_VIEW: StageView = {
  at: { operation: 'roof.insulation' },
  layers: ['foundation', 'frame', 'slab', 'walls', 'roof', 'insulation', 'waterproofing'],
  camera: { target: { x: 7.5, y: 3.4, z: 4.8 }, alpha: -1.2, beta: 0.95, radius: 22 },
}

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'real-fall',
    title: 'Уклон, который останется после прогиба',
    intro: `Плита со временем прогибается. Возьмём учебный прогиб ${SAG} мм между высокой точкой и воронкой. Добейтесь, чтобы после него осталось не меньше 1,25 %, а стяжка в толстом месте не превысила 16 см.`,
    controls: [
      { id: 'slope', label: 'Уклон по проекту', unit: '%', min: 0.5, max: 3, step: 0.25, initial: 1 },
      { id: 'distance', label: 'Путь воды до воронки', unit: 'м', min: 3, max: 9, step: 1, initial: 8 },
    ],
    compute: ({ slope = 1, distance = 8 }) => {
      const rest = slope - (SAG / 1000 / distance) * 100
      const thick = 3 + slope * distance
      const solved = rest >= 1.25 && thick <= 16
      return {
        outputs: [
          {
            label: 'Уклон после прогиба',
            value: rest,
            unit: '%',
            digits: 2,
            formula: 'уклон − прогиб ÷ путь × 100',
          },
          {
            label: 'Стяжка в высокой точке',
            value: thick,
            unit: 'см',
            digits: 1,
            formula: '3 см + уклон × путь',
          },
        ],
        solved,
        feedback: solved
          ? 'Готово. Вода уйдёт и после прогиба, а плита не несёт лишнюю стяжку.'
          : rest < 1.25
            ? 'После прогиба почти плоско, появятся лужи. Увеличьте уклон.'
            : 'Уклон хорош, но стяжка слишком толстая и тяжёлая. Сократите путь: поставьте больше воронок или уменьшите уклон.',
      }
    },
    view: {
      at: { operation: 'roof.falls' },
      layers: ['frame', 'slab', 'walls', 'roof'],
      highlight: ['roof.drains'],
      camera: { target: { x: 7.5, y: 3.3, z: 4.8 }, alpha: -1.4, beta: 0.72, radius: 22 },
      overlays: ['water-flow'],
    },
    limits:
      'Порог 1,25 % (1:80) взят из британского руководства. Прогиб, 16 см и линейная формула учебные: прогиб считает конструктор.',
  },
  {
    type: 'order',
    id: 'warm-roof',
    title: 'Соберите тёплую кровлю',
    intro: 'Расставьте слои снизу вверх, от плиты к небу.',
    items: [
      { id: 'slab', label: 'Железобетонная плита', why: 'Несёт все слои и остаётся в тепле.' },
      { id: 'screed', label: 'Стяжка с уклоном', why: 'Задаёт путь воды для всех слоёв сверху.' },
      { id: 'vapour', label: 'Пароизоляция', why: 'Останавливает влажный воздух до холодной зоны.' },
      { id: 'insulation', label: 'Утеплитель', why: 'Лежит между паром снизу и дождём сверху.' },
      {
        id: 'membrane',
        label: 'Гидроизоляционный ковёр',
        why: 'Закрывает утеплитель от дождя и поднимается на парапет.',
      },
      { id: 'textile', label: 'Геотекстиль', why: 'Не даёт камням продавить ковёр.' },
      { id: 'gravel', label: 'Гравий', why: 'Защищает от солнца и прижимает слои к плите.' },
    ],
    limits: 'В инверсионной кровле порядок другой: ковёр лежит под утеплителем.',
  },
  {
    type: 'calculation',
    id: 'january-rain',
    title: 'Сколько воды примет крыша в январе?',
    intro:
      'Один миллиметр дождя на квадратный метр равен одному литру. Посчитайте, сколько литров уйдёт через воронки за средний январь.',
    givens: (context) => {
      const { depth, area } = rain(context)
      return [
        { label: 'Осадки в январе для выбранного климата', value: depth, unit: 'мм' },
        { label: 'Площадь крыши', value: Number(area.toFixed(1)), unit: 'м²' },
      ]
    },
    answer: (context) => {
      const { depth, area, litres } = rain(context)
      return {
        value: litres,
        unit: 'л',
        tolerance: Math.max(20, litres * 0.01),
        solution: `${depth} × ${text(area)} = ${text(litres, 0)} л, или ${text(litres / 1000)} м³. Это месячная сумма. Диаметр труб подбирают по самому сильному короткому ливню.`,
      }
    },
    limits: 'Испарение и вода, оставшаяся в гравии, не учтены.',
  },
  {
    type: 'choice',
    id: 'wet-boards',
    title: 'Ночью прошёл дождь',
    intro:
      'Минеральная вата уже лежала на пароизоляции, ковра ещё не было. Утром плиты тяжёлые. Кровельщики готовы варить ковёр. Ваше решение?',
    options: [
      {
        id: 'cover',
        label: 'Закрыть ковром: летом всё высохнет',
        verdict: 'bad',
        explanation:
          'Снизу пароизоляция, сверху ковёр. Воде некуда деться. Она ухудшит утепление, а на солнце давление пара вздует ковёр пузырями.',
        view: { ...WET_VIEW, at: { operation: 'roof.membrane' } },
      },
      {
        id: 'remove',
        label: 'Снять мокрые плиты, высушить основание и заменить их',
        verdict: 'good',
        explanation:
          'Замена видна в смете один раз. Дальше укладывайте столько, сколько успеете закрыть до вечера.',
        view: { ...WET_VIEW, at: { operation: 'roof.vapour' } },
      },
      {
        id: 'wait',
        label: 'Подождать два солнечных дня и измерить влажность',
        verdict: 'acceptable',
        explanation:
          'Годится только при измерении внутри плит и у основания. Сверху вата высохнет быстро, а внизу вода останется на плёнке.',
        view: WET_VIEW,
      },
    ],
    limits:
      'Можно ли сохранить материал, решают производитель и технадзор после измерений. На модели лежит XPS: он почти не впитывает воду, в задаче речь о вате.',
  },
]
