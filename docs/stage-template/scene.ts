import type { StageOverlays } from '@/domain/education'

export const overlays: StageOverlays = ({ model }) => [
  {
    id: 'example',
    title: 'Пример наложения',
    items: [
      {
        id: 'length',
        dimension: { from: { x: 0, y: 0, z: -1 }, to: { x: model.params.length, y: 0, z: -1 } },
      },
    ],
  },
]
