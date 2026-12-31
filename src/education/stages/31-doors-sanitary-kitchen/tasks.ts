import type { StageTask, StageView } from '@/domain/education'

const WALL = 4
const UNIT = 0.6
const FRIDGE = 0.7

const DOOR_VIEW: StageView = {
  at: { operation: 'fit.sanitary' },
  layers: ['finishes', 'walls', 'partitions', 'frame', 'openings', 'furniture', 'foundation'],
  section: { axis: 'y', position: 1.1 },
  camera: { target: { x: 6.7, y: 0.3, z: 6.6 }, alpha: -1.57, beta: 0.2, radius: 8 },
}

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'kitchen-wall',
    title: 'Расставьте мойку и плиту',
    intro:
      'Кухня стоит в линию 4 м, как в нашем доме. Холодильник занял 70 см у одного края, от него и считаем. Найдите место мойке и плите: 40 см столешницы у холодильника, 90 см между мойкой и плитой, 40 см за плитой.',
    controls: [
      {
        id: 'sink',
        label: 'Середина мойки от края у холодильника',
        unit: 'м',
        min: 1,
        max: 3.7,
        step: 0.1,
        initial: 2.6,
      },
      {
        id: 'hob',
        label: 'Середина плиты от края у холодильника',
        unit: 'м',
        min: 1,
        max: 3.7,
        step: 0.1,
        initial: 3.3,
      },
    ],
    compute: ({ sink = 2.6, hob = 3.3 }) => {
      const landing = sink - UNIT / 2 - FRIDGE
      const worktop = hob - sink - UNIT
      const side = WALL - hob - UNIT / 2
      const fridge = FRIDGE / 2
      const route = Math.abs(sink - fridge) + Math.abs(hob - sink) + Math.abs(hob - fridge)
      const enough = (value: number, goal: number) => value >= goal - 1e-6
      const solved = enough(landing, 0.4) && enough(worktop, 0.9) && enough(side, 0.4)
      return {
        outputs: [
          {
            label: 'Место у холодильника',
            value: landing * 100,
            unit: 'см',
            digits: 0,
            formula: 'мойка − 30 см − холодильник 70 см',
          },
          {
            label: 'Место между мойкой и плитой',
            value: worktop * 100,
            unit: 'см',
            digits: 0,
            formula: 'плита − мойка − 60 см',
          },
          {
            label: 'Место за плитой',
            value: side * 100,
            unit: 'см',
            digits: 0,
            formula: '400 − плита − 30 см',
          },
          {
            label: 'Полный круг пути',
            value: route,
            unit: 'м',
            digits: 1,
            formula: 'холодильник → мойка → плита → холодильник',
          },
        ],
        solved,
        feedback: solved
          ? 'Удобно: пакет есть куда поставить, доска помещается между водой и огнём, сковорода не упирается в стену.'
          : hob < sink
            ? 'Плита оказалась раньше мойки. Продукты сначала моют и режут, потом жарят: поставьте плиту дальше от холодильника, чем мойку.'
            : worktop < 0.9 - 1e-6
              ? 'Между мойкой и плитой тесно. Это главное рабочее место: раздвиньте их.'
              : landing < 0.4 - 1e-6
                ? 'Некуда поставить продукты из холодильника. Отодвиньте мойку.'
                : 'Плита слишком близко к стене. Подвиньте её к мойке.',
      }
    },
    view: {
      at: { operation: 'fit.kitchen' },
      layers: ['finishes', 'walls', 'partitions', 'frame', 'openings', 'furniture', 'foundation'],
      section: { axis: 'y', position: 2.4 },
      camera: { target: { x: 7.1, y: 0.9, z: 4 }, alpha: -1.4, beta: 1.05, radius: 6.4 },
      overlays: ['kitchen-line'],
    },
    limits:
      'Размеры 40 и 90 см — учебные цели, близкие к американским советам. Кухня в сцене стоит по плану дома и не двигается вместе с ползунками.',
  },
  {
    type: 'choice',
    id: 'bathroom-door',
    title: 'Дверь тесного санузла',
    intro: 'Санузел узкий, коридор тоже. Бабушка живёт с вами и ходит с тростью. Какую дверь выбрать?',
    options: [
      {
        id: 'sliding',
        label: 'Раздвижную, вдоль стены коридора',
        verdict: 'good',
        explanation:
          'Не занимает ни санузел, ни проход, и её можно открыть, даже если человек упал у порога. Цена вопроса: хуже звук и запах, а на стене нельзя поставить шкаф и выключатель.',
        view: { ...DOOR_VIEW, overlays: ['sliding'] },
      },
      {
        id: 'outward',
        label: 'Распашную наружу, в коридор',
        verdict: 'acceptable',
        explanation:
          'В санузле свободно и помочь человеку легко. Но полотно перекрывает узкий коридор и может ударить того, кто идёт мимо.',
        view: { ...DOOR_VIEW, overlays: ['swings-out'] },
      },
      {
        id: 'inward',
        label: 'Распашную внутрь, как обычно',
        verdict: 'bad',
        explanation:
          'Веер полотна занимает пол, где нужно стоять. Если человек упадёт за дверью, он сам её и заблокирует.',
        view: { ...DOOR_VIEW, overlays: ['swings-in'] },
      },
    ],
    limits: 'Требования к доступности и ширине двери проверяет архитектор.',
  },
  {
    type: 'order',
    id: 'finish-line',
    title: 'Последние две недели',
    intro: 'Полы в доме плиточные и уже готовы. Расставьте работы так, чтобы никто не испортил чужую.',
    items: [
      { id: 'protect', label: 'Закрыть готовый пол', why: 'Дальше по нему понесут самое тяжёлое.' },
      { id: 'units', label: 'Собрать шкафы кухни', why: 'Столешницу замеряют по стоящим шкафам.' },
      { id: 'worktop', label: 'Установить столешницу с мойкой', why: 'К мойке подключают воду и слив.' },
      { id: 'plumb', label: 'Подключить воду и слив', why: 'Соединения проверяют, пока они открыты.' },
      {
        id: 'leak',
        label: 'Слить полную мойку и проверить салфеткой',
        why: 'Протечку видно до того, как встанут ящики.',
      },
      {
        id: 'appliances',
        label: 'Задвинуть приборы и включить их вместе',
        why: 'Проверяют и место, и электрическую линию.',
      },
      {
        id: 'papers',
        label: 'Собрать паспорта и показать краны семье',
        why: 'Мастера уедут, а знание останется.',
      },
    ],
    limits:
      'Порядок для плитки. Под ламинатом, который не прикреплён к полу, тяжёлые части кухни могут ставить раньше покрытия: смотрите его инструкцию.',
  },
]
