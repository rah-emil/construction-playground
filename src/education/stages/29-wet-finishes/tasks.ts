import type { SceneContext, StageTask, StageView } from '@/domain/education'

const THICKNESS = 0.075
const DENSITY = 2000
const floorArea = ({ model }: SceneContext) =>
  model.rooms.filter((room) => room.id === 'living').reduce((sum, room) => sum + room.area, 0)

const DRYING: StageView = {
  at: { operation: 'fin.screed' },
  layers: [],
  camera: { target: { x: 7.5, y: 1.25, z: -4 }, alpha: -1.5, beta: 1.32, radius: 8.6 },
}

export const tasks: StageTask[] = [
  {
    type: 'calculation',
    id: 'screed-mass',
    title: 'Сколько весит стяжка гостиной?',
    intro:
      'Посчитайте массу в тоннах. Она покажет, почему стяжку подают насосом и почему её вес учитывает конструктор.',
    givens: (context) => [
      { label: 'Площадь гостиной', value: Number(floorArea(context).toFixed(1)), unit: 'м²' },
      { label: 'Толщина стяжки', value: THICKNESS * 1000, unit: 'мм' },
      { label: 'Плотность (учебная)', value: DENSITY, unit: 'кг/м³' },
    ],
    answer: (context) => {
      const area = Number(floorArea(context).toFixed(1))
      const mass = (area * THICKNESS * DENSITY) / 1000
      return {
        value: mass,
        unit: 'т',
        tolerance: 0.3,
        solution: `${area} м² × 0,075 м × ${DENSITY} кг/м³ = ${mass.toFixed(1).replace('.', ',')} т. Это вес нескольких легковых машин в одной комнате. Лишний сантиметр добавит ещё ${((area * 0.01 * DENSITY) / 1000).toFixed(1).replace('.', ',')} т.`,
      }
    },
    limits: 'Плотность 2000 кг/м³ учебная. Настоящую берут из паспорта смеси.',
  },
  {
    type: 'order',
    id: 'shower-order',
    title: 'Соберите душ, который не протечёт',
    intro: 'Расставьте работы по порядку.',
    items: [
      {
        id: 'pipes',
        label: 'Испытать трубы и закрепить трап',
        why: 'Дальше до них не добраться без молотка.',
      },
      {
        id: 'fall',
        label: 'Сделать стяжку с уклоном к трапу',
        why: 'Вода должна стекать и по плитке, и по мембране.',
      },
      {
        id: 'dry',
        label: 'Высушить и очистить основание',
        why: 'К сырому и пыльному мембрана не прилипнет.',
      },
      {
        id: 'tape',
        label: 'Вклеить ленты в углы и манжеты на трубы',
        why: 'Подвижные места усиливают до сплошного слоя.',
      },
      { id: 'coats', label: 'Нанести мембрану в два слоя', why: 'Второй слой закрывает пропуски первого.' },
      {
        id: 'cure',
        label: 'Дать мембране высохнуть по инструкции',
        why: 'Сырую мембрану вода размоет, и проверка её испортит.',
      },
      { id: 'flood', label: 'Закрыть трап и налить воду', why: 'Ошибку ещё можно закрасить кистью.' },
      { id: 'tile', label: 'Приклеить плитку', why: 'Она защищает мембрану и её красиво закрывает.' },
    ],
  },
  {
    type: 'choice',
    id: 'rush',
    title: 'Паркет приехал раньше срока',
    intro:
      'Стяжке три недели, сверху она светлая. Паркет уже лежит в гараже, укладчик свободен только завтра. Что делать?',
    options: [
      {
        id: 'measure',
        label: 'Измерить влажность внутри стяжки и решать по числу',
        verdict: 'good',
        explanation:
          'Календарь и цвет ничего не доказывают. Если число выше допустимого для паркета, укладчика переносят, а стяжку сушат. Это дешевле нового пола.',
        view: { ...DRYING, overlays: ['drying'] },
      },
      {
        id: 'film',
        label: 'Постелить плёнку под паркет и укладывать',
        verdict: 'bad',
        explanation:
          'Плёнка под паркетом без системы от производителя просто запирает воду. Она соберётся у стен и найдёт дерево там.',
        view: { ...DRYING, overlays: ['trapped'] },
      },
      {
        id: 'heat',
        label: 'Включить тёплый пол на максимум на одну ночь',
        verdict: 'bad',
        explanation:
          'Верх пересохнет и треснет, а глубина останется сырой. Прогрев помогает, но его ведут постепенно, по программе.',
        view: {
          ...DRYING,
          camera: { target: { x: 7.5, y: 1.25, z: -4 }, alpha: -1.3, beta: 1.2, radius: 7.6 },
          overlays: ['drying'],
        },
      },
    ],
    limits: 'Допустимую влажность указывает производитель паркета и клея.',
  },
]
