import { buildEstimate } from '@/construction'
import type { StageTask, StageView } from '@/domain/education'
import type { BuildingModel } from '@/domain/building'

const ROOF: StageView = {
  at: 'complete',
  layers: ['roof', 'waterproofing', 'facade', 'insulation', 'walls', 'openings', 'sewer', 'terrain'],
  camera: { target: { x: 12, y: 3, z: 4.8 }, alpha: -0.7, beta: 0.8, radius: 11 },
}

/** Teaching service lives, years. The US survey gives ranges; the roof and the paint are assumptions. */
const REPLACEMENTS: { label: string; years: number; items: string[] }[] = [
  { label: 'водонагреватель', years: 10, items: ['hot-water-tank'] },
  { label: 'датчики дыма', years: 10, items: ['smoke-detector'] },
  { label: 'покраска стен', years: 10, items: ['interior-paint', 'work-painting'] },
  { label: 'кондиционеры', years: 12, items: ['split-ac', 'work-ac'] },
  { label: 'кровельный ковёр', years: 20, items: ['bitumen-membrane', 'pvc-membrane', 'work-roof-membrane'] },
]

const known = new WeakMap<BuildingModel, number[]>()

/** Cost of every replacement in the estimate of the current house, demo prices. */
function replacementCosts(model: BuildingModel): number[] {
  let costs = known.get(model)
  if (!costs) {
    const { lines } = buildEstimate(model, { type: 'house' })
    costs = REPLACEMENTS.map(({ items }) =>
      lines.filter((line) => items.includes(line.itemId)).reduce((sum, line) => sum + line.cost, 0),
    )
    known.set(model, costs)
  }
  return costs
}

