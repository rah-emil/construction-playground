import { describe, expect, it } from 'vitest'
import type { GridSolidPrimitive, PlanPoint, Primitive } from '@/domain/geometry'
import { boundsOf, buildMeshData, buildSectionCap, visibleIndices, type MeshData } from '@/engine/geometry'
import { sidesFor } from '@/engine/geometry/round'
import { signedArea, triangulate } from '@/engine/geometry/triangulate'

type V = [number, number, number]
const at = (a: Float32Array, i: number): V => [a[i * 3]!, a[i * 3 + 1]!, a[i * 3 + 2]!]
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

/** Positive only when every front face (left-handed, as Babylon draws it) looks outwards. */
function volume(mesh: MeshData): number {
  let sum = 0
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => at(mesh.positions, mesh.indices[i + k]!)) as [V, V, V]
    sum -= dot(a, cross(b, c)) / 6
  }
  return sum
}

/** Closed surface: every directed edge has its opposite. */
function openEdges(mesh: MeshData): number {
  const count = new Map<string, number>()
  const key = (i: number): string =>
    at(mesh.positions, i)
      .map((v) => (Math.round(v * 1e4) / 1e4 + 0).toFixed(4))
      .join()
  for (let i = 0; i < mesh.indices.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const a = key(mesh.indices[i + k]!)
      const b = key(mesh.indices[i + ((k + 1) % 3)]!)
      if (a === b) continue
      count.set(`${a}|${b}`, (count.get(`${a}|${b}`) ?? 0) + 1)
      count.set(`${b}|${a}`, (count.get(`${b}|${a}`) ?? 0) - 1)
    }
  }
  return [...count.values()].filter((n) => n !== 0).length
}

/** Area of a cut face. */
const area = (mesh: MeshData | null): number => {
  let sum = 0
  if (!mesh) return 0
  check(mesh)
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => at(mesh.positions, mesh.indices[i + k]!)) as [V, V, V]
    sum += Math.hypot(...cross(sub(b, a), sub(c, a))) / 2
  }
  return sum
}

function check(mesh: MeshData): void {
  for (let i = 0; i < mesh.normals.length / 3; i++)
    expect(Math.hypot(...at(mesh.normals, i))).toBeCloseTo(1, 4)
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => mesh.indices[i + k]!) as V
    const face = cross(
      sub(at(mesh.positions, c), at(mesh.positions, a)),
      sub(at(mesh.positions, b), at(mesh.positions, a)),
    )
    for (const v of [a, b, c]) expect(dot(face, at(mesh.normals, v))).toBeGreaterThan(-1e-7)
  }
  for (const v of [...mesh.positions, ...mesh.uvs, ...mesh.edges]) expect(Number.isFinite(v)).toBe(true)
}

const ngon = (radius: number): number => {
  const n = sidesFor(radius)
  return (n / 2) * Math.sin((2 * Math.PI) / n) * radius * radius
}

function closed(primitive: Primitive, expected: number, digits = 4): MeshData {
  const mesh = buildMeshData([primitive])
  check(mesh)
  expect(openEdges(mesh)).toBe(0)
  expect(volume(mesh)).toBeCloseTo(expected, digits)
  return mesh
}

describe('box', () => {
  it('has the right volume, also when rotated', () => {
    closed({ type: 'box', center: { x: 3, y: 1, z: -2 }, size: { x: 2, y: 0.5, z: 0.3 } }, 0.3)
    closed({ type: 'box', center: { x: 3, y: 1, z: -2 }, size: { x: 2, y: 0.5, z: 0.3 }, rotY: 30 }, 0.3)
  })
  it('keeps textures in metres', () => {
    const mesh = buildMeshData([{ type: 'box', center: { x: 0, y: 0, z: 0 }, size: { x: 4, y: 2, z: 3 } }])
    const u = [...mesh.uvs].filter((_, i) => i % 2 === 0)
    expect(Math.max(...u) - Math.min(...u)).toBeCloseTo(4)
  })
})

