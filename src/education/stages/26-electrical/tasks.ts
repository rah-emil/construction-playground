import type { StageTask, StageView } from '@/domain/education'

const SCHEME: StageView = {
  at: { operation: 'mep.cables' },
  layers: [],
  camera: { target: { x: 7.4, y: 0.95, z: -4 }, alpha: -1.57, beta: 1.45, radius: 8 },
}
const VOLTAGE = 230
const LIMIT = 16

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'kitchen-lines',
    title: 'Сколько линий нужно кухне?',
    intro:
      'Духовка, чайник и посудомойка работают одновременно. На каждой линии автомат 16 А. Задайте мощности и число линий так, чтобы ни одна не была перегружена. Мощность духовки меньше 2,5 кВт не ставьте: вы её уже купили.',
    controls: [
      { id: 'oven', label: 'Духовка', unit: 'кВт', min: 2.5, max: 3.6, step: 0.1, initial: 3 },
      { id: 'kettle', label: 'Чайник', unit: 'кВт', min: 1.5, max: 3, step: 0.1, initial: 2.2 },
      { id: 'dishwasher', label: 'Посудомойка', unit: 'кВт', min: 1.8, max: 2.4, step: 0.1, initial: 2 },
      { id: 'lines', label: 'Отдельных линий', unit: 'шт', min: 1, max: 3, step: 1, initial: 1 },
    ],
    compute: ({ oven = 3, kettle = 2.2, dishwasher = 2, lines = 1 }) => {
      const loads =
        lines <= 1
          ? [oven + kettle + dishwasher]
          : lines === 2
            ? [oven, kettle + dishwasher]
            : [oven, kettle, dishwasher]
      const total = oven + kettle + dishwasher
      const current = (Math.max(...loads) * 1000) / VOLTAGE
      const solved = current <= LIMIT
      return {
        outputs: [
          { label: 'Общая мощность', value: total, unit: 'кВт', digits: 1, formula: 'сумма трёх приборов' },
          {
            label: 'Ток самой нагруженной линии',
            value: current,
            unit: 'А',
            digits: 1,
            formula: 'мощность линии ÷ 230 В',
          },
          { label: 'Запас до 16 А', value: LIMIT - current, unit: 'А', digits: 1, formula: '16 − ток линии' },
        ],
        solved,
        feedback: solved
          ? 'Готово. Общая мощность не изменилась, но каждый кабель несёт только свою долю. Поэтому мощным приборам дают отдельные линии.'
          : lines >= 2
            ? 'Чайник и посудомойка вместе ещё перегружают свою линию. Разделите и их.'
            : 'Одна линия на всё: автомат отключит кухню посреди ужина. Поставить автомат мощнее нельзя, греться будет кабель.',
      }
    },
    view: {
      at: { operation: 'mep.cables' },
      layers: ['electrical', 'partitions'],
      ghost: ['partitions'],
      highlight: ['cable.living', 'electrical.panel'],
      camera: { target: { x: 5, y: 1.2, z: 5 }, alpha: -1.9, beta: 0.85, radius: 15 },
    },
    limits:
      'Учебный расчёт для чисто нагревательных приборов. Сечение кабеля, автомат и способ прокладки выбирает электрик.',
  },
  {
    type: 'sort',
    id: 'three-guards',
    title: 'Кто заметит беду?',
    intro: 'Разложите ситуации: какая защита решает именно эту задачу?',
    buckets: [
      { id: 'mcb', label: 'Автомат' },
      { id: 'rcd', label: 'УЗО' },
      { id: 'bond', label: 'Уравнивание потенциалов' },
    ],
    items: [
      {
        id: 'heaters',
        label: 'В одну линию включили три обогревателя',
        bucketId: 'mcb',
        why: 'Ток слишком велик, но весь возвращается обратно. Это перегрузка кабеля.',
      },
      {
        id: 'wet-hand',
        label: 'Человек коснулся повреждённого шнура мокрой рукой',
        bucketId: 'rcd',
        why: 'Ток через тело мал для автомата, но обратно он не вернулся. Это видит УЗО.',
      },
      {
        id: 'short',
        label: 'Гвоздь соединил два провода в стене',
        bucketId: 'mcb',
        why: 'Короткое замыкание: огромный ток, и автомат отключает его за доли секунды.',
      },
      {
        id: 'damp',
        label: 'В уличной розетке из-за сырости появилась слабая утечка',
        bucketId: 'rcd',
        why: 'Миллиамперы автомат не заметит. УЗО реагирует на разницу токов.',
      },
      {
        id: 'two-metals',
        label: 'Одна рука на трубе, другая на корпусе прибора',
        bucketId: 'bond',
        why: 'Опасна разница напряжений между предметами. Соединённые вместе, они имеют один потенциал.',
      },
    ],
  },
  {
    type: 'choice',
    id: 'tingle',
    title: 'Стиральная машина «щиплется»',
    intro: 'При касании корпуса чувствуется лёгкое покалывание. Машина стирает нормально. Что делать?',
    options: [
      {
        id: 'stop',
        label: 'Отключить линию в щите и вызвать электрика',
        verdict: 'good',
        explanation:
          'Покалывание говорит, что на корпусе есть напряжение, а защитный провод, возможно, оборван. Электрик проверит и прибор, и линию. На схеме видно, как должно быть: ток уходит по защитному проводу, и УЗО отключает линию.',
        view: { ...SCHEME, overlays: ['fault-earthed'] },
      },
      {
        id: 'mat',
        label: 'Положить резиновый коврик и пользоваться дальше',
        verdict: 'bad',
        explanation:
          'Коврик мешает току идти через ноги, но корпус остаётся под напряжением. Вторая рука на кране — и путь через тело снова открыт.',
        view: { ...SCHEME, overlays: ['fault-open'] },
      },
      {
        id: 'swap',
        label: 'Перевернуть вилку: фаза уйдёт с корпуса',
        verdict: 'bad',
        explanation:
          'Это возможно только с двухконтактной вилкой. На Кипре вилки типа G: три штыря и предохранитель внутри, перевернуть их нельзя. Даже если щипать перестанет, повреждение и плохая земля остаются. Неисправность спряталась, а не исчезла.',
        view: { ...SCHEME, overlays: ['fault-open'] },
      },
    ],
    limits: 'Схема показывает принцип. Искать неисправность под напряжением самому нельзя.',
  },
]
