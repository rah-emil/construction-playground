import type { StageTask, StageView } from '@/domain/education'
import { levelsFor, uValue } from '@/construction'
import { roofLayers, wallLayers } from './envelope'

const text = (value: number, digits = 1) => value.toFixed(digits).replace('.', ',')
const clash: StageView = {
  at: 'empty-plot',
  layers: [],
  camera: { target: { x: 8.4, y: 0.5, z: 0.4 }, alpha: -1.4, beta: 1.32, radius: 27 },
  overlays: ['clash'],
}

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'u-value',
    title: 'Оденьте дом без лишнего',
    intro:
      'Стена здесь из пустотелого блока 25 см, снаружи EPS. Добейтесь U не больше 0,4 Вт/(м²·К) и у стены, и у крыши. Утеплителя на фасад с парапетом и на крышу должно уйти не больше, чем в строке «Предел»: для исходного дома это 22 м³. Дом на сцене меняется вместе с вами.',
    controls: [
      { id: 'wall', label: 'EPS на стенах', unit: 'м', min: 0, max: 0.2, step: 0.01, initial: 0 },
      { id: 'roof', label: 'XPS на крыше', unit: 'м', min: 0, max: 0.2, step: 0.01, initial: 0.02 },
    ],
    compute: ({ wall = 0, roof = 0.02 }, { model }) => {
      const wallU = uValue(wallLayers(wall))
      const roofU = uValue(roofLayers(roof), { rsi: 0.1, rse: 0.04 })
      const { externalWallArea, roofArea, perimeter } = model.metrics
      const { storeyHeight } = model.params
      // The estimate insulates the facade up to the top of the parapet, which rises with a thick roof layer.
      const { parapetTop } = levelsFor({ storeyHeight, roofInsulationThickness: roof })
      const facadeArea = externalWallArea + perimeter * (parapetTop - storeyHeight)
      const volume = facadeArea * wall + roofArea * roof
      const heat = (wallU * externalWallArea + roofU * roofArea) * 10
      const limit = 22 * ((externalWallArea + roofArea) / 264)
      const solved = wallU <= 0.4 && roofU <= 0.4 && volume <= limit
      return {
        outputs: [
          {
            label: 'U стены',
            value: wallU,
            unit: 'Вт/(м²·К)',
            digits: 2,
            formula: '1 ÷ (0,13 + сумма толщина ÷ λ + 0,04)',
          },
          {
            label: 'U крыши',
            value: roofU,
            unit: 'Вт/(м²·К)',
            digits: 2,
            formula: '1 ÷ (0,10 + сумма толщина ÷ λ + 0,04)',
          },
          {
            label: 'Поток при разнице 10 °C',
            value: heat,
            unit: 'Вт',
            digits: 0,
            formula: '(U стены × площадь + U крыши × площадь) × 10',
          },
          {
            label: 'Утеплитель',
            value: volume,
            unit: 'м³',
            digits: 1,
            formula: 'фасад с парапетом × толщина + крыша × толщина',
          },
          {
            label: 'Предел',
            value: limit,
            unit: 'м³',
            digits: 1,
            formula: 'учебный: 22 × (стены + крыша) ÷ 264',
          },
        ],
        solved,
        feedback: solved
          ? 'Готово. Попробуйте добавить ещё 5 см: поток уменьшится, но уже не так резко. Первые сантиметры самые выгодные.'
          : wallU > 0.4 && roofU > 0.4
            ? 'Обе поверхности пока слабы. Добавьте слой и там, и там.'
            : wallU > 0.4
              ? 'Крыша готова, теперь стена.'
              : roofU > 0.4
                ? 'Стена готова. Бетонная крыша почти не помогает сама, ей нужно больше.'
                : 'Тепло удержано, но утеплителя многовато. Снимите сантиметр там, где есть запас.',
      }
    },
    // The formulas describe this wall only, so the scene must show it whatever the learner has chosen before.
    toParams: ({ wall = 0, roof = 0.02 }) => ({
      facade: 'etics',
      wallBlock: 'hollow-clay',
      wallInsulation: 'eps',
      wallInsulationThickness: wall,
      roofInsulationThickness: roof,
    }),
    view: {
      at: 'complete',
      layers: [
        'foundation',
        'walls',
        'frame',
        'slab',
        'roof',
        'insulation',
        'facade',
        'openings',
        'finishes',
      ],
      section: { axis: 'x', position: 7.5 },
      camera: { target: { x: 7.5, y: 3, z: 8.9 }, alpha: -0.25, beta: 1.25, radius: 6.5 },
    },
    limits:
      '0,4 — предел для стен и крыш новых зданий из кипрского приказа 121/2020. Не изменился ли он, скажет инженер. λ XPS для простоты одна на все толщины, 0,036. У настоящих плит она зависит от толщины, смотрите декларацию. Цоколь, пол, окна, мостики холода и солнце не учтены.',
  },
  {
    type: 'calculation',
    id: 'roof-heat',
    title: 'Сколько тепла впускает голая крыша?',
    intro:
      'Поток тепла равен U × площадь × разница температур. Посчитайте его для неутеплённой бетонной крыши.',
    givens: ({ model }) => [
      { label: 'U плоской бетонной крыши (пример Кипра)', value: 3.3, unit: 'Вт/(м²·К)' },
      { label: 'Площадь крыши', value: model.metrics.roofArea, unit: 'м²' },
      { label: 'Разница температур (учебная)', value: 10, unit: '°C' },
    ],
    answer: ({ model }) => {
      const area = model.metrics.roofArea
      const value = (3.3 * area * 10) / 1000
      return {
        value,
        unit: 'кВт',
        tolerance: value * 0.03,
        solution: `3,3 × ${text(area)} × 10 = ${text(value * 1000, 0)} Вт, то есть ${text(value)} кВт. С пятью сантиметрами утеплителя U = 0,553, и поток падает до ${text((0.553 * area * 10) / 1000)} кВт — в шесть раз меньше.`,
      }
    },
    limits:
      'Солнце нагревает поверхность крыши намного выше воздуха, поэтому настоящая разница температур днём больше.',
  },
  {
    type: 'order',
    id: 'space-order',
    title: 'Кому первому дать место?',
    intro: 'Пять линий хотят пройти над одним коридором. Расставьте их от самой неуступчивой к самой гибкой.',
    items: [
      { id: 'beam', label: 'Балка', why: 'Держит дом. Её место уже определил конструктор.' },
      { id: 'drain', label: 'Канализационная труба', why: 'Работает уклоном. Поднять её посередине нельзя.' },
      { id: 'duct', label: 'Воздуховод', why: 'Самый толстый, а каждый поворот мешает воздуху.' },
      {
        id: 'water',
        label: 'Водопровод под давлением',
        why: 'Тонкий и умеет подниматься, но любит короткий путь.',
      },
      { id: 'cable', label: 'Кабель', why: 'Гибкий и тонкий: обойдёт остальных.' },
    ],
  },
  {
    type: 'choice',
    id: 'duct-beam',
    title: 'Вытяжка упёрлась в балку',
    intro:
      'Каркас ещё не залит. На чертежах видно, что канал кухонной вытяжки пересекает балку в середине пролёта. Что делать?',
    options: [
      {
        id: 'drill',
        label: 'Решить на месте, когда бетон высохнет',
        verdict: 'bad',
        explanation:
          'В середине пролёта растянут низ балки, и главная сталь лежит именно там. Коронка режет её вместе с бетоном.',
        view: clash,
      },
      {
        id: 'route',
        label: 'Передвинуть канал вдоль балки и вывести рядом',
        verdict: 'good',
        explanation:
          'Пока это линия на чертеже, она двигается бесплатно. Заодно проверяют длину канала и число поворотов.',
        view: {
          ...clash,
          camera: { target: { x: 13.5, y: 0.5, z: 0.4 }, alpha: -1.3, beta: 1.3, radius: 14 },
        },
      },
      {
        id: 'sleeve',
        label: 'Попросить конструктора предусмотреть отверстие',
        verdict: 'acceptable',
        explanation:
          'Иногда это лучший выход: гильза ставится до бетона, вокруг неё меняют арматуру. Размер и место выбирает только конструктор.',
        view: clash,
      },
    ],
  },
]