describe('cylinder, cone, sphere', () => {
  it('cylinder in any direction', () => {
    for (const to of [
      { x: 0, y: 3, z: 0 },
      { x: 3, y: 0, z: 0 },
      { x: 1, y: -2, z: 2 },
    ]) {
      closed({ type: 'cylinder', from: { x: 0, y: 0, z: 0 }, to, radius: 0.3 }, ngon(0.3) * 3)
    }
  })
  it('cone and truncated cone', () => {
    const base = {
      type: 'cylinder',
      from: { x: 0, y: 0, z: 0 },
      to: { x: 0, y: 2, z: 0 },
      radius: 0.5,
    } as const
    closed({ ...base, radiusTo: 0 }, (ngon(0.5) * 2) / 3)
    closed({ ...base, radiusTo: 0.25 }, (ngon(0.5) * 2 * (1 + 0.5 + 0.25)) / 3)
  })
  it('sphere', () => {
    const mesh = buildMeshData([{ type: 'sphere', center: { x: 1, y: 1, z: 1 }, radius: 1 }])
    check(mesh)
    expect(volume(mesh)).toBeGreaterThan(4.05)
    expect(volume(mesh)).toBeLessThan((4 / 3) * Math.PI)
  })
})

describe('tube', () => {
  it('straight pipe is a cylinder', () => {
    closed(
      {
        type: 'tube',
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 4, y: 0, z: 0 },
        ],
        radius: 0.05,
      },
      ngon(0.05) * 4,
      6,
    )
  })
  it('bends keep the section and stay closed', () => {
    const points = [
      { x: 0, y: 0, z: 0 },
      { x: 3, y: 0, z: 0 },
      { x: 3, y: 2, z: 0 },
      { x: 3, y: 2, z: 4 },
      { x: 3, y: 2, z: 4 },
    ]
    const mesh = buildMeshData([{ type: 'tube', points, radius: 0.05 }])
    check(mesh)
    expect(openEdges(mesh)).toBe(0)
    expect(volume(mesh) / (ngon(0.05) * 9)).toBeGreaterThan(0.97)
    expect(volume(mesh) / (ngon(0.05) * 9)).toBeLessThan(1.001)
  })
})

describe('prism', () => {
  const rect = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [
    { x: x0, z: z0 },
    { x: x1, z: z0 },
    { x: x1, z: z1 },
    { x: x0, z: z1 },
  ]
  it('ignores the direction of the outline', () => {
    closed({ type: 'prism', polygon: rect(0, 0, 4, 3), y0: 1, y1: 1.2 }, 2.4)
    closed({ type: 'prism', polygon: rect(0, 0, 4, 3).reverse(), y0: 1, y1: 1.2 }, 2.4)
  })
  it('concave outline', () => {
    const polygon = [
      { x: 0, z: 0 },
      { x: 5, z: 0 },
      { x: 5, z: 1 },
      { x: 1, z: 1 },
      { x: 1, z: 4 },
      { x: 0, z: 4 },
    ]
    closed({ type: 'prism', polygon, y0: 0, y1: 2 }, 16)
  })
  it('several holes, any direction', () => {
    const holes = [rect(1, 1, 2, 2), rect(3, 1, 4, 2).reverse(), rect(1, 3, 4, 4), rect(6, 0.5, 7, 4.5)]
    closed({ type: 'prism', polygon: rect(0, 0, 8, 5), holes, y0: 0, y1: 0.5 }, (40 - 1 - 1 - 3 - 4) * 0.5)
  })
  it('many holes in a grid', () => {
    const holes: PlanPoint[][] = []
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) holes.push(rect(i + 0.2, j + 0.2, i + 0.8, j + 0.8))
    closed({ type: 'prism', polygon: rect(0, 0, 6, 4), holes, y0: 0, y1: 1 }, 24 - 24 * 0.36)
  })
  it('round hole', () => {
    const ring = Array.from({ length: 24 }, (_, i) => ({
      x: 2 + Math.cos((i / 24) * Math.PI * 2),
      z: 2 + Math.sin((i / 24) * Math.PI * 2),
    }))
    closed(
      { type: 'prism', polygon: rect(0, 0, 4, 4), holes: [ring], y0: 0, y1: 1 },
      16 - Math.abs(signedArea(ring)),
    )
  })
  it('collinear points do not break triangulation', () => {
    const polygon = [
      { x: 0, z: 0 },
      { x: 1, z: 0 },
      { x: 2, z: 0 },
      { x: 2, z: 2 },
      { x: 0, z: 2 },
      { x: 0, z: 1 },
    ]
    const { triangles, points } = triangulate(polygon)
    const area = triangles.reduce((s, t) => s + signedArea(t.map((i) => points[i]!)), 0)
    expect(area).toBeCloseTo(4)
    closed({ type: 'prism', polygon, y0: 0, y1: 1 }, 4)
  })
})

