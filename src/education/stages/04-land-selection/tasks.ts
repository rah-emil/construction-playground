import type { StageTask } from '@/domain/education'
import { COVERAGE_LIMIT, PLOT_AREA } from './limits'

const LIMIT = PLOT_AREA * COVERAGE_LIMIT
const WANTED = 125
const PLOT_CAMERA = { target: { x: 7.5, y: -0.4, z: 4 }, alpha: -1.15, beta: 0.75, radius: 50 }

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'fit-the-house',
    title: 'Впишите дом в лимит',
    intro: `Участок ${PLOT_AREA} м². Представьте, что зона разрешает закрыть домом не больше 15 %. Семье нужно хотя бы ${WANTED} м² по наружным стенам. Подберите размеры.`,
    controls: [
      { id: 'length', label: 'Длина дома', unit: 'м', min: 13, max: 18, step: 0.5, initial: 15 },
      { id: 'width', label: 'Ширина дома', unit: 'м', min: 8.6, max: 12, step: 0.2, initial: 9.6 },
    ],
    compute: ({ length = 15, width = 9.6 }) => {
      const area = length * width
      const share = (area / PLOT_AREA) * 100
      const perimeter = 2 * (length + width)
      const solved = area <= LIMIT && area >= WANTED
      return {
        outputs: [
          { label: 'Пятно дома', value: area, unit: 'м²', digits: 1, formula: 'длина × ширина' },
          {
            label: 'Процент застройки',
            value: share,
            unit: '%',
            digits: 1,
            formula: `пятно ÷ ${PLOT_AREA} × 100`,
          },
          {
            label: 'Длина наружных стен',
            value: perimeter,
            unit: 'м',
            digits: 1,
            formula: '2 × (длина + ширина)',
          },
        ],
        solved,
        feedback: solved
          ? 'Дом проходит и по лимиту, и по площади. Сравните длину стен у вытянутого и почти квадратного варианта: при той же площади второй требует меньше фасада.'
          : area > LIMIT
            ? `Пятно больше ${LIMIT} м². Уменьшите дом или перенесите часть площади на второй этаж, если зона его разрешает.`
            : 'В лимит помещаетесь с запасом, но семье тесно. Немного добавьте.',
      }
    },
    toParams: ({ length = 15, width = 9.6 }) => ({ length, width }),
    view: { at: 'complete', camera: PLOT_CAMERA, dimensions: true },
    limits:
      'Лимит 15 % придуман. В настоящем расчёте важны веранды, навесы, гараж и правила конкретной зоны.',
  },
  {
    type: 'choice',
    id: 'cheap-plot',
    title: 'Участок на треть дешевле',
    intro:
      'Два похожих участка. Второй заметно дешевле: до него ведёт грунтовая колея через чужое поле, а продавец просит аванс завтра. Как поступить?',
    options: [
      {
        id: 'pay',
        label: 'Внести аванс, пока не купили другие, а подъезд оформить потом',
        verdict: 'bad',
        explanation:
          'Права проезда пока нет. Придётся договариваться с соседом или добиваться проезда принудительно, с компенсацией. Срок, цена и результат неизвестны, и дорога может не подойти для стройки. А аванс придётся возвращать через спор.',
        view: { at: 'empty-plot', layers: ['terrain'], camera: PLOT_CAMERA, overlays: ['rights'] },
      },
      {
        id: 'check',
        label: 'Платить только после проверки подъезда, прав и зоны или с таким условием в договоре',
        verdict: 'good',
        explanation:
          'Юрист проверит реестр и право проезда, архитектор — зону. Если всё в порядке, скидка настоящая. Если нет, вы потеряли немного времени, а не участок денег.',
        view: { at: 'empty-plot', layers: ['terrain'], camera: PLOT_CAMERA, overlays: ['access'] },
      },
      {
        id: 'expensive',
        label: 'Сразу купить дорогой: раз цена выше, проблем нет',
        verdict: 'bad',
        explanation:
          'Цена — не проверка. У дорогого участка тоже бывают сервитуты, старая насыпь и труба посередине. Список вопросов одинаковый для обоих.',
        view: { at: 'empty-plot', layers: ['terrain'], camera: PLOT_CAMERA, overlays: ['nature'] },
      },
    ],
    limits: 'Это учебная ситуация, а не юридический совет. Условия настоящей сделки готовит юрист.',
  },
  {
    type: 'sort',
    id: 'where-to-look',
    title: 'Где искать ответ?',
    intro: 'Кипрский участок. Распределите вопросы по источникам.',
    buckets: [
      { id: 'map', label: 'Бесплатная карта портала' },
      { id: 'search', label: 'Свидетельство о поиске, юрист' },
      { id: 'expert', label: 'Исследование специалиста' },
      { id: 'visit', label: 'Осмотр на месте' },
    ],
    items: [
      {
        id: 'zone',
        label: 'В какой планировочной зоне участок?',
        bucketId: 'map',
        why: 'Слой зон доступен на портале земельного департамента без оплаты.',
      },
      {
        id: 'mortgage',
        label: 'Нет ли ипотеки или чужого договора продажи?',
        bucketId: 'search',
        why: 'Обременения хранит реестр. Публичная карта их не показывает.',
      },
      {
        id: 'owner',
        label: 'Кто собственник?',
        bucketId: 'search',
        why: 'Портал владельца не раскрывает, нужен официальный документ.',
      },
      {
        id: 'soil',
        label: 'Что лежит на глубине трёх метров?',
        bucketId: 'expert',
        why: 'Это покажут скважины и лаборатория, а не вид травы.',
      },
      {
        id: 'noise',
        label: 'Шумно ли здесь вечером в пятницу?',
        bucketId: 'visit',
        why: 'Такого поля нет ни в одном реестре. Приезжайте в разное время.',
      },
      {
        id: 'puddle',
        label: 'Где стоит вода после ливня?',
        bucketId: 'visit',
        why: 'Лужи и промоины видны сразу после дождя, через неделю следов уже мало.',
      },
    ],
  },
]
