import type { StageTask, StageView } from '@/domain/education'

const CONCEPT_VIEW: StageView = {
  at: { operation: 'fnd.strip' },
  layers: ['foundation', 'rebar', 'earthworks', 'soil'],
  ghost: ['soil'],
  camera: { target: { x: 7.5, y: -1.2, z: 4.8 }, alpha: -0.9, beta: 1.2, radius: 24 },
}

export const tasks: StageTask[] = [
  {
    type: 'choice',
    id: 'weak-corner',
    title: 'Под одним углом нашли насыпь',
    intro:
      'Котлован открыт. Под северо-восточным углом вместо плотного грунта старая рыхлая насыпь. Бригада ждёт, миксеры заказаны на завтра. Что сделать?',
    options: [
      {
        id: 'stop',
        label: 'Остановить работы и вызвать геотехника и конструктора',
        verdict: 'good',
        explanation:
          'Проект рассчитан на другой грунт. Специалисты решат, чем заменить насыпь, усилить ли основание или изменить фундамент. Перенос миксеров стоит на порядки меньше, чем трещины в готовом доме.',
        view: {
          at: { operation: 'earth.drainage' },
          layers: ['terrain', 'soil', 'earthworks', 'water'],
          section: { axis: 'x', position: 12 },
          camera: { target: { x: 12, y: -1.5, z: 5 }, alpha: -0.2, beta: 1.25, radius: 20 },
        },
      },
      {
        id: 'more-gravel',
        label: 'Насыпать под этот угол побольше щебня и продолжать',
        verdict: 'bad',
        explanation:
          'Щебень тоже весит и давит на ту же рыхлую насыпь. Угол всё равно просядет сильнее остальных. На схеме красная линия показывает такой перекос, он преувеличен.',
        view: { ...CONCEPT_VIEW, overlays: ['settlement'] },
      },
      {
        id: 'more-steel',
        label: 'Добавить арматуры в этот угол: сталь удержит',
        verdict: 'bad',
        explanation:
          'Арматура помогает плите изгибаться без обрушения, но грунт не становится твёрже. К тому же без расчёта неизвестно, сколько стали и где нужно.',
        view: { ...CONCEPT_VIEW, highlight: ['rebar.*'], overlays: ['settlement'] },
      },
    ],
    limits: 'Схема качественная: сцена не считает осадку.',
  },
  {
    type: 'order',
    id: 'layers-order',
    title: 'Соберите фундамент по порядку',
    intro: 'Расставьте операции так, чтобы ни одну не пришлось переделывать.',
    items: [
      { id: 'accept', label: 'Осмотр дна выемки', why: 'После щебня грунт уже не увидеть.' },
      { id: 'gravel', label: 'Щебень с уплотнением', why: 'Даёт ровное дно и разрывает капилляры.' },
      { id: 'pipes', label: 'Трубы и заземлитель под плитой', why: 'Их закроет подготовка и сама плита.' },
      { id: 'blinding', label: 'Бетонная подготовка', why: 'Твёрдая поверхность для мембраны и фиксаторов.' },
      { id: 'membrane', label: 'Мембрана', why: 'Должна оказаться под всем бетоном плиты.' },
      { id: 'formwork', label: 'Опалубка по контуру', why: 'Задаёт край и верх плиты.' },
      {
        id: 'rebar',
        label: 'Арматура, фиксаторы, выпуски',
        why: 'Ставят внутрь готовой формы и принимают до бетона.',
      },
      { id: 'pour', label: 'Бетон и вибрирование', why: 'Закрывает всё предыдущее навсегда.' },
      { id: 'cure', label: 'Влажный уход', why: 'Начинается сразу после отделки поверхности.' },
    ],
  },
  {
    type: 'calculation',
    id: 'slab-volume',
    title: 'Сколько бетона заказать для плиты?',
    intro:
      'Посчитайте геометрический объём плиты без рёбер: длина × ширина × толщина. Затем добавьте 5 % на потери. Ответ дайте в кубометрах.',
    givens: ({ model }) => [
      { label: 'Длина плиты', value: model.params.length, unit: 'м' },
      { label: 'Ширина плиты', value: model.params.width, unit: 'м' },
      { label: 'Толщина плиты (учебная)', value: 0.25, unit: 'м' },
      { label: 'Запас на потери', value: 5, unit: '%' },
    ],
    answer: ({ model }) => {
      const { length, width } = model.params
      const net = length * width * 0.25
      const total = net * 1.05
      const text = (value: number) => value.toFixed(1).replace('.', ',')
      return {
        value: total,
        unit: 'м³',
        tolerance: 0.5,
        solution: `${text(length)} × ${text(width)} × 0,25 = ${text(net)} м³. С запасом 5 %: ${text(total)} м³. Рёбра под плитой считаются отдельно, они видны в смете этапа.`,
      }
    },
    limits: 'Настоящий заказ делают по проекту, а запас согласуют с бетонным заводом и прорабом.',
  },
  {
    type: 'parameter',
    id: 'contact-pressure',
    title: 'Лыжи для дома: площадь и давление',
    intro:
      'Учебная нагрузка на одну колонну задана ползунком. Подберите сторону квадратной подушки так, чтобы среднее давление на грунт стало не больше 150 кПа, но бетона ушло не больше 1,1 м³.',
    controls: [
      { id: 'load', label: 'Нагрузка на колонну', unit: 'кН', min: 200, max: 400, step: 50, initial: 300 },
      { id: 'side', label: 'Сторона подушки', unit: 'м', min: 0.8, max: 2.4, step: 0.05, initial: 0.9 },
    ],
    compute: ({ load = 300, side = 0.9 }) => {
      const area = side * side
      const pressure = load / area
      const concrete = area * 0.4
      const solved = pressure <= 150 && concrete <= 1.1
      return {
        outputs: [
          { label: 'Площадь подушки', value: area, unit: 'м²', digits: 2, formula: 'сторона × сторона' },
          {
            label: 'Среднее давление',
            value: pressure,
            unit: 'кПа',
            digits: 0,
            formula: 'нагрузка ÷ площадь',
          },
          { label: 'Бетон', value: concrete, unit: 'м³', digits: 2, formula: 'площадь × 0,4 м' },
        ],
        solved,
        feedback: solved
          ? 'Готово: давление ниже учебного предела, бетона немного. Сторона входит в площадь в квадрате, поэтому небольшое увеличение подушки сильно снижает давление.'
          : pressure > 150
            ? 'Давление выше учебного предела. Увеличьте подушку: нагрузка та же, площадь больше.'
            : 'Давление подходит, но бетона много. Подушку можно уменьшить или снизить нагрузку.',
      }
    },
    view: {
      at: { operation: 'fnd.strip' },
      params: { foundation: 'pad' },
      layers: ['foundation', 'rebar', 'soil'],
      ghost: ['soil'],
      camera: { target: { x: 5, y: -1, z: 1 }, alpha: -1.2, beta: 1.2, radius: 11 },
    },
    limits:
      'Предел 150 кПа придуман для задачи. Настоящий расчёт учитывает грунт, воду, осадку, внецентренную нагрузку, продавливание и сейсмику.',
  },
  {
    type: 'choice',
    id: 'concept-compare',
    title: 'Прочный грунт близко, дом каркасный',
    intro:
      'По отчёту плотный однородный слой начинается на глубине меньше метра, вода глубоко. Какую концепцию разумно попросить инженера сравнить первой, если хочется сократить расход бетона? Нажимайте варианты и смотрите, как меняется модель.',
    options: [
      {
        id: 'pads',
        label: 'Отдельные подушки под колонны, связанные балками',
        verdict: 'good',
        explanation:
          'Нагрузка каркаса приходит в точках, прочный слой близко. Подушки используют это лучше всего. Связи между ними важны при землетрясении. Окончательно решает расчёт.',
        view: { ...CONCEPT_VIEW, params: { foundation: 'pad' } },
      },
      {
        id: 'raft',
        label: 'Сплошная плита',
        verdict: 'acceptable',
        explanation:
          'Плита тоже работает и прощает неоднородность грунта. Но на прочном однородном слое часть бетона и стали почти не используется.',
        view: { ...CONCEPT_VIEW, params: { foundation: 'raft' } },
      },
      {
        id: 'strip',
        label: 'Ленты вдоль осей',
        verdict: 'acceptable',
        explanation:
          'Разумный вариант для сравнения: ленты связывают колонны и держат стены. Обычно требуют больше выемки, чем подушки.',
        view: { ...CONCEPT_VIEW, params: { foundation: 'strip' } },
      },
      {
        id: 'piles',
        label: 'Сваи: это всегда надёжнее',
        verdict: 'bad',
        explanation:
          'Сваи нужны, чтобы пройти слабый слой. Здесь слабого слоя нет, а специальная техника и контроль добавят стоимость без пользы. «Глубже» не значит «надёжнее».',
        view: { ...CONCEPT_VIEW, params: { foundation: 'pile' } },
      },
    ],
    limits: 'Это выбор первого варианта для сравнения, а не проектное решение.',
  },
]