export const tasks: StageTask[] = [
  {
    type: 'choice',
    id: 'one-morning',
    title: 'Одно свободное утро в октябре',
    intro: 'Прогноз обещает первый сильный дождь послезавтра. Сил хватит на одно дело. Что сделать первым?',
    options: [
      {
        id: 'drains',
        label: 'Вызвать мастера очистить воронки на крыше',
        verdict: 'good',
        explanation:
          'Обе воронки собирают дождь со всей крыши. Если одна забита, вода стоит на ковре и ищет слабое место. Это самое короткое дело с самыми дорогими последствиями. Наверх идёт обученный мастер с защитой от падения, а не вы.',
        view: { ...ROOF, overlays: ['rain-path'], highlight: ['roof.drains'] },
      },
      {
        id: 'ground',
        label: 'Поправить осевшую плитку у стены',
        verdict: 'acceptable',
        explanation:
          'Полезно: вода перестанет стоять у цоколя. Но один ливень стена с гидроизоляцией обычно переживёт, а забитая воронка соберёт воду со всей крыши.',
        view: {
          at: 'complete',
          highlight: ['landscape.apron'],
          camera: { target: { x: 14.5, y: 0.2, z: 3 }, alpha: -0.7, beta: 1.05, radius: 11 },
          overlays: ['rain-path'],
        },
      },
      {
        id: 'paint',
        label: 'Закрасить выцветшую южную стену',
        verdict: 'bad',
        explanation:
          'Дом станет красивее, но не суше. Кроме того, свежая краска не успеет высохнуть до дождя. Цвет подождёт до весны.',
        view: {
          at: 'complete',
          highlight: ['facade.finish'],
          camera: { target: { x: 9, y: 1.5, z: 0 }, alpha: -1.3, beta: 1.2, radius: 14 },
        },
      },
    ],
  },
  {
    type: 'sort',
    id: 'who-to-call',
    title: 'Сам, мастер или инженер?',
    intro: 'Разложите находки по тому, кто должен ими заняться первым.',
    buckets: [
      { id: 'self', label: 'Сделать самому' },
      { id: 'trade', label: 'Вызвать мастера' },
      { id: 'engineer', label: 'Показать инженеру' },
    ],
    items: [
      {
        id: 'grille',
        label: 'Решётка вытяжки заросла пылью',
        bucketId: 'self',
        why: 'Сначала отключите питание вентилятора. Потом снять, помыть, вернуть. Расход воздуха заметно вырастет.',
      },
      {
        id: 'mark',
        label: 'Волосяная трещина в шпаклёвке',
        bucketId: 'self',
        why: 'Отметьте концы и дату. Если не растёт, закройте при следующей покраске.',
      },
      {
        id: 'rcd',
        label: 'Кнопка «Тест» не отключает УЗО',
        bucketId: 'trade',
        why: 'Защита может не сработать. Это дело лицензированного электрика, и откладывать его нельзя.',
      },
      {
        id: 'warm-air',
        label: 'Кондиционер дует тёплым',
        bucketId: 'trade',
        why: 'Возможна утечка хладагента. Контур вскрывает только подготовленный специалист.',
      },
      {
        id: 'stairs',
        label: 'Трещина лесенкой стала шире за зиму',
        bucketId: 'engineer',
        why: 'Рисунок и рост говорят о движении основания. Сначала причина, потом заделка.',
      },
      {
        id: 'rust',
        label: 'Ржавое пятно и скол на колонне',
        bucketId: 'engineer',
        why: 'Сталь несущей части ржавеет под бетоном. Объём ремонта определяет конструктор.',
      },
    ],
    limits: 'Сомневаетесь — поднимайтесь на ступень выше: лишний визит дешевле пропущенного признака.',
  },
  {
    type: 'parameter',
    id: 'repair-fund',
    title: 'Фонд ремонта',
    intro:
      'Замены приходят по расписанию, а не «внезапно». Подберите ежемесячный взнос так, чтобы денег хватало в год каждой замены, а не только в конце. Но и не копите лишнего: взнос должен быть не больше чем на четверть выше наименьшего достаточного. Выберите горизонт не меньше 12 лет.',
    controls: [
      { id: 'monthly', label: 'Взнос в месяц', unit: '€', min: 0, max: 240, step: 5, initial: 10 },
      { id: 'years', label: 'Горизонт', unit: 'лет', min: 5, max: 25, step: 1, initial: 12 },
    ],
    compute: ({ monthly = 10, years = 12 }, { model }) => {
      const costs = replacementCosts(model)
      const spentBy = (year: number) =>
        REPLACEMENTS.reduce((sum, item, i) => sum + Math.floor(year / item.years) * costs[i]!, 0)
      const need = spentBy(years)
      const saved = monthly * 12 * years
      const due = REPLACEMENTS.filter((item) => years >= item.years).map((item) => item.label)
      // The fund must survive every year with a replacement, not only the last one.
      const paydays = Array.from({ length: years }, (_, i) => i + 1).filter(
        (year) => spentBy(year) > spentBy(year - 1),
      )
      const balance = (year: number) => monthly * 12 * year - spentBy(year)
      const hardest = paydays.reduce(
        (worst, year) => (balance(year) < balance(worst) ? year : worst),
        paydays[0] ?? years,
      )
      const minimum = Math.max(0, ...paydays.map((year) => spentBy(year) / (12 * year)))
      const enough = monthly >= minimum - 1e-6
      const solved = years >= 12 && enough && monthly <= Math.max(minimum * 1.25, minimum + 5)
      return {
        outputs: [
          {
            label: 'Все замены до этого года',
            value: need,
            unit: '€',
            digits: 0,
            formula: 'Σ стоимость замены × целое (горизонт ÷ срок службы)',
          },
          {
            label: 'Внесено за всё время',
            value: saved,
            unit: '€',
            digits: 0,
            formula: 'взнос × 12 × число лет',
          },
          {
            label: 'Остаток в самый трудный год',
            value: balance(hardest),
            unit: '€',
            digits: 0,
            formula: `год ${hardest}: внесено − потрачено на замены`,
          },
        ],
        solved,
        feedback: solved
          ? `Хватает в каждый год. К концу срока подошли: ${due.join(', ')}. Небольшой взнос работает, потому что начат в первый год.`
          : years < 12
            ? 'Первые годы спокойные, и кажется, что фонд не нужен. Посмотрите дальше, хотя бы на 12 лет.'
            : enough
              ? 'Денег хватает с большим запасом. Уменьшите взнос.'
              : `Не хватает: в год ${hardest} фонд уйдёт в минус${saved >= need ? ', хотя к концу срока сумма сойдётся. Замена ждать не будет' : ''}. За весь срок подошли: ${due.join(', ')}.`,
      }
    },
    view: {
      at: 'complete',
      highlight: ['ac.outdoor', 'solar.tank', 'roof.membrane'],
      layers: [
        'waterproofing',
        'solar',
        'hvac',
        'facade',
        'insulation',
        'walls',
        'openings',
        'frame',
        'slab',
      ],
      camera: { target: { x: 7.5, y: 3, z: 5 }, alpha: -1.1, beta: 0.8, radius: 18 },
    },
    limits:
      'Стоимость берётся из сметы текущего дома по демонстрационным ценам. Взносы за год поступают до замен этого года. Сроки 10, 12 и 20 лет учебные, рост цен, разборка и вывоз не учтены.',
  },
]
