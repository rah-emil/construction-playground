/** Small hand-made house for checking the engine without the construction module. */
import type { BuildingElement, ElementKind, LayerId } from '../src/domain/building'
import type { MaterialLook } from '../src/domain/catalog'
import type { Overlay } from '../src/domain/education'
import type { PlanPoint, Primitive, Vec3 } from '../src/domain/geometry'
import type { OperationId } from '../src/construction/operations'

const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Primitive => ({
  type: 'box',
  center: v((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: v(x1 - x0, y1 - y0, z1 - z0),
})
const rect = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [
  { x: x0, z: z0 },
  { x: x1, z: z0 },
  { x: x1, z: z1 },
  { x: x0, z: z1 },
]

const LOOKS: Record<string, MaterialLook> = {
  grass: { color: '#8fae6b', pattern: 'grass' },
  soil: { color: '#a98a63', pattern: 'soil' },
  clay: { color: '#b98458', pattern: 'soil' },
  gravel: { color: '#b9b4a8', pattern: 'gravel' },
  concrete: { color: '#bfc1bf', pattern: 'concrete' },
  block: { color: '#cf8f68', pattern: 'block' },
  brick: { color: '#b5583d', pattern: 'brick' },
  steel: { color: '#6d7782', pattern: 'metal' },
  wood: { color: '#d3a86c', pattern: 'wood' },
  eps: { color: '#f0e3c0', pattern: 'insulation' },
  tile: { color: '#dcd8cf', pattern: 'tile' },
  glass: { color: '#9cc7dc', pattern: 'glass' },
  water: { color: '#3f8fc4', pattern: 'water' },
  membrane: { color: '#3b4046', pattern: 'plain' },
  cold: { color: '#2f7fd6', pattern: 'plain' },
  sewer: { color: '#c8682f', pattern: 'plain' },
  leaf: { color: '#6d9a4c', pattern: 'grass' },
  pv: { color: '#1f3358', pattern: 'plain' },
}
export const looks = (id?: string, kind?: ElementKind): MaterialLook =>
  LOOKS[id ?? ''] ?? (kind === 'terrain' ? LOOKS.grass! : { color: '#b8bec4', pattern: 'plain' })

const element = (
  id: string,
  kind: ElementKind,
  layer: LayerId,
  addedBy: OperationId,
  materialId: string,
  geometry: Primitive[],
): BuildingElement => ({
  id,
  kind,
  layer,
  addedBy,
  materialId,
  geometry,
  name: { ru: id, en: id },
  description: '',
  takeoff: [],
})

function ground(pit: boolean): BuildingElement[] {
  const n = 60
  const heights = (f: (x: number, z: number) => number): number[] => {
    const out: number[] = []
    for (let iz = 0; iz <= n; iz++) for (let ix = 0; ix <= n; ix++) out.push(f(-7.5 + ix / 2, -11 + iz / 2))
    return out
  }
  const hole = (x: number, z: number, y: number): number =>
    pit && x >= -1 && x <= 16 && z >= -1 && z <= 10.5 ? Math.min(y, -1) : y
  const relief = (x: number, z: number): number =>
    -0.3 + 0.12 * Math.sin(x * 0.3) * Math.cos(z * 0.25) * (z > 12 ? 1 : 0.2)
  const grid = (top: number[], bottom: number[]): Primitive => ({
    type: 'gridSolid',
    x0: -7.5,
    z0: -11,
    x1: 22.5,
    z1: 19,
    nx: n,
    nz: n,
    top,
    bottom,
  })
  const topsoil = heights((x, z) => hole(x, z, relief(x, z) - 0.25))
  const clay = heights(() => -2.2)
  return [
    element('terrain', 'terrain', 'terrain', 'site.clear', 'grass', [
      grid(
        heights((x, z) => hole(x, z, relief(x, z))),
        topsoil,
      ),
    ]),
    element('soil.sand', 'soil-layer', 'soil', 'site.clear', 'soil', [grid(topsoil, clay)]),
    element('soil.clay', 'soil-layer', 'soil', 'site.clear', 'clay', [
      grid(
        clay,
        heights(() => -4),
      ),
    ]),
    element('water', 'groundwater', 'water', 'site.clear', 'water', [
      grid(
        heights(() => -3.2),
        heights(() => -3.9),
      ),
    ]),
  ]
}

function foundation(): BuildingElement[] {
  const bars: Primitive[] = []
  for (const y of [-0.24, -0.06]) {
    for (let x = 0.1; x < 15; x += 0.2)
      bars.push({ type: 'cylinder', from: v(x, y, 0.05), to: v(x, y, 9.55), radius: 0.007 })
    for (let z = 0.1; z < 9.6; z += 0.2)
      bars.push({ type: 'cylinder', from: v(0.05, y, z), to: v(14.95, y, z), radius: 0.007 })
  }
  return [
    element('fnd.gravel', 'foundation', 'foundation', 'fnd.gravel', 'gravel', [
      box(-0.5, -1, -0.5, 15.5, -0.4, 10.1),
    ]),
    element('fnd.slab', 'foundation', 'foundation', 'fnd.pour', 'concrete', [
      { type: 'prism', polygon: rect(0, 0, 15, 9.6), holes: [rect(11, 6, 11.5, 6.5)], y0: -0.3, y1: 0 },
    ]),
    element('fnd.rebar', 'rebar', 'rebar', 'fnd.rebar', 'steel', bars),
    element('sewer.main', 'pipe', 'sewer', 'ug.sleeves', 'sewer', [
      {
        type: 'tube',
        radius: 0.055,
        points: [v(11.2, 1, 6.2), v(11.2, -0.6, 6.2), v(11.2, -0.65, 3), v(17, -0.8, 3), v(17, -0.9, -6)],
      },
    ]),
  ]
}

function frame(): BuildingElement[] {
  const list: BuildingElement[] = []
  ;[0.15, 5, 10, 14.85].forEach((x, i) =>
    [0.15, 4.8, 9.45].forEach((z, j) =>
      list.push(
        element(`column.${'ABC'[j]}${i + 1}`, 'column', 'frame', 'frame.column-pour', 'concrete', [
          box(x - 0.15, 0, z - 0.15, x + 0.15, 2.9, z + 0.15),
        ]),
      ),
    ),
  )
  list.push(
    element('slab.roof', 'concrete-slab', 'slab', 'slab.pour', 'concrete', [
      { type: 'prism', polygon: rect(0, 0, 15, 9.6), y0: 2.9, y1: 3.1 },
    ]),
    element('formwork.edge', 'formwork', 'formwork', 'slab.formwork', 'wood', [
      box(-0.05, 2.85, -0.05, 15.05, 3.15, 0),
      box(15, 2.85, -0.05, 15.05, 3.15, 9.65),
    ]),
  )
  return list
}

function walls(): BuildingElement[] {
  const south: Primitive[] = [
    box(0.3, 0, 0, 2, 2.9, 0.25),
    box(2, 0, 0, 4, 0.9, 0.25),
    box(2, 2.4, 0, 4, 2.9, 0.25),
    box(4, 0, 0, 4.85, 2.9, 0.25),
    box(5.15, 0, 0, 6, 2.9, 0.25),
    box(6, 2.4, 0, 9, 2.9, 0.25),
    box(9, 0, 0, 14.7, 2.9, 0.25),
  ]
  const single: Primitive[] = []
  for (let row = 0; row < 14; row++) {
    for (let i = 0; i < 9; i++) {
      const x = 5 + i * 0.5 + (row % 2) * 0.25
      single.push(box(x, row * 0.2, 4.9, x + 0.49, row * 0.2 + 0.19, 5.0))
    }
  }
  return [
    element('wall.south', 'wall', 'walls', 'walls.to-beam', 'block', south),
    element('wall.north', 'wall', 'walls', 'walls.to-beam', 'block', [box(0.3, 0, 9.35, 14.7, 2.9, 9.6)]),
    element('wall.east', 'wall', 'walls', 'walls.to-beam', 'brick', [box(14.75, 0, 0.3, 15, 2.9, 9.3)]),
    element('wall.west', 'wall', 'walls', 'walls.to-beam', 'block', [box(0, 0, 0.3, 0.25, 2.9, 9.3)]),
    element('partition.1', 'partition', 'partitions', 'walls.partitions', 'block', single),
    element('window.1', 'window', 'openings', 'windows.frames', 'glass', [box(2, 0.9, 0.1, 4, 2.4, 0.13)]),
    element('window.2', 'window', 'openings', 'windows.frames', 'glass', [box(6, 0, 0.1, 9, 2.4, 0.13)]),
  ]
}

function rest(): BuildingElement[] {
  const parapet: Primitive = {
    type: 'prism',
    polygon: rect(0, 0, 15, 9.6),
    holes: [rect(0.2, 0.2, 14.8, 9.4)],
    y0: 3.1,
    y1: 3.6,
  }
  return [
    element('water.cold', 'pipe', 'plumbing', 'mep.water', 'cold', [
      {
        type: 'tube',
        radius: 0.02,
        points: [
          v(17, -0.7, -4),
          v(9.5, -0.7, -4),
          v(9.5, 0.3, 0.6),
          v(9.5, 0.3, 6),
          v(13, 0.3, 6),
          v(13, 1.1, 6),
        ],
      },
    ]),
    element('duct.1', 'duct', 'ventilation', 'mep.ventilation', 'steel', [
      { type: 'tube', radius: 0.08, points: [v(3, 2.7, 1), v(3, 2.7, 6), v(12, 2.7, 6)] },
    ]),
    element('roof.insulation', 'insulation', 'insulation', 'roof.insulation', 'eps', [
      box(0.2, 3.1, 0.2, 14.8, 3.26, 9.4),
    ]),
    element('roof.membrane', 'membrane', 'waterproofing', 'roof.membrane', 'membrane', [
      box(0.2, 3.26, 0.2, 14.8, 3.27, 9.4),
    ]),
    element('roof.parapet', 'wall', 'roof', 'roof.parapet', 'block', [parapet]),
    element('floor.tile', 'floor-layer', 'finishes', 'fin.floors', 'tile', [
      box(0.25, 0, 0.25, 14.75, 0.12, 9.35),
    ]),
    element('facade.eps', 'facade-layer', 'facade', 'fac.insulation', 'eps', [
      box(-0.1, -0.2, 9.6, 15.1, 3.6, 9.7),
      box(-0.1, -0.2, -0.1, 0, 3.6, 9.6),
    ]),
    element(
      'solar.1',
      'solar-panel',
      'solar',
      'solar.pv',
      'pv',
      [0, 1, 2, 3].map((i): Primitive => ({
        type: 'box',
        center: v(4 + i * 1.3, 3.6, 5),
        size: v(1.1, 0.04, 1.7),
      })),
    ),
    element(
      'terrace',
      'paving',
      'landscape',
      'land.terrace',
      'wood',
      Array.from({ length: 20 }, (_, i) => box(3, -0.25, -3 + i * 0.15, 12, -0.12, -2.86 + i * 0.15)),
    ),
    element('tree.1', 'plant', 'landscape', 'land.planting', 'leaf', [
      { type: 'cylinder', from: v(-4, -0.4, -6), to: v(-4, 1.4, -6), radius: 0.12, radiusTo: 0.08 },
      { type: 'sphere', center: v(-4, 2.4, -6), radius: 1.2 },
    ]),
    element('tree.2', 'plant', 'landscape', 'land.planting', 'leaf', [
      { type: 'cylinder', from: v(19, -0.4, 14), to: v(19, 3.6, 14), radius: 1.1, radiusTo: 0 },
    ]),
    element('box.turned', 'furniture', 'furniture', 'fit.kitchen', 'wood', [
      { type: 'box', center: v(12, 0.5, 2.5), size: v(1.6, 0.75, 0.8), rotY: 30 },
    ]),
  ]
}

export const contents = {
  empty: ground(false),
  foundation: [...ground(true), ...foundation()],
  frame: [...ground(true), ...foundation(), ...frame()],
  house: [
    ...ground(true),
    element('backfill', 'soil-layer', 'soil', 'ug.backfill', 'soil', [
      {
        type: 'prism',
        polygon: rect(-1, -1, 16, 10.5),
        holes: [rect(-0.5, -0.5, 15.5, 10.1)],
        y0: -1,
        y1: -0.3,
      },
    ]),
    ...foundation(),
    ...frame().filter((e) => e.kind !== 'formwork'),
    ...walls(),
    ...rest(),
  ],
}

export const overlays: Overlay[] = [
  {
    id: 'load',
    title: 'Нагрузки',
    items: [
      {
        id: 'roof',
        label: 'Нагрузка от кровли',
        arrow: { from: v(7, 5.4, 4.8), to: v(7, 3.7, 4.8), width: 0.12 },
      },
      {
        id: 'column',
        label: 'Сила в колонне',
        labelAt: v(5, 1.5, 4.8),
        arrow: { from: v(5, 2.8, 4.8), to: v(5, 0.1, 4.8), flow: true, width: 0.1 },
      },
      {
        id: 'heat',
        label: 'Поток тепла',
        look: { color: '#e08a1e', pattern: 'plain' },
        arrow: { from: v(13, 1.5, 3), to: v(17.5, 1.5, 3), flow: true, width: 0.14 },
      },
      {
        id: 'zone',
        label: 'Зона опирания',
        geometry: [box(-1, -1.4, -1, 1, -0.4, 1)],
        look: { color: '#f2a33a', pattern: 'plain', opacity: 0.45 },
      },
      { id: 'window', dimension: { from: v(2, 2.65, -0.15), to: v(4, 2.65, -0.15) } },
      ...[0, 1, 2, 3, 4, 5].map((i) => ({
        id: `n${i}`,
        label: `Подпись ${i + 1}`,
        labelAt: v(9 + i * 0.35, 1.2, 0),
      })),
    ],
  },
]
