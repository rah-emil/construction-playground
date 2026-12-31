import type { StageTask, StageView } from '@/domain/education'

const POOL_VIEW: StageView = {
  at: { operation: 'land.planting' },
  params: { pool: true },
  layers: ['terrain', 'foundation', 'facade', 'openings', 'roof', 'walls', 'landscape'],
  camera: { target: { x: 5.5, y: -0.1, z: -6.2 }, alpha: -1.3, beta: 0.95, radius: 13.5 },
}

export const tasks: StageTask[] = [
  {
    type: 'parameter',
    id: 'terrace-level',
    title: 'Терраса: вода уходит, стол стоит ровно',
    intro:
      'Терраса уходит от дома на 3,5 м. Подберите уклон и ступеньку у двери. Стол длиной 1 м не должен перекоситься больше чем на 2 см, уклон нужен не меньше 1 %, ступенька не меньше 5 см.',
    controls: [
      { id: 'slope', label: 'Уклон от дома', unit: '%', min: 0, max: 4, step: 0.5, initial: 0 },
      { id: 'step', label: 'Ступенька у двери', unit: 'см', min: 0, max: 15, step: 1, initial: 2 },
    ],
    compute: ({ slope = 0, step = 2 }) => {
      const drop = slope * 3.5
      const solved = slope >= 1 && slope <= 2 && step >= 5
      return {
        outputs: [
          {
            label: 'Край террасы ниже двери',
            value: step + drop,
            unit: 'см',
            digits: 1,
            formula: 'ступенька + уклон × 3,5 м',
          },
          { label: 'Перекос стола', value: slope, unit: 'см', digits: 1, formula: 'уклон × 1 м' },
        ],
        solved,
        feedback: solved
          ? 'Готово. Вода уходит, стакан не скользит, а у двери есть запас на сильный ливень.'
          : slope < 1
            ? 'Терраса слишком плоская, вода останется у порога. Добавьте уклон.'
            : slope > 2
              ? 'Вода уйдёт быстро, но стол уже заметно наклонится. Уменьшите уклон.'
              : 'Уклон хорош, но порог низкий. При ветре вода поднимется к двери.',
      }
    },
    view: {
      at: { operation: 'land.terrace' },
      layers: [
        'terrain',
        'soil',
        'earthworks',
        'foundation',
        'facade',
        'insulation',
        'walls',
        'openings',
        'landscape',
      ],
      section: { axis: 'x', position: 4.6 },
      camera: { target: { x: 4.6, y: 0.2, z: -1.7 }, alpha: -0.15, beta: 1.3, radius: 6 },
      overlays: ['terrace-fall'],
    },
    limits:
      'Все три предела учебные. Уклон и порог задают производитель покрытия, узел двери и требования доступности.',
  },
  {
    type: 'choice',
    id: 'pool-now',
    title: 'Бассейн готов, ограды ещё нет',
    intro:
      'Ограждение привезут через неделю. Подрядчик предлагает наполнить бассейн сегодня, чтобы проверить насос. В доме бывают дети. Что решить?',
    options: [
      {
        id: 'watch',
        label: 'Наполнить и попросить взрослых следить',
        verdict: 'bad',
        explanation:
          'Внимание отвлекается, а ребёнок уходит под воду быстро и тихо. Присмотр нужен всегда, но он не заменяет барьер.',
        view: POOL_VIEW,
      },
      {
        id: 'barrier',
        label: 'Сначала закрыть воду барьером со всех сторон',
        verdict: 'good',
        explanation:
          'Барьер даёт время заметить опасность. Для испытания подойдёт надёжное временное ограждение, если его допускает специалист по безопасности.',
        view: { ...POOL_VIEW, overlays: ['pool-barrier'] },
      },
      {
        id: 'film',
        label: 'Наполнить и накрыть обычной плёнкой',
        verdict: 'bad',
        explanation:
          'Обычная плёнка не держит вес. Она ещё и скрывает того, кто провалился. Защитные покрытия существуют, но это отдельные испытанные изделия.',
        view: {
          ...POOL_VIEW,
          camera: { target: { x: 5.5, y: -0.3, z: -6.6 }, alpha: -1.5, beta: 0.85, radius: 10.5 },
        },
      },
    ],
    limits:
      'Высоту, просветы и замок калитки проверяют по требованиям страны. Кипрские правила в этом этапе не подтверждены.',
  },
  {
    type: 'sort',
    id: 'plant-zones',
    title: 'Разделите сад по воде',
    intro:
      'Одна линия полива даёт всем одинаково. Разложите растения и места по двум зонам для сухого климата.',
    buckets: [
      { id: 'dry', label: 'Редкий капельный полив' },
      { id: 'wet', label: 'Частый полив' },
    ],
    items: [
      {
        id: 'lavender',
        label: 'Укоренившаяся лаванда',
        bucketId: 'dry',
        why: 'Привыкла к сухому лету и плохо переносит мокрые корни.',
      },
      { id: 'lawn', label: 'Газон для игр', bucketId: 'wet', why: 'Мелкие корни быстро остаются без воды.' },
      {
        id: 'olive',
        label: 'Взрослая олива',
        bucketId: 'dry',
        why: 'Глубокие корни находят воду сами, частый полив ей не нужен.',
      },
      {
        id: 'pots',
        label: 'Горшки на солнечной террасе',
        bucketId: 'wet',
        why: 'Маленький объём земли высыхает за день.',
      },
      {
        id: 'young',
        label: 'Дерево в первое лето после посадки',
        bucketId: 'wet',
        why: 'Корни ещё не вышли из посадочного кома. Через пару лет его переводят в сухую зону.',
      },
      {
        id: 'rosemary',
        label: 'Укоренившийся розмарин',
        bucketId: 'dry',
        why: 'Ему хватает редкой воды, поэтому он хороший сосед лаванде.',
      },
    ],
  },
]