describe('gridSolid', () => {
  const grid = (
    nx: number,
    nz: number,
    top: (x: number, z: number) => number,
    bottom: (x: number, z: number) => number,
  ): GridSolidPrimitive => {
    const heights = (f: (x: number, z: number) => number): number[] => {
      const out: number[] = []
      for (let iz = 0; iz <= nz; iz++) for (let ix = 0; ix <= nx; ix++) out.push(f(ix, iz))
      return out
    }
    return {
      type: 'gridSolid',
      x0: 0,
      z0: 0,
      x1: nx,
      z1: nz,
      nx,
      nz,
      top: heights(top),
      bottom: heights(bottom),
    }
  }
  it('draws no edge where two tiles of one element meet flush', () => {
    const tile = grid(
      1,
      1,
      () => 1,
      () => 0,
    )
    const next = { ...tile, x0: 1, x1: 2 }
    const lower = { ...next, top: next.top.map(() => 0.5) }
    /** Distance to the east edge at the west end of the top face. */
    const eastEdge = (primitives: GridSolidPrimitive[]): number => buildMeshData(primitives).edges[1]!
    expect(eastEdge([tile])).toBeCloseTo(1)
    expect(eastEdge([tile, next])).toBeGreaterThan(100)
    expect(eastEdge([tile, lower])).toBeCloseTo(1)
  })
  it('joins flush tiles into one closed body that can still be cut', () => {
    const tile = grid(
      1,
      1,
      () => 1,
      () => 0,
    )
    const next = { ...tile, x0: 1, x1: 2 }
    const joined = buildMeshData([tile, next])
    // Two tops, two bottoms and six outer walls; the two walls in between are gone.
    expect(visibleIndices(joined).length / 6).toBe(10)
    expect(volume({ ...joined, indices: visibleIndices(joined) })).toBeCloseTo(2)
    expect(openEdges({ ...joined, indices: visibleIndices(joined) })).toBe(0)
    expect(area(buildSectionCap(joined, 'z', 0.4))).toBeCloseTo(2)
    expect(area(buildSectionCap(joined, 'x', 0.4))).toBeCloseTo(1)
    expect(area(buildSectionCap(joined, 'y', 0.4))).toBeCloseTo(2)
  })
  it('flat and sloping layers', () => {
    closed(
      grid(
        4,
        3,
        () => 1,
        () => 0,
      ),
      12,
    )
    closed(
      grid(
        4,
        3,
        (x) => 1 + x * 0.1,
        () => 0,
      ),
      14.4,
    )
  })
  it('pit', () => {
    const pit = (x: number, z: number): number => (x >= 2 && x <= 4 && z >= 2 && z <= 4 ? 0.5 : 1)
    closed(
      grid(6, 6, pit, () => 0),
      36 - 0.5 * (4 + 8 * 0.5 + 4 * (1 / 3)),
      0,
    )
  })
  it('leaves out cells without thickness', () => {
    closed(
      grid(
        6,
        6,
        (x, z) => (x >= 2 && x <= 4 && z >= 2 && z <= 4 ? 0 : 1),
        () => 0,
      ),
      36 - 4 - 8 * 0.5 - 4 * (1 / 3),
      0,
    )
    expect(
      buildMeshData([
        grid(
          3,
          3,
          () => 0,
          () => 0,
        ),
      ]).indices.length,
    ).toBe(0)
  })
})

