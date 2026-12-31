import type { StageTask, StageView } from '@/domain/education'
import { SIZE } from '@/construction'

const YARD: StageView = {
  at: { operation: 'site.facilities' },
  layers: ['terrain', 'site'],
  camera: { target: { x: 10, y: 0, z: 2.5 }, alpha: -0.9, beta: 0.85, radius: 44 },
}

export const tasks: StageTask[] = [
  {
    type: 'choice',
    id: 'spoil-place',
    title: 'Куда высыпать грунт для засыпки?',
    intro:
      'Завтра начнут копать. Часть грунта останется на участке: им потом засыплют пазухи у фундамента. Машинист спрашивает, куда его сыпать. Нажимайте варианты и смотрите на схему.',
    options: [
      {
        id: 'edge',
        label: 'Сразу у края котлована: ближе возить обратно',
        verdict: 'bad',
        explanation:
          'Кубометр грунта весит больше тонны. Отвал давит на бровку, и стенка может обрушиться вместе с человеком внизу. Экономия на перевозке не стоит такого риска.',
        view: { ...YARD, overlays: ['heap-at-edge'] },
      },
      {
        id: 'aside',
        label: 'В юго-восточный угол, в стороне от проезда',
        verdict: 'good',
        explanation:
          'Отвал далеко от бровки, не мешает миксерам и не занимает место склада. Возить чуть дальше, зато ни одну кучу не придётся перекладывать.',
        view: { ...YARD, overlays: ['heap-right'] },
      },
      {
        id: 'gate',
        label: 'У ворот: легко вывезти лишнее',
        verdict: 'bad',
        explanation:
          'Через ворота идут щебень, арматура и бетон. Куча закроет въезд как раз к первой большой доставке, и миксер будет ждать за деньги.',
        view: {
          ...YARD,
          camera: { target: { x: 10, y: 0.5, z: 16 }, alpha: 1.2, beta: 1, radius: 20 },
          overlays: ['heap-uphill'],
        },
      },
    ],
    limits:
      'Безопасное расстояние от края назначает специалист: оно зависит от грунта, глубины и способа крепления.',
  },
  {
    type: 'parameter',
    id: 'storage-distance',
    title: 'Сколько километров прячется в плохом складе',
    intro:
      'Блоки носят от склада к стене и возвращаются пустыми. Подберите расстояние и число ходок так, чтобы на ходьбу уходило не больше часа в день, но до края котлована осталось не меньше 6 м. Ползунок показывает расстояние до стены, а край котлована на 0,8 м ближе к складу. Работу сокращать нельзя: перенести надо не меньше 2400 кг.',
    controls: [
      { id: 'distance', label: 'От склада до стены', unit: 'м', min: 2, max: 40, step: 2, initial: 30 },
      { id: 'load', label: 'Груз за одну ходку', unit: 'кг', min: 20, max: 100, step: 10, initial: 20 },
    ],
    compute: ({ distance = 30, load = 20 }) => {
      const trips = Math.ceil(2400 / load)
      const path = (2 * distance * trips) / 1000
      const hours = path / 3
      const toEdge = distance - SIZE.pitMargin
      const solved = hours <= 1 && toEdge >= 6
      return {
        outputs: [
          {
            label: 'До края котлована',
            value: toEdge,
            unit: 'м',
            digits: 1,
            formula: 'расстояние до стены − 0,8 м',
          },
          {
            label: 'Ходок в день',
            value: trips,
            unit: 'шт',
            digits: 0,
            formula: '2400 кг ÷ груз, вверх до целого',
          },
          { label: 'Путь', value: path, unit: 'км', digits: 1, formula: '2 × расстояние × ходки' },
          { label: 'Время ходьбы', value: hours, unit: 'ч', digits: 1, formula: 'путь ÷ 3 км/ч' },
        ],
        solved,
        feedback: solved
          ? load > 20
            ? 'Готово. Больше 20 кг за ходку десятки раз в день — уже тележка, а не руки: ей нужен ровный твёрдый проход.'
            : 'Готово. Склад близко, но не у самого края котлована, и ходьба занимает меньше часа.'
          : toEdge < 6
            ? 'Слишком близко: до края котлована меньше 6 м, а тяжёлый поддон давит на бровку. Отодвиньте склад.'
            : 'На ходьбу уходит больше часа. Сократите расстояние или возьмите тележку, чтобы везти больше за раз.',
      }
    },
    view: {
      at: { operation: 'site.facilities' },
      layers: ['terrain', 'site'],
      highlight: ['site.pallets'],
      camera: { target: { x: -1, y: 0, z: 6 }, alpha: -2.3, beta: 0.9, radius: 22 },
      overlays: ['logistics'],
    },
    limits:
      'Скорость 3 км/ч, 2400 кг в день, граница 6 м и порог 20 кг придуманы для задачи. Предел ручного подъёма и отступ от котлована назначают специалисты.',
  },
  {
    type: 'find',
    id: 'find-facilities',
    title: 'Обойдите площадку с проверкой',
    intro: 'Вы приехали на стройку утром. Найдите в сцене то, о чём спрашивают.',
    view: {
      at: { operation: 'site.facilities' },
      layers: ['terrain', 'site'],
      camera: { target: { x: 12, y: 0.5, z: 11 }, alpha: -2, beta: 1, radius: 30 },
    },
    targets: [
      {
        prompt: 'Где проверяют УЗО каждый день?',
        match: { idPrefix: 'site.power-water' },
        explanation:
          'Временный щит стоит у северной границы, рядом бак с водой. Исправность УЗО проверяют ежедневно.',
      },
      {
        prompt: 'Где должны лежать актуальные чертежи?',
        match: { idPrefix: 'site.cabin' },
        explanation: 'В бытовке. Если версии чертежей разные, бригады строят два разных дома.',
      },
      {
        prompt: 'Куда спрятать мешки с цементом от дождя?',
        match: { idPrefix: 'site.store' },
        explanation: 'В закрытый контейнер, на поддон. Цемент схватывается даже от сырого воздуха и пола.',
      },
      {
        prompt: 'Через что машины и люди попадают на площадку?',
        match: { idPrefix: 'site.gate' },
        explanation: 'Ворота и калитка разделены, чтобы пешеход не оказался за сдающим назад грузовиком.',
      },
    ],
  },
]
