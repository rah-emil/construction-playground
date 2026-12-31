import type { StageTask, StageView } from '@/domain/education'
import {
  cashFlow,
  fullOffer,
  homeVat,
  MISSING,
  OFFER_LINES,
  OFFERS,
  offerTotal,
  OWN_MONEY,
  permitFee,
  VAT,
} from './money'
import { schedule, WEEKS } from './schedule'

/** House of the fee task, m². */
const FEE_HOUSE = { floors: 180, basement: 40, veranda: 25, pool: 18 }

const scheme = (overlay: string, x: number, y: number, radius: number): StageView => ({
  at: 'empty-plot',
  layers: [],
  camera: { target: { x, y, z: 1 }, alpha: -1.4, beta: 1.32, radius },
  overlays: [overlay],
})

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'critical-path',
    title: 'Въехать через 19 недель',
    intro:
      'Сейчас окна заказывают на 12-й неделе. Найдите план, по которому дом готов к 19-й. Вторая бригада может сэкономить всего две недели: решите, куда её поставить.',
    controls: [
      { id: 'order', label: 'Заказать окна на неделе', unit: '', min: 0, max: 14, step: 1, initial: 12 },
      { id: 'frame', label: 'Ускорить каркас', unit: 'нед.', min: 0, max: 2, step: 1, initial: 0 },
      { id: 'fence', label: 'Ускорить забор', unit: 'нед.', min: 0, max: 2, step: 1, initial: 0 },
    ],
    compute: ({ order = 12, frame = 0, fence = 0 }) => {
      const plan = schedule({ order, fasterFrame: frame, fasterFence: fence })
      const crews = frame + fence
      const solved = plan.end <= 19 && crews <= 2
      return {
        outputs: [
          {
            label: 'Стены готовы',
            value: plan.wallsEnd,
            unit: 'неделя',
            digits: 0,
            formula: 'фундамент + каркас + стены − ускорение',
          },
          {
            label: 'Окна приехали',
            value: plan.windowsReady,
            unit: 'неделя',
            digits: 0,
            formula: `неделя заказа + ${WEEKS.windowLead}`,
          },
          {
            label: 'Запас у окон',
            value: plan.windowFloat,
            unit: 'нед.',
            digits: 0,
            formula: 'стены готовы − окна приехали; минус означает простой',
          },
          {
            label: 'Дом готов',
            value: plan.end,
            unit: 'неделя',
            digits: 0,
            formula: 'наибольшее из: конец отделки, конец забора',
          },
        ],
        solved,
        feedback: solved
          ? 'Получилось. Окна заказаны заранее, бригада стоит на критическом пути.'
          : crews > 2
            ? 'Бригада одна, больше двух недель она не сэкономит.'
            : plan.windowFloat < 0
              ? 'Стены ждут окон. Ускорять стройку пока бесполезно: заказывайте раньше.'
              : fence > 0
                ? 'Забор готов раньше, а переезд не сдвинулся. У забора и так был запас.'
                : 'Окна больше не мешают. Теперь дату держит каркас.',
      }
    },
    view: scheme('gantt', 8.7, 3.9, 32),
    limits:
      'Длительности придуманы. Заказывать окна до готовых проёмов можно, только если размеры проёмов согласованы и подрядчик отвечает за их точность.',
  },
  {
    type: 'order',
    id: 'permit-order',
    title: 'Соберите путь документов',
    intro: 'Обычный путь для дома на Кипре. Что за чем?',
    items: [
      {
        id: 'ask',
        label: 'Узнать зону и ограничения участка',
        why: 'Этот вопрос можно задать ещё до покупки.',
      },
      {
        id: 'planning',
        label: 'Получить планировочное разрешение',
        why: 'Оно отвечает, можно ли поставить такой дом здесь.',
      },
      {
        id: 'building',
        label: 'Получить разрешение на строительство',
        why: 'Теперь проверяют конструкции, сети и энергию.',
      },
      {
        id: 'inspect',
        label: 'Строить и показывать скрытые работы',
        why: 'Арматуру и трубы проверяют, пока их видно.',
      },
      {
        id: 'final',
        label: 'Получить финальное свидетельство',
        why: 'Оно подтверждает, что построено то, что разрешили.',
      },
    ],
    limits:
      'Для одного-двух домов без отступлений вместо планировочного разрешения возможен сертификат. Свою процедуру уточняйте у архитектора.',
  },
  {
    type: 'sort',
    id: 'budget-sort',
    title: 'Что спряталось за ценой коробки?',
    intro: 'Подрядчик назвал цену «под ключ» без списка. Разложите расходы по полкам.',
    buckets: [
      { id: 'build', label: 'Сам дом' },
      { id: 'around', label: 'Участок и подключения' },
      { id: 'soft', label: 'Бумаги и услуги' },
      { id: 'reserve', label: 'Резерв' },
    ],
    items: [
      { id: 'windows', label: 'Окна', bucketId: 'build', why: 'Без них коробка не станет домом.' },
      {
        id: 'geo',
        label: 'Исследование грунта',
        bucketId: 'soft',
        why: 'Это услуга до стройки. Она часто экономит на фундаменте.',
      },
      {
        id: 'cable',
        label: 'Ввод электричества с улицы',
        bucketId: 'around',
        why: 'Сеть за стеной дома в цену коробки обычно не входит.',
      },
      {
        id: 'supervision',
        label: 'Надзор инженера',
        bucketId: 'soft',
        why: 'Проверяющему платит владелец, а не подрядчик.',
      },
      {
        id: 'rock',
        label: 'Неожиданная скала в котловане',
        bucketId: 'reserve',
        why: 'Заранее неизвестно, встретится ли она.',
      },
      {
        id: 'retaining',
        label: 'Подпорная стенка у дороги',
        bucketId: 'around',
        why: 'Её требует рельеф, а не дом.',
      },
    ],
  },
  {
    type: 'choice',
    id: 'late-change',
    title: 'Дверь хочется левее',
    intro: 'Стены сложены, штукатурки ещё нет. Вы поняли, что дверь в спальню мешает кровати. Как поступить?',
    options: [
      {
        id: 'word',
        label: 'Попросить каменщика, пока он на площадке',
        verdict: 'bad',
        explanation:
          'Каменщик не знает, что проходит в стене и кто заплатит. Через месяц появится спорный счёт.',
        view: scheme('changes', 7.2, 2.4, 23),
      },
      {
        id: 'written',
        label: 'Запросить цену и срок письменно, потом решить',
        verdict: 'good',
        explanation:
          'Архитектор проверит план и сети, подрядчик назовёт цену и дни. Теперь вы выбираете, а не надеетесь.',
        view: scheme('changes', 7.2, 2.4, 23),
      },
      {
        id: 'later',
        label: 'Вернуться к вопросу после отделки',
        verdict: 'bad',
        explanation: 'Это самый дорогой момент: к кладке добавятся штукатурка, пол, краска и мусор.',
        view: scheme('changes', 11, 2.8, 16),
      },
      {
        id: 'furniture',
        label: 'Оставить дверь и заменить кровать',
        verdict: 'acceptable',
        explanation: 'Скромное решение, но честное. Иногда дешевле изменить мебель, чем стену.',
        view: scheme('changes', 7.2, 2.4, 23),
      },
    ],
  },
  {
    type: 'calculation',
    id: 'permit-fee',
    title: 'Сколько возьмут за разрешение?',
    intro:
      'Дом в два этажа с подвалом, верандой и бассейном. Посчитайте сбор по таблице, которую одобрило правительство: 3 € за метр под плитой, 18 € за метр воды.',
    givens: () => [
      { label: 'Два этажа вместе', value: FEE_HOUSE.floors, unit: 'м²' },
      { label: 'Подвал', value: FEE_HOUSE.basement, unit: 'м²' },
      { label: 'Веранда под плитой', value: FEE_HOUSE.veranda, unit: 'м²' },
      { label: 'Вода бассейна', value: FEE_HOUSE.pool, unit: 'м²' },
    ],
    answer: () => {
      const covered = FEE_HOUSE.floors + FEE_HOUSE.basement + FEE_HOUSE.veranda
      return {
        value: permitFee({ covered, pool: FEE_HOUSE.pool }),
        unit: '€',
        tolerance: 1,
        solution: `Под плитой ${covered} м²: ${covered} × 3 = ${covered * 3} €. Бассейн: ${FEE_HOUSE.pool} × 18 = ${FEE_HOUSE.pool * 18} €. Вместе ${permitFee({ covered, pool: FEE_HOUSE.pool })} €. Подвал и веранда считаются так же, как комнаты.`,
      }
    },
    limits:
      'Таблицу должен ещё одобрить парламент. До этого действуют старые ставки. Планировочный сбор считают отдельно.',
  },
  {
    type: 'calculation',
    id: 'two-offers',
    title: 'Кто на самом деле дешевле?',
    intro:
      'А просит меньше, но в его цене нет трёх строк. Другие подрядчики сделают их за указанные суммы. Сколько стоит дом у А целиком?',
    givens: () => [
      { label: 'Предложение А', value: offerTotal(OFFERS.a.lines), unit: '€' },
      ...OFFER_LINES.slice(1).map((label, i) => ({
        label: `Нет у А: ${label.toLowerCase()}`,
        value: MISSING[i + 1]!,
        unit: '€',
      })),
      { label: 'Предложение Б, всё включено', value: offerTotal(OFFERS.b.lines), unit: '€' },
    ],
    answer: () => {
      const full = fullOffer(OFFERS.a.lines)
      return {
        value: full,
        unit: '€',
        tolerance: 100,
        solution: `${offerTotal(OFFERS.a.lines)} + ${MISSING.slice(1).join(' + ')} = ${full} €. Это на ${full - offerTotal(OFFERS.b.lines)} € дороже, чем Б. Но цена не всё: ещё сравнивают сроки, гарантии и прошлые дома.`,
      }
    },
    limits: 'Обе цены придуманы. Настоящие предложения сравнивают по ведомости из десятков строк.',
  },
  {
    type: 'parameter',
    id: 'vat-limit',
    title: 'Дом побольше, налог поменьше',
    intro:
      'Семье нужно не меньше 175 м², а на налог отложено 35 000 €. Подберите площадь и уровень отделки. Дом будет основным жильём.',
    controls: [
      { id: 'area', label: 'Площадь для НДС', unit: 'м²', min: 140, max: 220, step: 5, initial: 200 },
      { id: 'price', label: 'Цена стройки', unit: '€/м²', min: 1700, max: 2600, step: 100, initial: 2000 },
    ],
    compute: ({ area = 200, price = 2000 }) => {
      const tax = homeVat(area, price)
      const solved = area >= 175 && tax.vat <= 35_000
      return {
        outputs: [
          {
            label: 'Договор без налога',
            value: tax.price,
            unit: '€',
            digits: 0,
            formula: 'площадь × цена за метр',
          },
          {
            label: 'Под ставкой 5 %',
            value: tax.reducedPart,
            unit: '€',
            digits: 0,
            formula: 'цена, но не больше 350 000 €, × 130 ÷ площадь; за порогом 190 м² или 475 000 € — ноль',
          },
          {
            label: 'НДС',
            value: tax.vat,
            unit: '€',
            digits: 0,
            formula: '5 % от льготной части + 19 % от остального',
          },
        ],
        solved,
        feedback: solved
          ? 'Получилось. Дом под порогом, и на первые 130 м² действует 5 %.'
          : tax.lost
            ? area > VAT.maxArea
              ? 'Площадь больше 190 м²: 19 % берут со всей суммы.'
              : 'Договор дороже 475 000 €: 19 % берут со всей суммы.'
            : area < 175
              ? tax.vat <= 35_000
                ? 'Налог подходит, но семье тесно.'
                : 'И тесно, и налог больше 35 000 €. Начните с цены отделки.'
              : 'Порог не пройден, но налог всё ещё велик. Уменьшите площадь или цену отделки.',
      }
    },
    view: scheme('vat', 7.2, 3, 25),
    limits:
      'Столбики в сцене показаны для 2000 € за метр. Право на льготу проверяет Налоговый департамент. Писать в договоре цену ниже настоящей нельзя.',
  },
  {
    type: 'parameter',
    id: 'payments',
    title: 'Договориться о платежах',
    intro:
      'Своих денег 140 000 €. Банк даёт 60 % и платит через неделю после каждой готовой части, а подрядчик ждать не будет. Подрядчику нужен аванс хотя бы 10 % на материалы. Найдите порядок платежей, при котором денег хватает всегда.',
    controls: [
      { id: 'advance', label: 'Аванс', unit: '%', min: 0, max: 30, step: 5, initial: 30 },
      { id: 'parts', label: 'Отделку платим частями', unit: '', min: 1, max: 3, step: 1, initial: 1 },
    ],
    compute: ({ advance = 30, parts = 1 }) => {
      const plan = cashFlow({ advance: advance / 100, finishParts: parts })
      const enough = plan.peak <= OWN_MONEY
      const solved = enough && advance >= 10
      return {
        outputs: [
          { label: 'Своя доля в конце', value: plan.final, unit: '€', digits: 0, formula: '40 % договора' },
          {
            label: 'В самый тяжёлый день вложено',
            value: plan.peak,
            unit: '€',
            digits: 0,
            formula: 'наибольшее из: заплачено подрядчику − получено от банка',
          },
          {
            label: 'Останется в этот день',
            value: OWN_MONEY - plan.peak,
            unit: '€',
            digits: 0,
            formula: '140 000 − вложено; минус означает остановку',
          },
        ],
        solved,
        feedback: solved
          ? 'Хватает. Банк успевает вернуть деньги за первые части отделки до последнего счёта.'
          : enough
            ? 'Вам удобно, но подрядчику не на что купить материалы.'
            : parts < 3
              ? 'Последний счёт слишком большой: банк заплатит за него уже после вас. Разделите отделку на готовые части.'
              : 'Отделка разделена, но большой аванс съедает деньги в начале.',
      }
    },
    view: scheme('cash', 7.6, 4.2, 27),
    limits:
      'Договор на 288 000 €, доли этапов и неделя банка придуманы. Если банк тянет две недели, этого плана уже не хватит. Столбики в сцене показаны для аванса 10 % и одного счёта за отделку. Удержание до исправления дефектов здесь не учтено.',
  },
]