it('merges primitives into one buffer', () => {
  const bars: Primitive[] = Array.from({ length: 300 }, (_, i) => ({
    type: 'cylinder',
    from: { x: i * 0.1, y: 0, z: 0 },
    to: { x: i * 0.1, y: 0, z: 9 },
    radius: 0.006,
  }))
  const mesh = buildMeshData(bars)
  expect(volume(mesh)).toBeCloseTo(300 * 9 * ngon(0.006), 4)
  expect(Math.max(...mesh.indices)).toBeLessThan(mesh.positions.length / 3)
})

it('bounds agree with the built vertices', () => {
  const primitives: Primitive[] = [
    { type: 'box', center: { x: 0, y: 0, z: 0 }, size: { x: 2, y: 1, z: 1 }, rotY: 40 },
    { type: 'cylinder', from: { x: 5, y: 0, z: 0 }, to: { x: 5, y: 3, z: 0 }, radius: 0.5 },
  ]
  const mesh = buildMeshData(primitives)
  const bounds = boundsOf(primitives)!
  const xs = [...mesh.positions].filter((_, i) => i % 3 === 0)
  expect(bounds.min.x).toBeCloseTo(Math.min(...xs), 3)
  expect(bounds.max.x).toBeCloseTo(Math.max(...xs), 2)
  expect(bounds.max.y).toBeCloseTo(3)
})

describe('section cap', () => {
  const rect = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [
    { x: x0, z: z0 },
    { x: x1, z: z0 },
    { x: x1, z: z1 },
    { x: x0, z: z1 },
  ]
  it('leaves holes open', () => {
    const mesh = buildMeshData([
      { type: 'prism', polygon: rect(0, 0, 6, 4), holes: [rect(1, 1, 3, 2)], y0: 0, y1: 0.5 },
    ])
    expect(area(buildSectionCap(mesh, 'y', 0.2))).toBeCloseTo(24 - 2)
    expect(area(buildSectionCap(mesh, 'x', 2))).toBeCloseTo((4 - 1) * 0.5)
    expect(area(buildSectionCap(mesh, 'z', 3))).toBeCloseTo(6 * 0.5)
  })
  it('cuts each primitive on its own and ignores bodies beside the plane', () => {
    const bar = (z: number): Primitive => ({
      type: 'cylinder',
      from: { x: -1, y: 0, z },
      to: { x: 1, y: 0, z },
      radius: 0.1,
    })
    const mesh = buildMeshData([bar(0), bar(0.05), bar(3)])
    expect(area(buildSectionCap(mesh, 'x', 0.3))).toBeCloseTo(3 * ngon(0.1), 5)
    expect(buildSectionCap(mesh, 'x', 1)).toBeNull()
    expect(buildSectionCap(mesh, 'x', 5)).toBeNull()
  })
  it('follows sloping ground', () => {
    const top: number[] = []
    for (let iz = 0; iz <= 4; iz++) for (let ix = 0; ix <= 4; ix++) top.push(1 + ix * 0.25)
    const bottom = top.map(() => 0)
    const ground = buildMeshData([
      { type: 'gridSolid', x0: 0, z0: 0, x1: 4, z1: 4, nx: 4, nz: 4, top, bottom },
    ])
    expect(area(buildSectionCap(ground, 'z', 1.3))).toBeCloseTo(4 * 1.5)
    expect(area(buildSectionCap(ground, 'x', 2))).toBeCloseTo(4 * 1.5)
  })
})
