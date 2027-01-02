import type { StageView, Substage } from '@/domain/education'
import { CUT_X, CUT_Y, CUT_Z } from './cuts'

const BODY: StageView['layers'] = [
  'soil',
  'foundation',
  'frame',
  'slab',
  'walls',
  'partitions',
  'openings',
  'roof',
  'insulation',
  'waterproofing',
  'finishes',
  'facade',
]
/** Section seen from the east: south is on the left. */
const CUT: StageView['section'] = { axis: 'x', position: CUT_X }

export const substages: Substage[] = [
  {
    id: 'loads',
    title: 'Нагрузки: кто давит на дом',
    purpose: 'Увидеть все силы сразу и то, что их уравновешивает.',
    inputs: ['Представление о каркасе дома'],
    materials: [],
    tools: [],
    equipment: [],
    people: ['Инженер-конструктор'],
    visualChange: 'Разрез дома. Стрелки: вес, люди, ветер, толчок землетрясения и отпор грунта снизу.',
    doneWhen: ['Можете назвать постоянную и временную нагрузку', 'Понимаете, откуда берётся стрелка снизу'],
    commonMistakes: [
      {
        mistake: 'Помнить про вес и забыть про горизонтальные силы',
        consequence: 'Дом, который отлично стоит в тихий день, может сложиться набок при толчке.',
      },
    ],
    view: {
      at: 'complete',
      layers: BODY,
      section: CUT,
      camera: { target: { x: CUT_X, y: 1.3, z: 4.4 }, alpha: -0.12, beta: 1.45, radius: 22 },
      overlays: ['loads'],
    },
  },
  {
    id: 'stress',
    title: 'Сжатие, растяжение, сдвиг',
    purpose: 'Научиться видеть, что сила делает с деталью.',
    inputs: [],
    materials: ['ready-mix-concrete', 'rebar-b500'],
    tools: [],
    equipment: [],
    people: ['Инженер-конструктор'],
    visualChange: 'Четыре образца: бетонный столб, стальной стержень, два блока и тонкая стойка.',
    doneWhen: ['Для колонны, троса и тонкой стойки назвали вид нагрузки'],
    commonMistakes: [
      {
        mistake: 'Думать, что тонкая стойка ломается только от раздавливания',
        consequence:
          'Она выгибается вбок раньше, чем исчерпана прочность. Поэтому стойкам нужны раскрепления.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { target: { x: 6.4, y: 1.8, z: 1 }, alpha: -1.5, beta: 1.32, radius: 18 },
      overlays: ['specimens'],
    },
  },
  {
    id: 'bending',
    title: 'Изгиб и место для стали',
    purpose: 'Понять, почему арматура лежит в растянутой зоне.',
    inputs: ['Сжатие и растяжение'],
    materials: ['ready-mix-concrete', 'rebar-b500'],
    tools: [],
    equipment: [],
    people: ['Инженер-конструктор', 'Арматурщики'],
    visualChange:
      'Две бетонные балки под одинаковым грузом. Ближняя без стали и ломается. Дальняя со сталью внизу: прогнулась, но держит.',
    doneWhen: ['Можете сказать, где появится первая трещина', 'Объясните, почему у балкона сталь сверху'],
    commonMistakes: [
      {
        mistake: 'Уложить арматуру консоли снизу, «как в обычной балке»',
        consequence: 'Растянут верх, а сталь внизу: бетон остаётся без помощи в самом опасном месте.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { target: { x: 7, y: 1.1, z: 0.6 }, alpha: -1.62, beta: 1.16, radius: 11 },
      overlays: ['bending'],
    },
  },
  {
    id: 'heat',
    title: 'Дороги тепла',
    purpose: 'Найти места, через которые дом теряет и получает тепло.',
    inputs: ['Слои стены и крыши'],
    materials: ['eps', 'aluminium-window'],
    tools: ['thermal-camera'],
    equipment: [],
    people: ['Инженер по энергоэффективности'],
    visualChange: 'Разрез с оранжевыми потоками через крышу, стену, балку и пол и жёлтым лучом солнца.',
    doneWhen: ['Показали мостик холода', 'Объяснили, как солнце сквозь стекло греет пол'],
    commonMistakes: [
      {
        mistake: 'Утеплить стены и оставить голыми бетонные балки',
        consequence: 'Тепло уходит по бетону, а внутренний угол становится холодным и влажным.',
      },
    ],
    view: {
      at: 'complete',
      layers: BODY,
      section: CUT,
      camera: { target: { x: CUT_X, y: 1.5, z: 4.4 }, alpha: 0.2, beta: 1.36, radius: 21 },
      overlays: ['heat'],
    },
  },
  {
    id: 'wall-temperature',
    title: 'Температура внутри стены',
    purpose: 'Увидеть, какой слой держит тепло, и связать это с расчётом.',
    inputs: ['Теплопроводность материалов'],
    materials: ['hollow-clay-block', 'eps', 'facade-render'],
    tools: ['thermal-camera'],
    equipment: [],
    people: ['Инженер по энергоэффективности'],
    visualChange:
      'Стена срезана сверху, вид в упор. Цепочка стрелок — график температуры: чем правее, тем теплее.',
    doneWhen: [
      'Нашли слой с самым большим перепадом',
      'Поняли, почему кладка за утеплителем остаётся тёплой',
    ],
    commonMistakes: [
      {
        mistake: 'Сравнивать стены только по толщине',
        consequence: 'Толстый бетон проигрывает тонкому утеплителю: важна теплопроводность.',
      },
    ],
    view: {
      at: 'complete',
      layers: ['frame', 'walls', 'openings', 'insulation', 'finishes', 'facade'],
      section: { axis: 'y', position: CUT_Y },
      camera: { target: { x: 5.7, y: CUT_Y, z: 0.1 }, alpha: -Math.PI / 2, beta: 0.12, radius: 2 },
      overlays: ['wall-profile'],
    },
  },
  {
    id: 'water',
    title: 'Четыре дороги воды',
    purpose: 'Различать дождь, капилляры, воздух с влагой и пар: от каждого защищаются по-своему.',
    inputs: ['Слои крыши и фундамента'],
    materials: ['bitumen-membrane', 'pe-membrane', 'crushed-stone', 'sealing-tape'],
    tools: ['moisture-meter'],
    equipment: [],
    people: ['Архитектор', 'Изолировщики'],
    visualChange: 'Южный край дома крупно. Синие стрелки пронумерованы по путям воды.',
    doneWhen: ['Для каждой стрелки назвали слой, который её останавливает'],
    commonMistakes: [
      {
        mistake: 'Лечить сырость снизу краской изнутри',
        consequence: 'Вода продолжает подниматься и отрывает краску вместе со штукатуркой.',
      },
    ],
    view: {
      at: 'complete',
      layers: BODY,
      section: CUT,
      camera: { target: { x: CUT_X, y: 1.5, z: 1.4 }, alpha: -0.25, beta: 1.36, radius: 15 },
      overlays: ['water'],
    },
  },
  {
    id: 'layers',
    title: 'Слои пола и крыши',
    purpose: 'Понять, в каком порядке лежат слои, где трубы отопления и где гидроизоляция.',
    inputs: ['Четыре дороги воды'],
    materials: [
      'eps',
      'xps',
      'underfloor-pipe',
      'cement-screed',
      'pe-membrane',
      'bitumen-membrane',
      'vapour-barrier',
    ],
    tools: [],
    equipment: [],
    people: ['Архитектор', 'Изолировщики', 'Монтажник отопления'],
    visualChange:
      'Слева слои пола санузла, справа слои крыши. Они раздвинуты, тонкие сделаны толще. Размеры в подписях настоящие.',
    doneWhen: [
      'Показали, где у пола и у крыши лежит гидроизоляция',
      'Объяснили, почему утеплитель лежит под трубами, а не над ними',
    ],
    commonMistakes: [
      {
        mistake: 'Выбирать утеплитель пола только по названию, без марки',
        consequence: 'Слишком слабая плита сминается под тонкой стяжкой, и пол трескается.',
      },
    ],
    view: {
      at: 'empty-plot',
      layers: ['terrain'],
      camera: { target: { x: 8.05, y: 3.1, z: 0 }, alpha: -1.57, beta: 1.33, radius: 13 },
      overlays: ['layers'],
    },
  },
  {
    id: 'air',
    title: 'Ветер и тяга',
    purpose: 'Понять, почему в доме без вентилятора всё равно движется воздух.',
    inputs: [],
    materials: ['sealing-tape', 'sealant'],
    tools: ['anemometer'],
    equipment: [],
    people: ['Инженер по вентиляции', 'Монтажники окон'],
    visualChange: 'Продольный разрез. Бирюзовые стрелки — ветер, синие и красные — холодный и тёплый воздух.',
    doneWhen: ['Показали, где воздух входит и где выходит', 'Объяснили, почему важны края кровли'],
    commonMistakes: [
      {
        mistake: 'Полагаться на щели вместо вентиляции',
        consequence: 'В ветер дом продувает, в тихий день душно. Управлять этим нельзя.',
      },
    ],
    view: {
      at: 'complete',
      layers: BODY,
      section: { axis: 'z', position: CUT_Z },
      camera: { target: { x: 7.2, y: 1.6, z: CUT_Z }, alpha: Math.PI / 2 + 0.1, beta: 1.42, radius: 27 },
      overlays: ['air'],
    },
  },
  {
    id: 'condensation',
    title: 'Точка росы и мокрый угол',
    purpose: 'Предсказать, на какой поверхности появится вода.',
    inputs: ['Температура поверхности', 'Влажность воздуха'],
    materials: ['ready-mix-concrete', 'hollow-clay-block'],
    tools: ['moisture-meter', 'thermal-camera'],
    equipment: [],
    people: ['Инженер по энергоэффективности', 'Инженер по вентиляции'],
    visualChange:
      'Тот же участок стены изнутри, но без утепления. Капли появляются там, где поверхность холоднее точки росы.',
    doneWhen: ['Сравнили температуру колонны, кладки и точку росы', 'Назвали два способа высушить угол'],
    commonMistakes: [
      {
        mistake: 'Закрасить пятно и придвинуть шкаф обратно',
        consequence: 'За шкафом воздух почти не движется, поверхность ещё холоднее, и плесень возвращается.',
      },
    ],
    view: {
      at: 'complete',
      layers: ['frame', 'walls', 'openings', 'insulation', 'finishes', 'facade'],
      params: { facade: 'plain-render', wallInsulationThickness: 0 },
      section: { axis: 'y', position: CUT_Y },
      camera: {
        target: { x: 5.25, y: CUT_Y - 0.1, z: 0.3 },
        alpha: Math.PI / 2 - 0.25,
        beta: 0.85,
        radius: 2.5,
      },
      overlays: ['dew-point'],
    },
  },
]
