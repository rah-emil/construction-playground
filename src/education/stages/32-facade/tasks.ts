import type { StageTask, StageView } from '@/domain/education'
import { getMaterial } from '@/catalog'
import { uValue } from '@/construction'

const BLOCK = {
  'hollow-clay': 'hollow-clay-block',
  aac: 'aac-block',
  'concrete-block': 'concrete-block',
} as const
const lambda = (id: string) => getMaterial(id)?.thermalConductivity?.numeric ?? 1
const WEST: StageView = {
  at: { operation: 'fac.basecoat' },
  layers: [
    'foundation',
    'frame',
    'slab',
    'walls',
    'insulation',
    'facade',
    'openings',
    'roof',
    'terrain',
    'soil',
    'earthworks',
  ],
  camera: { target: { x: 0, y: 1.6, z: 5 }, alpha: -2.8, beta: 1.3, radius: 16 },
}

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'u-value',
    title: 'Утеплитель и открытый бетон',
    intro:
      'Подберите толщину утеплителя, чтобы средний U стены стал не больше 0,4 Вт/(м²·К). Второй ползунок показывает долю стены, где бетон остался незакрытым: у балконов, навесов и плохих узлов.',
    controls: [
      { id: 'thickness', label: 'Толщина утеплителя', unit: 'см', min: 0, max: 20, step: 1, initial: 4 },
      { id: 'bridges', label: 'Незакрытый бетон', unit: '%', min: 0, max: 20, step: 1, initial: 15 },
    ],
    compute: ({ thickness = 4, bridges = 15 }, { model }) => {
      const field = uValue([
        { thickness: 0.25, conductivity: lambda(BLOCK[model.params.wallBlock]) },
        { thickness: thickness / 100, conductivity: lambda(model.params.wallInsulation) },
      ])
      const share = bridges / 100
      const total = field * (1 - share) + 2.8 * share
      const solved = total <= 0.4
      return {
        outputs: [
          {
            label: 'U закрытой стены',
            value: field,
            unit: 'Вт/(м²·К)',
            digits: 2,
            formula: '1 ÷ (0,13 + сумма толщина ÷ λ + 0,04)',
          },
          {
            label: 'Средний U',
            value: total,
            unit: 'Вт/(м²·К)',
            digits: 2,
            formula: 'U стены × её доля + 2,8 × доля бетона',
          },
        ],
        solved,
        feedback: solved
          ? 'Готово. Толщина работает, когда закрыты и бетонные участки.'
          : field <= 0.35
            ? 'Сама стена уже хороша, мешает открытый бетон. Закройте мостики, а не покупайте плиты толще.'
            : 'Утеплителя пока мало. Добавьте толщины и смотрите, как рамы окон уходят в глубину.',
      }
    },
    toParams: ({ thickness = 4 }) => ({
      facade: thickness > 0 ? 'etics' : 'plain-render',
      wallInsulationThickness: thickness / 100,
    }),
    view: { ...WEST, at: { operation: 'fac.insulation' } },
    limits:
      'Цель 0,4 взята из приказа 121/2020 (средний U стен новых зданий). Не обновился ли предел, проверяет энергоэксперт. U бетона 2,8 взят для неутеплённых участков старых кипрских домов.',
  },
  {
    type: 'order',
    id: 'etics-order',
    title: 'Соберите утеплённый фасад',
    intro: 'Утеплитель — плиты EPS. Расставьте работы от голой стены до готового фасада.',
    items: [
      {
        id: 'base',
        label: 'Проверить прочность и влажность стены',
        why: 'После приклейки основание не исправить.',
      },
      { id: 'boards', label: 'Приклеить плиты', why: 'Клей по краю и в середине, стыки вразбежку.' },
      {
        id: 'anchors',
        label: 'Поставить дюбели по схеме',
        why: 'После твердения клея, иначе плиту сдвинет.',
      },
      { id: 'sanding', label: 'Отшлифовать плиты EPS', why: 'Тонкие слои сверху уже не скроют ступеньки.' },
      { id: 'corners', label: 'Усилить углы и проёмы', why: 'Косые полосы ложатся под основную сетку.' },
      { id: 'mesh', label: 'Базовый слой с сеткой', why: 'Сетка держит трещины и удары.' },
      { id: 'finish', label: 'Декоративная штукатурка', why: 'Наносят на сухую базу при подходящей погоде.' },
      {
        id: 'scaffold',
        label: 'Осмотр и снятие лесов',
        why: 'Потом до верхних дефектов будет трудно добраться.',
      },
    ],
    limits:
      'Дюбели нужны не каждой системе. Минеральную вату не шлифуют, а выравнивают раствором. Паузы между слоями указаны в инструкции системы.',
  },
  {
    type: 'choice',
    id: 'hot-day',
    title: 'Июль, западная стена, 14:00',
    intro:
      'В тени 34 °C, солнце скоро выйдет на западную стену. Декоративная штукатурка уже привезена, завтра бригада уезжает на другой объект.',
    options: [
      {
        id: 'now',
        label: 'Начать сейчас большой бригадой и успеть быстро',
        verdict: 'bad',
        explanation:
          'Стена нагреется, слой потеряет воду раньше, чем затвердеет. Будут видны стыки, появятся мелкие трещины. Штукатурка просто не успеет стать прочной.',
        view: { ...WEST, overlays: ['finish-sun'], at: { operation: 'fac.finish' } },
      },
      {
        id: 'water',
        label: 'Добавить в смесь воды, чтобы сохла дольше',
        verdict: 'bad',
        explanation:
          'Лишняя вода меняет цвет и снижает прочность. Поверхность всё равно сохнет слишком быстро.',
        view: WEST,
      },
      {
        id: 'morning',
        label: 'Перенести на раннее утро и договориться о сроках',
        verdict: 'good',
        explanation:
          'Утром западная сторона в тени. Но после обеда солнце вернётся, поэтому заранее решают, чем закрыть свежий слой. Сетка на лесах помогает, но ловит ветер, как парус: её вешают только после того, как проектировщик и монтажники лесов подтвердили, что леса это выдержат. Проверьте и прогноз на всё время твердения.',
        view: {
          ...WEST,
          layers: [
            'foundation',
            'frame',
            'slab',
            'walls',
            'insulation',
            'facade',
            'openings',
            'roof',
            'terrain',
            'soil',
            'earthworks',
            'site',
          ],
        },
      },
    ],
    limits:
      'Европейское руководство по ETICS предупреждает, что выше 30 °C свойства материалов ухудшаются. Точный предел указан на мешке.',
  },
]
