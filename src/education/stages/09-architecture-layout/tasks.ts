import type { StageTask, StageView } from '@/domain/education'
import { litShare, sunHours } from './sun'

const SUN: StageView = {
  at: 'complete',
  layers: [
    'terrain',
    'landscape',
    'walls',
    'facade',
    'roof',
    'openings',
    'frame',
    'slab',
    'partitions',
    'finishes',
  ],
  camera: { target: { x: 7.5, y: 4.5, z: 3 }, alpha: -0.75, beta: 1.12, radius: 52 },
  overlays: ['sun-path'],
}

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'overhang',
    title: 'Поймайте лето козырьком',
    intro:
      'Поверните дом и подберите козырёк над южным окном. Летнее солнце считаем в «полных часах»: один такой час — это час, когда лучи бьют прямо в стекло и освещают его целиком. Если солнце светит вскользь или на часть окна, час засчитывается частично. За июньский день должно набраться не больше 0,3 полного часа, а в декабрьский полдень освещённой должна остаться хотя бы половина окна.',
    controls: [
      {
        id: 'orientation',
        label: 'Поворот дома по часовой стрелке',
        unit: '°',
        min: -90,
        max: 90,
        step: 15,
        initial: 60,
      },
      { id: 'depth', label: 'Вылет козырька', unit: 'м', min: 0, max: 3, step: 0.25, initial: 0.5 },
    ],
    compute: ({ orientation = 60, depth = 0.5 }) => {
      const summer = sunHours(6, orientation, depth)
      const winter = litShare(12, 12, orientation, depth) * 100
      const solved = summer <= 0.3 && winter >= 50
      return {
        outputs: [
          {
            label: 'Июнь: полных часов солнца за день',
            value: summer,
            unit: 'ч',
            digits: 2,
            formula: 'сумма (освещённая доля × косинус угла падения × 0,5 ч)',
          },
          {
            label: 'Декабрь, полдень: освещено',
            value: winter,
            unit: '% окна',
            digits: 0,
            formula: '1 − (вылет × tg высоты ÷ cos поворота − 0,3) ÷ 2,4',
          },
        ],
        solved,
        feedback: solved
          ? 'Летнее солнце почти всё осталось на козырьке, зимнее прошло под ним. По часам лучи ещё могут задевать стекло довольно долго, но вскользь и по краю, поэтому тепла от них мало.'
          : summer > 0.3 && Math.abs(orientation) > 30
            ? 'Стена смотрит вбок, и солнце светит ей почти в лицо. Козырёк тут слаб: сначала поверните дом.'
            : summer > 0.3
              ? 'Летом ещё светит. Увеличьте вылет.'
              : 'Летом хорошо, но зимой в комнате темно. Козырёк слишком длинный или стена отвёрнута от полудня.',
      }
    },
    toParams: ({ orientation = 60 }) => ({ orientation }),
    view: SUN,
    limits:
      'Окно высотой 2,4 м, козырёк на 0,3 м выше него и бесконечно длинный. Полный час — мера тепла от прямых лучей, а не время, когда солнце видно в окне. Облака, отражённый свет, деревья и соседние дома не учтены.',
  },
  {
    type: 'choice',
    id: 'turn-choice',
    title: 'Куда повернуть гостиную?',
    intro:
      'Участок позволяет повернуть дом. Семья бывает в гостиной днём и вечером круглый год. Что выбрать для больших окон?',
    options: [
      {
        id: 'west',
        label: 'Запад: закат каждый вечер',
        verdict: 'bad',
        explanation:
          'Солнце низкое и тёплое как раз после жаркого дня. Козырёк от него не спасает: понадобятся ставни, жалюзи или меньшее окно.',
        view: { ...SUN, params: { orientation: 90 } },
      },
      {
        id: 'south',
        label: 'Юг с козырьком',
        verdict: 'good',
        explanation:
          'Летом солнце в полдень высоко и остаётся на козырьке. Зимой оно опускается и греет пол. Один неподвижный элемент работает в оба сезона.',
        view: { ...SUN, params: { orientation: 0 } },
      },
      {
        id: 'north',
        label: 'Север: никогда не жарко',
        verdict: 'acceptable',
        explanation:
          'Свет ровный, летом спокойнее. Но зимой прямого солнца не будет, и комнату придётся больше греть.',
        view: { ...SUN, params: { orientation: 180 } },
      },
    ],
  },
  {
    type: 'find',
    id: 'wet-core',
    title: 'Найдите решения на плане',
    intro: 'Щёлкните по элементам дома, которые отвечают на вопросы.',
    view: {
      at: 'complete',
      layers: ['terrain', 'walls', 'partitions', 'openings', 'finishes', 'furniture', 'facade', 'frame'],
      section: { axis: 'y', position: 1.3 },
      camera: { target: { x: 7.5, y: 0.2, z: 4.6 }, alpha: -Math.PI / 2, beta: 0.22, radius: 25 },
    },
    targets: [
      {
        prompt: 'Стена, которую делят два санузла',
        match: { idPrefix: 'partition.bathrooms' },
        explanation:
          'Трубы двух комнат встречаются в одном месте. Короче сеть, один стояк, меньше шума в спальнях.',
      },
      {
        prompt: 'Самое большое окно, выходящее на террасу',
        match: { idPrefix: 'window.living-terrace' },
        explanation: 'Оно смотрит на юг. Летом его закрывает пергола, зимой солнце проходит внутрь.',
      },
      {
        prompt: 'Обеденный стол рядом с кухней',
        match: { idPrefix: 'furniture.dining' },
        explanation: 'Горячую кастрюлю несут три шага, а не через коридор.',
      },
    ],
  },
]
