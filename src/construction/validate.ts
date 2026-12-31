import type { BuildingElement, BuildingModel, LayerId } from '@/domain/building'
import type { BoxPrimitive, Primitive, Vec3 } from '@/domain/geometry'
import { operationIndex } from './operations'
import { isPreExisting } from './timeline'
import { PLOT } from './params'
import { elementsAt } from './timeline'

export interface ModelIssue {
  id: string
  severity: 'error' | 'warning'
  message: string
}

/** Layers whose solid boxes must not go through each other. */
const SOLID_LAYERS: readonly LayerId[] = [
  'foundation',
  'frame',
  'slab',
  'walls',
  'partitions',
  'openings',
  'facade',
]
const TOLERANCE = 0.002

type Bounds = [min: Vec3, max: Vec3]

function boundsOf(p: Primitive): Bounds {
  const around = (points: Vec3[], r: number): Bounds => [
    {
      x: Math.min(...points.map((q) => q.x)) - r,
      y: Math.min(...points.map((q) => q.y)) - r,
      z: Math.min(...points.map((q) => q.z)) - r,
    },
    {
      x: Math.max(...points.map((q) => q.x)) + r,
      y: Math.max(...points.map((q) => q.y)) + r,
      z: Math.max(...points.map((q) => q.z)) + r,
    },
  ]
  switch (p.type) {
    case 'box': {
      const half = p.rotY
        ? { x: Math.hypot(p.size.x, p.size.z) / 2, y: p.size.y / 2, z: Math.hypot(p.size.x, p.size.z) / 2 }
        : { x: p.size.x / 2, y: p.size.y / 2, z: p.size.z / 2 }
      return [
        { x: p.center.x - half.x, y: p.center.y - half.y, z: p.center.z - half.z },
        { x: p.center.x + half.x, y: p.center.y + half.y, z: p.center.z + half.z },
      ]
    }
    case 'cylinder':
      return around([p.from, p.to], 0)
    case 'tube':
      return around(p.points, 0)
    case 'sphere':
      return around([p.center], p.radius)
    case 'prism': {
      const points = p.polygon.flatMap((q) => [
        { ...q, y: p.y0 },
        { ...q, y: p.y1 },
      ])
      return around(points, 0)
    }
    case 'gridSolid':
      return [
        { x: p.x0, y: Math.min(...p.bottom), z: p.z0 },
        { x: p.x1, y: Math.max(...p.top), z: p.z1 },
      ]
  }
}

/** Problem of one primitive: NaN or nothing to draw. */
function shapeProblem(p: Primitive): string | null {
  const [min, max] = boundsOf(p)
  if (![min.x, min.y, min.z, max.x, max.y, max.z].every(Number.isFinite))
    return 'координаты не являются числами'
  switch (p.type) {
    case 'box':
      return Math.min(p.size.x, p.size.y, p.size.z) > 1e-6 ? null : 'нулевой размер'
    case 'cylinder':
      return p.radius > 0 && Math.hypot(p.to.x - p.from.x, p.to.y - p.from.y, p.to.z - p.from.z) > 1e-6
        ? null
        : 'нулевой размер'
    case 'tube':
      return p.radius > 0 && p.points.length > 1 ? null : 'у трубы меньше двух точек'
    case 'sphere':
      return p.radius > 0 ? null : 'нулевой радиус'
    case 'prism':
      return p.polygon.length > 2 && p.y1 > p.y0 ? null : 'нулевой размер'
    case 'gridSolid': {
      const count = (p.nx + 1) * (p.nz + 1)
      if (p.top.length !== count || p.bottom.length !== count) return 'неверное число высот'
      if (p.x1 <= p.x0 || p.z1 <= p.z0) return 'нулевой размер'
      return p.top.some((t, i) => t < p.bottom[i]! - 1e-6) ? 'верх ниже низа' : null
    }
  }
}

function overlapIssues(model: BuildingModel): ModelIssue[] {
  const issues: ModelIssue[] = []
  // Temporary parts share space with later ones on purpose, so the finished house is checked.
  const solids = elementsAt(model, 'complete')
    .filter((e) => SOLID_LAYERS.includes(e.layer))
    .flatMap((e) =>
      e.geometry
        .filter((p): p is BoxPrimitive => p.type === 'box' && !p.rotY)
        .map((p) => ({ e, b: boundsOf(p) })),
    )
    .sort((a, b) => a.b[0].x - b.b[0].x)
  const reported = new Set<string>()
  for (let i = 0; i < solids.length; i++) {
    const { e, b } = solids[i]!
    for (let j = i + 1; j < solids.length; j++) {
      const other = solids[j]!
      if (other.b[0].x > b[1].x - TOLERANCE) break
      if (other.e === e) continue
      const deep = (['x', 'y', 'z'] as const).every(
        (k) => Math.min(b[1][k], other.b[1][k]) - Math.max(b[0][k], other.b[0][k]) > TOLERANCE,
      )
      const key = [e.id, other.e.id].sort().join(' | ')
      if (!deep || reported.has(key)) continue
      reported.add(key)
      issues.push({ id: e.id, severity: 'warning', message: `Пересекается с «${other.e.id}»` })
    }
  }
  return issues
}

function elementIssues(e: BuildingElement): ModelIssue[] {
  const issues: ModelIssue[] = []
  const report = (message: string, severity: ModelIssue['severity'] = 'error') =>
    issues.push({ id: e.id, severity, message })
  const added = operationIndex(e.addedBy)
  const removed = e.removedBy ? operationIndex(e.removedBy) : Infinity
  if (added === undefined) report(`Неизвестная операция «${e.addedBy}»`)
  if (removed === undefined) report(`Неизвестная операция «${e.removedBy}»`)
  // Ground and wild plants exist before all operations, so any of them may remove these.
  if (!isPreExisting(e) && removed <= added) report('Удаляется раньше, чем появляется')
  if (e.geometry.length === 0) report('Нет геометрии')
  for (const p of e.geometry) {
    const problem = shapeProblem(p)
    if (problem) {
      report(`${p.type}: ${problem}`)
      break
    }
    const [min, max] = boundsOf(p)
    if (
      min.x < PLOT.x0 - 0.01 ||
      max.x > PLOT.x1 + 0.01 ||
      min.z < PLOT.z0 - 0.01 ||
      max.z > PLOT.z1 + 0.01
    ) {
      report('Выходит за границу участка')
      break
    }
  }
  for (const line of e.takeoff) {
    if (!Number.isFinite(line.quantity) || line.quantity < 0)
      report(`Неверное количество «${line.itemId}»: ${line.quantity}`)
    if (!line.unit) report(`Нет единицы измерения у «${line.itemId}»`)
  }
  return issues
}

/** Checks of a generated model. Errors break the scene or the estimate, warnings only look wrong. */
export function validateModel(model: BuildingModel): ModelIssue[] {
  const issues: ModelIssue[] = []
  const seen = new Set<string>()
  for (const e of model.elements) {
    if (seen.has(e.id)) issues.push({ id: e.id, severity: 'error', message: 'Повторяется id' })
    seen.add(e.id)
    issues.push(...elementIssues(e))
  }
  return issues.some((i) => i.severity === 'error') ? issues : [...issues, ...overlapIssues(model)]
}
