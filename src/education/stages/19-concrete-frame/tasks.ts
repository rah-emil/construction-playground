import type { StageTask, StageView } from '@/domain/education'

const text = (value: number, digits = 1) => value.toFixed(digits).replace('.', ',')
const SIDE = 0.3

const BASE: StageView = {
  at: { operation: 'frame.column-strip' },
  layers: ['foundation', 'frame'],
  camera: { target: { x: 5.05, y: 0.5, z: 0.1 }, alpha: -1.35, beta: 1.3, radius: 2.8 },
}

export const tasks: StageTask[] = [
  {
    type: 'calculation',
    id: 'columns-volume',
    title: 'Хватит ли одного миксера на колонны?',
    intro:
      'Сосчитайте бетон на все колонны: площадь сечения умножьте на высоту до балки и на количество. Округлите до десятых.',
    givens: ({ model }) => [
      {
        label: 'Количество колонн',
        value: model.elements.filter((e) => e.id.startsWith('column.')).length,
        unit: 'шт',
      },
      { label: 'Сторона квадратного сечения', value: SIDE, unit: 'м' },
      {
        label: 'Высота от плиты до балки',
        value: Number((model.params.storeyHeight - 0.5).toFixed(2)),
        unit: 'м',
      },
    ],
    answer: ({ model }) => {
      const count = model.elements.filter((e) => e.id.startsWith('column.')).length
      const height = Number((model.params.storeyHeight - 0.5).toFixed(2))
      const volume = count * SIDE * SIDE * height
      return {
        value: volume,
        unit: 'м³',
        tolerance: 0.1,
        solution: `${count} × 0,3 × 0,3 × ${text(height, 2)} = ${text(volume, 2)} м³. Весь ряд колонн — это очень мало бетона, но много форм, стали и ручной работы. Поэтому кубометр в колонне обходится дороже кубометра в плите.`,
      }
    },
    limits: 'Без запаса на остаток в шланге и потери.',
  },
  {
    type: 'parameter',
    id: 'free-span',
    title: 'Пролёт без колонны',
    intro:
      'Хочется гостиную с пролётом не меньше 7 м. Прогиб не должен стать больше, чем у балки 5 м высотой 0,5 м, а сама балка не выше 0,8 м, иначе пострадает потолок. Подберите размеры.',
    controls: [
      { id: 'span', label: 'Пролёт', unit: 'м', min: 4, max: 9, step: 0.5, initial: 5 },
      { id: 'height', label: 'Высота балки', unit: 'м', min: 0.4, max: 1, step: 0.05, initial: 0.5 },
    ],
    compute: ({ span = 5, height = 0.5 }) => {
      const deflection = (span / 5) ** 4 * (0.5 / height) ** 3
      const moment = (span / 5) ** 2
      const solved = span >= 7 && deflection <= 1 && height <= 0.8001
      return {
        outputs: [
          {
            label: 'Прогиб по сравнению с образцом',
            value: deflection,
            unit: '×',
            digits: 2,
            formula: '(пролёт / 5)⁴ × (0,5 / высота)³',
          },
          {
            label: 'Изгиб по сравнению с образцом',
            value: moment,
            unit: '×',
            digits: 2,
            formula: '(пролёт / 5)²',
          },
          {
            label: 'Бетон на метр балки',
            value: 0.3 * height,
            unit: 'м³',
            digits: 2,
            formula: '0,3 × высота',
          },
        ],
        solved,
        feedback: solved
          ? 'Готово, но посмотрите на цену: балка почти на треть метра ниже потолка, а стали нужно намного больше. Пролёт — самое дорогое слово в планировке.'
          : span < 7
            ? 'Комната ещё мала. Увеличьте пролёт и посмотрите, как быстро растёт прогиб.'
            : height > 0.8001
              ? deflection > 1
                ? 'Балка выше 0,8 м, а прогиб всё равно больше, чем у образца. Уменьшите пролёт.'
                : 'Прогиб не больше, чем у образца, но балка выше 0,8 м: потолок станет ниже.'
              : span > 7
                ? 'Балка слишком гибкая. Для такого пролёта не хватит и высоты 0,8 м. Уменьшите пролёт.'
                : 'Балка слишком гибкая. Попробуйте добавить всего 5 сантиметров высоты и сравните.',
      }
    },
    view: {
      at: { operation: 'frame.beam-rebar' },
      layers: ['frame', 'rebar'],
      camera: { target: { x: 7.5, y: 2.2, z: 0 }, alpha: -Math.PI / 2 + 0.25, beta: 1.36, radius: 20 },
      overlays: ['tension-zones'],
    },
    limits:
      'Сравнение для одинаковой нагрузки на метр и упругой балки. Трещины, ползучесть, собственный вес и землетрясение не учтены. Размеры назначает конструктор.',
  },
  {
    type: 'choice',
    id: 'honeycomb',
    title: 'После распалубки у колонны видны камни',
    intro:
      'Щиты сняли, и у основания колонны открылась раковина: щебень без раствора, глубина неизвестна. Бригадир уже мешает штукатурку. Ваше решение?',
    options: [
      {
        id: 'plaster',
        label: 'Замазать раствором, пока поверхность ещё свежая',
        verdict: 'bad',
        explanation:
          'Дефект исчезнет только из вида. Внутри останутся пустоты, а сталь лишится защиты там, где изгиб и нагрузка наибольшие.',
        view: { ...BASE, overlays: ['plastered'] },
      },
      {
        id: 'engineer',
        label: 'Остановить работы и позвать конструктора',
        verdict: 'good',
        explanation:
          'Слабый бетон вскрывают до плотного, смотрят, видна ли арматура, и выбирают состав и способ ремонта. Мелкий дефект чинят за день, но решает не штукатур.',
        view: { ...BASE, overlays: ['honeycomb', 'repair-zone'] },
      },
      {
        id: 'demolish',
        label: 'Сразу снести колонну и сделать новую',
        verdict: 'bad',
        explanation:
          'Без обследования сносить нельзя: колонна может уже что-то держать, а при сломе легко повредить выпуски из плиты. Иногда её и правда меняют, но это решает конструктор после осмотра. Он же даёт порядок разборки.',
        view: { ...BASE, overlays: ['honeycomb'] },
      },
    ],
    limits: 'По картинке нельзя определить глубину раковины и остаточную прочность колонны.',
  },
]
