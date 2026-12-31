import type { StageTask, StageView } from '@/domain/education'

const scheme = (overlay: string, x: number, y: number, radius: number): StageView => ({
  at: 'empty-plot',
  layers: [],
  camera: { target: { x, y, z: 0 }, alpha: -1.48, beta: 1.38, radius },
  overlays: [overlay],
})

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'mass',
    title: 'Посадите дом на диету',
    intro:
      'Двухэтажный дом той же площади стоит в зоне 3. Зону изменить нельзя, этажи нужны. Уменьшите боковую силу до числа в строке «Цель», выбирая вес слоёв и перегородок. Для дома 144 м² это 580 кН, для другой площади цель меняется пропорционально. Выбранный состав крыши весит не меньше 1,5 кН/м².',
    controls: [
      { id: 'roof', label: 'Слои на крыше', unit: 'кН/м²', min: 0.5, max: 6, step: 0.5, initial: 4 },
      { id: 'walls', label: 'Стены и отделка этажа', unit: 'кН/м²', min: 1, max: 5, step: 0.5, initial: 4 },
    ],
    compute: ({ roof = 4, walls = 4 }, { model }) => {
      const area = model.metrics.grossArea
      const weight = area * (2 * 5 + 2 * walls + roof)
      const force = weight * 0.25
      const target = 580 * (area / 144)
      const solved = force <= target && roof >= 1.5
      return {
        outputs: [
          {
            label: 'Вес над колоннами',
            value: weight,
            unit: 'кН',
            digits: 0,
            formula: 'площадь × (2 плиты × 5 + 2 × стены + крыша)',
          },
          { label: 'Боковая сила', value: force, unit: 'кН', digits: 0, formula: 'F = m × a = вес × 0,25' },
          {
            label: 'Цель',
            value: target,
            unit: 'кН',
            digits: 0,
            formula: '580 × площадь ÷ 144, учебное значение',
          },
        ],
        solved,
        feedback: solved
          ? 'Тот же дом получил меньшую силу без единого лишнего стержня. Лёгкие слои берегут и колонны, и фундамент.'
          : roof < 1.5
            ? 'Выбранный состав крыши легче 1,5 кН/м² не бывает. Для меньшего веса нужны другие слои, их утепление и крепление проверяют отдельно. Ищите вес в стенах.'
            : 'Сила ещё велика. Сравните: стены считаются дважды, крыша один раз.',
      }
    },
    view: {
      at: { operation: 'slab.strip' },
      layers: ['foundation', 'frame', 'slab'],
      camera: { target: { x: 7, y: 1.4, z: 3.5 }, alpha: -1.4, beta: 1.32, radius: 27 },
      overlays: ['inertia'],
    },
    limits:
      'Дом тут движется вместе с землёй. Настоящий качается сильнее или слабее, а пластичность уменьшает расчётную силу. Это сравнение, а не проверка дома.',
  },
  {
    type: 'choice',
    id: 'garage',
    title: 'Гараж под домом',
    intro:
      'Архитектор поднял двухэтажный дом на колонны, чтобы внизу стояли машины. Что предложить на эскизе?',
    options: [
      {
        id: 'infill',
        label: 'Оставить как есть: стены верхних этажей крепкие',
        verdict: 'bad',
        explanation: 'Крепкий верх и гибкий низ — это и есть мягкий этаж. Сдвиг соберётся в колоннах гаража.',
        view: scheme('soft-storey', 8.8, 4.3, 29),
      },
      {
        id: 'walls',
        label: 'Добавить вниз железобетонные стены в обоих направлениях',
        verdict: 'good',
        explanation:
          'Верное направление: стены уменьшают сдвиг нижнего этажа, а место для машин остаётся. Но сами собой этажи одинаково жёсткими не станут. Конструктор подбирает размеры и места стен, проверяет жёсткость этажей, кручение и фундамент.',
        view: scheme('plan-shape', 12.2, 1, 38),
      },
      {
        id: 'columns',
        label: 'Сделать колонны гаража толще',
        verdict: 'acceptable',
        explanation:
          'Может помочь, но только по расчёту всего здания. Толще — значит жёстче, а такие колонны притянут больше силы.',
        view: scheme('damage-order', 7.9, 3, 26),
      },
    ],
  },
  {
    type: 'sort',
    id: 'friend-or-foe',
    title: 'Друг или враг при толчке?',
    intro: 'Разложите решения с эскиза и со стройки.',
    buckets: [
      { id: 'friend', label: 'Помогает' },
      { id: 'foe', label: 'Добавляет риск' },
    ],
    items: [
      {
        id: 'hoop',
        label: 'Замкнутые хомуты у концов колонны',
        bucketId: 'friend',
        why: 'Они обжимают бетон и не дают стержням выпучиться.',
      },
      {
        id: 'garden',
        label: 'Толстый слой земли на крыше',
        bucketId: 'foe',
        why: 'Большая масса на самом верху — большая сила и длинный рычаг.',
      },
      {
        id: 'joint',
        label: 'Мягкий шов между низкой стенкой и колонной',
        bucketId: 'friend',
        why: 'Колонна остаётся длинной и может гнуться.',
      },
      {
        id: 'corner',
        label: 'Все глухие стены в одном углу',
        bucketId: 'foe',
        why: 'Дом закручивается вокруг жёсткого угла.',
      },
      {
        id: 'grid',
        label: 'Одинаковый шаг колонн в обе стороны',
        bucketId: 'friend',
        why: 'Пути силы простые, и толчок с любой стороны встречает похожий ответ.',
      },
      {
        id: 'beam',
        label: 'Балка намного сильнее колонны',
        bucketId: 'foe',
        why: 'Повреждение уходит в колонны, а с ними падает этаж.',
      },
    ],
  },
]
