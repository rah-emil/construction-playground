import type { Overlay, OverlayItem, StageOverlays } from '@/domain/education'
import type { MaterialLook } from '@/domain/catalog'

const WATER: MaterialLook = { color: '#2f7fb8', pattern: 'plain' }
const LOAD: MaterialLook = { color: '#c2410c', pattern: 'plain' }
const HEAT: MaterialLook = { color: '#d97706', pattern: 'plain' }
const FAULT: MaterialLook = { color: '#b91c1c', pattern: 'plain' }
/** Plane of the cut used by the substages, m. */
const CUT_X = 7.4
const GROUND = -0.3

export const overlays: StageOverlays = ({ model, environment }) => {
  const { length, width } = model.params

  // Labels of the soil layers on the cut, from the real profile of the chosen environment.
  const soilItems: OverlayItem[] = []
  let top = GROUND
  for (const [index, layer] of environment.soil.layers.entries()) {
    const last = index === environment.soil.layers.length - 1
    const middle = last ? top - 0.8 : top - layer.thickness / 2
    // The topsoil of the working area is already stripped, so its label would point at nothing.
    if (index > 0)
      soilItems.push({
        id: `soil-${index}`,
        label: layer.name.ru,
        labelAt: { x: CUT_X, y: middle, z: 3 + index * 1.6 },
      })
    top -= layer.thickness
  }
  const waterLevel = GROUND - environment.site.groundwaterDepth
  soilItems.push({
    id: 'water-level',
    label: `Уровень воды: ${environment.site.groundwaterDepth.toFixed(1).replace('.', ',')} м от земли`,
    labelAt: { x: CUT_X, y: waterLevel, z: -3.5 },
    geometry: [
      {
        type: 'tube',
        radius: 0.03,
        points: [
          { x: CUT_X, y: waterLevel, z: -5 },
          { x: CUT_X, y: waterLevel, z: width + 5 },
        ],
      },
    ],
    look: WATER,
  })

  const columnRows = [0.15, width / 2, width - 0.15]
  const loadItems: OverlayItem[] = columnRows.flatMap((z, row) => [
    {
      id: `load-${row}`,
      label: row === 0 ? 'Нагрузка от колонны' : undefined,
      arrow: { from: { x: CUT_X, y: 1.7, z }, to: { x: CUT_X, y: 0.1, z }, flow: true, width: 0.09 },
      look: LOAD,
    },
    ...[-0.9, 0, 0.9].map((shift, i) => ({
      id: `reaction-${row}-${i}`,
      label: row === 1 && i === 2 ? 'Отпор грунта' : undefined,
      arrow: {
        from: { x: CUT_X, y: -1.9, z: z + shift },
        to: { x: CUT_X, y: -0.95, z: z + shift },
        width: 0.05,
      },
      look: { color: '#4d7c0f', pattern: 'plain' } as MaterialLook,
    })),
  ])

  const list: Overlay[] = [
    { id: 'soil-section', title: 'Слои грунта и вода', items: soilItems },
    {
      id: 'capillary',
      title: 'Капиллярный подъём воды',
      items: [2, 5.5, 9, 12.5].map((x, i) => ({
        id: `capillary-${i}`,
        label: i === 1 ? 'Вода поднимается по порам грунта и останавливается у щебня' : undefined,
        arrow: { from: { x, y: -2.2, z: -0.6 }, to: { x, y: -0.95, z: -0.6 }, flow: true, width: 0.05 },
        look: WATER,
      })),
    },
    {
      id: 'layer-names',
      title: 'Слои под плитой',
      items: [
        { id: 'membrane', label: 'Мембрана', labelAt: { x: CUT_X, y: -0.22, z: 2.2 } },
        { id: 'blinding', label: 'Бетонная подготовка', labelAt: { x: CUT_X, y: -0.36, z: 1.2 } },
        { id: 'gravel', label: 'Щебень', labelAt: { x: CUT_X, y: -0.5, z: 2.4 } },
        { id: 'rib', label: 'Место ребра плиты', labelAt: { x: CUT_X, y: -0.45, z: 0.25 } },
      ],
    },
    {
      id: 'concrete-pressure',
      title: 'Давление бетона на щит',
      items: [0.12, 0.3, 0.5].map((depth, i) => ({
        id: `pressure-${i}`,
        label: i === 2 ? 'Чем глубже, тем сильнее давит бетон' : undefined,
        arrow: {
          from: { x: 1.8 + i * 0.6, y: -depth, z: 0.2 + depth * 1.6 },
          to: { x: 1.8 + i * 0.6, y: -depth, z: 0.03 },
          width: 0.04,
        },
        look: LOAD,
      })),
    },
    {
      id: 'starter-labels',
      title: 'Что есть что в каркасе',
      items: [
        { id: 'starters', label: 'Выпуски под колонну A1', labelAt: { x: 0.15, y: 0.9, z: 0.15 } },
        { id: 'mesh', label: 'Верхняя и нижняя сетки', labelAt: { x: 3.4, y: -0.05, z: 2.6 } },
        { id: 'rib', label: 'Каркас ребра с хомутами', labelAt: { x: 2.4, y: -0.4, z: 0.25 } },
      ],
    },
    {
      id: 'cover',
      title: 'Защитный слой',
      items: [
        {
          id: 'side',
          label: 'Защитный слой: бетон между сталью и поверхностью',
          labelAt: { x: CUT_X, y: 0.14, z: 0.1 },
          arrow: {
            from: { x: CUT_X + 0.02, y: 0.12, z: 0.03 },
            to: { x: CUT_X + 0.02, y: -0.1, z: 0.03 },
            width: 0.012,
          },
          look: FAULT,
        },
        {
          id: 'size',
          dimension: {
            from: { x: CUT_X + 0.03, y: -0.62, z: 0 },
            to: { x: CUT_X + 0.03, y: -0.62, z: 0.05 },
            text: '50 мм (учебное)',
          },
        },
        { id: 'stirrup', label: 'Хомут', labelAt: { x: CUT_X, y: -0.33, z: 0.45 } },
        { id: 'bar', label: 'Продольный стержень', labelAt: { x: CUT_X, y: -0.52, z: 0.25 } },
      ],
    },
    {
      id: 'vibration',
      title: 'Глубинный вибратор',
      items: [
        {
          id: 'poker',
          label: 'Вибратор опускают вертикально и медленно поднимают',
          labelAt: { x: 4, y: 1.7, z: 2.2 },
          geometry: [
            {
              type: 'cylinder',
              from: { x: 4, y: -0.12, z: 2.2 },
              to: { x: 4, y: 0.35, z: 2.2 },
              radius: 0.05,
            },
            {
              type: 'tube',
              radius: 0.025,
              points: [
                { x: 4, y: 0.35, z: 2.2 },
                { x: 4, y: 1.3, z: 2.2 },
                { x: 3.2, y: 1.5, z: 2 },
              ],
            },
          ],
          look: { color: '#334155', pattern: 'metal' },
        },
        ...[-0.3, 0.3].map((shift, i) => ({
          id: `air-${i}`,
          label: i === 1 ? 'Воздух выходит' : undefined,
          arrow: {
            from: { x: 4 + shift, y: 0.02, z: 2.2 },
            to: { x: 4 + shift, y: 0.8, z: 2.2 },
            flow: true,
            width: 0.03,
          },
          look: WATER,
        })),
      ],
    },
    {
      id: 'evaporation',
      title: 'Потеря воды',
      items: [
        ...[3, 7.5, 12].map((x, i) => ({
          id: `vapour-${i}`,
          label: i === 1 ? 'Вода стремится испариться' : undefined,
          arrow: { from: { x, y: 0.1, z: 4.8 }, to: { x, y: 1.7, z: 4.8 }, flow: true, width: 0.05 },
          look: WATER,
        })),
        {
          id: 'wind',
          label: `Солнце и ветер: до ${Math.round(environment.climate.maxTemperature)} °C летом`,
          labelAt: { x: 12, y: 2.6, z: 1 },
          arrow: { from: { x: 15, y: 2.2, z: 1 }, to: { x: 10.5, y: 0.7, z: 1 }, flow: true, width: 0.07 },
          look: HEAT,
        },
      ],
    },
    { id: 'load-path', title: 'Путь нагрузки', items: loadItems },
    {
      id: 'settlement',
      title: 'Неравномерная осадка (преувеличено)',
      items: [
        {
          id: 'level',
          label: 'Было ровно',
          labelAt: { x: length / 2, y: 0.75, z: -1.2 },
          geometry: [
            {
              type: 'tube',
              radius: 0.03,
              points: [
                { x: 0, y: 0.5, z: -1.2 },
                { x: length, y: 0.5, z: -1.2 },
              ],
            },
          ],
          look: WATER,
        },
        {
          id: 'tilt',
          label: 'Один угол просел сильнее',
          labelAt: { x: length, y: -0.4, z: -1.2 },
          geometry: [
            {
              type: 'tube',
              radius: 0.04,
              points: [
                { x: 0, y: 0.45, z: -1.2 },
                { x: length * 0.6, y: 0.4, z: -1.2 },
                { x: length, y: -0.2, z: -1.2 },
              ],
            },
          ],
          look: FAULT,
        },
      ],
    },
  ]
  return list
}
