import type { SceneContext, StageTask, StageView } from '@/domain/education'

const text = (value: number, digits = 1) => value.toFixed(digits).replace('.', ',')

/** Facade area taken by concrete: a 0.5 m band of beam and slab, and 14 faces of columns 0.3 m wide below it. */
const mean = ({ model }: SceneContext) => {
  const wall = model.metrics.externalWallArea
  const frame =
    2 * (model.params.length + model.params.width) * 0.5 + 14 * 0.3 * (model.params.storeyHeight - 0.5)
  return { wall, frame, value: ((wall - frame) * 1.4 + frame * 2.8) / wall }
}
const JOINT_VIEW: StageView = {
  at: { operation: 'walls.junctions' },
  layers: ['foundation', 'frame', 'slab', 'walls'],
  highlight: ['joint.top'],
  camera: { target: { x: 2.6, y: 2.7, z: 0 }, alpha: -1.5, beta: 1.35, radius: 7 },
}

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'weak-door',
    title: 'Стена и дверь: кто решает, будет ли тихо?',
    intro:
      'Перегородка с дверью: всего 11 м², из них 1,7 м² дверь. Число R показывает, сколько децибел теряет звук. Добейтесь общего R не меньше 38 дБ. Начните со стены, потом попробуйте дверь.',
    controls: [
      { id: 'wall', label: 'Звукоизоляция стены', unit: 'дБ', min: 35, max: 60, step: 5, initial: 45 },
      { id: 'door', label: 'Звукоизоляция двери', unit: 'дБ', min: 20, max: 44, step: 2, initial: 24 },
    ],
    compute: ({ wall = 45, door = 24 }) => {
      const throughWall = 9.3 * 10 ** (-wall / 10)
      const throughDoor = 1.7 * 10 ** (-door / 10)
      const total = -10 * Math.log10((throughWall + throughDoor) / 11)
      const share = (throughDoor / (throughWall + throughDoor)) * 100
      const solved = total >= 38
      return {
        outputs: [
          {
            label: 'Вся перегородка',
            value: total,
            unit: 'дБ',
            digits: 1,
            formula: '−10·lg((Sстены·10^(−Rстены/10) + Sдвери·10^(−Rдвери/10)) ÷ S)',
          },
          {
            label: 'Звука идёт через дверь',
            value: share,
            unit: '%',
            digits: 0,
            formula: 'поток через дверь ÷ весь поток',
          },
        ],
        solved,
        feedback: solved
          ? 'Готово. Помогла дверь: она занимает мало места, но пропускала почти весь звук.'
          : share >= 50
            ? 'Больше звука идёт через дверь, поэтому обычно выгоднее улучшить её. Стена тоже может помочь, но дверь ограничит выигрыш.'
            : 'Теперь больше звука идёт через стену. Добавьте ей звукоизоляции.',
      }
    },
    view: {
      at: { operation: 'walls.junctions' },
      layers: ['foundation', 'frame', 'walls', 'partitions'],
      section: { axis: 'y', position: 1.6 },
      camera: { target: { x: 9.6, y: 0.8, z: 3.2 }, alpha: -1.3, beta: 0.6, radius: 13 },
      overlays: ['sound-paths'],
    },
    limits:
      'Формула учитывает только прямой путь через два элемента. Щели и звук по конструкциям сделают результат хуже. Числа учебные.',
  },
  {
    type: 'calculation',
    id: 'mean-u',
    title: 'Сколько тепла добавляет открытый бетон?',
    intro:
      'U показывает, сколько ватт проходит через квадратный метр при разнице в один градус. Найдите средний U неутеплённой наружной стены: сложите произведения площади на U для кладки и для бетона, затем разделите на всю площадь.',
    givens: (context) => {
      const { wall, frame } = mean(context)
      return [
        { label: 'Вся стена без окон', value: Number(wall.toFixed(1)), unit: 'м²' },
        { label: 'Из неё открытый бетон', value: Number(frame.toFixed(1)), unit: 'м²' },
        { label: 'U кладки (старый кипрский дом)', value: 1.4, unit: 'Вт/(м²·К)' },
        { label: 'U бетона (старый кипрский дом)', value: 2.8, unit: 'Вт/(м²·К)' },
      ]
    },
    answer: (context) => {
      const { wall, frame, value } = mean(context)
      return {
        value,
        unit: 'Вт/(м²·К)',
        tolerance: 0.05,
        solution: `(${text(wall - frame)} × 1,4 + ${text(frame)} × 2,8) ÷ ${text(wall)} = ${text(value, 2)}. Бетон занимает ${text((frame / wall) * 100, 0)} % стены, но через него уходит ${text(((frame * 2.8) / (wall * value)) * 100, 0)} % тепла.`,
      }
    },
    limits:
      'Расчёт не учитывает углы и края, где тепло идёт в двух направлениях. U взяты из исследования кипрских домов, это не требования к новому дому.',
  },
  {
    type: 'choice',
    id: 'gap-filling',
    title: 'Каменщики дошли до балки',
    intro:
      'Осталось 2 см. В проекте написано: «податливое примыкание по узлу 7», но сам лист не найден. Бригада предлагает закончить сегодня.',
    options: [
      {
        id: 'mortar',
        label: 'Плотно забить раствором: щелей быть не должно',
        verdict: 'bad',
        explanation:
          'Раствор жёсткий. Когда балка прогнётся, она надавит на стену. В некоторых проектах плотное примыкание задумано специально, но здесь написано обратное.',
        view: { ...JOINT_VIEW, overlays: ['top-gap'] },
      },
      {
        id: 'foam',
        label: 'Заполнить пеной и сразу оштукатурить сверху',
        verdict: 'bad',
        explanation:
          'Пена податлива, но штукатурка поверх неё жёсткая и треснет. К тому же неизвестно, что удерживает верх стены при толчке.',
        view: JOINT_VIEW,
      },
      {
        id: 'detail',
        label: 'Оставить шов и получить узел у конструктора',
        verdict: 'good',
        explanation:
          'Открытый шов легко закончить позже, а переделка потребует ломать кладку. В узле указаны ширина, материал и связи. Но верх стены пока свободен, и ветер может её повалить. До ухода бригады ответственный за устойчивость проверяет стену, при необходимости ставит подпорки и закрывает проход рядом.',
        view: { ...JOINT_VIEW, highlight: ['joint.top', 'joint.ties'] },
      },
    ],
    limits:
      'Источники и нормы разных стран по-разному решают это примыкание. Правильный ответ даёт проект именно этого каркаса.',
  },
]
