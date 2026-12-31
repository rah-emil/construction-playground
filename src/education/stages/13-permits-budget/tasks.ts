import type { StageTask, StageView } from '@/domain/education'
import { schedule, WEEKS } from './schedule'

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
]
