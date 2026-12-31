/**
 * Pure vertex writer: no Babylon imports, everything here can be tested in Node.
 *
 * `edges` holds four distances (metres) from the vertex to the visible edges of its face. They are linear across
 * the face, so the fragment shader can draw thin, constant-width edge lines without extra draw calls.
 */
export interface MeshData {
  positions: Float32Array
  normals: Float32Array
  uvs: Float32Array
  edges: Float32Array
  indices: Uint32Array
  /** Where the indices of each primitive begin. */
  groups: number[]
  /**
   * Index ranges [from, to) of walls between joined bodies: needed to cut each body on its own, never drawn,
   * because they would show through translucent water.
   */
  inner: [number, number][]
}

/** Indices without the inner walls. */
export function visibleIndices({ indices, inner }: MeshData): Uint32Array {
  if (inner.length === 0) return indices
  const visible = new Uint32Array(indices.length - inner.reduce((sum, [from, to]) => sum + to - from, 0))
  let read = 0
  let write = 0
  for (const [from, to] of [...inner, [indices.length, indices.length]] as [number, number][]) {
    visible.set(indices.subarray(read, from), write)
    write += from - read
    read = to
  }
  return visible
}

export type Triple = readonly [number, number, number]
export type EdgeDistances = readonly [number, number, number, number]

/** "There is no edge on this side". */
export const NO_EDGE = 1000
/** In the last slot: the face is a triangle, do not fade its lines by face size. */
export const TRIANGLE_FACE = 2000
export const NO_EDGES: EdgeDistances = [NO_EDGE, NO_EDGE, NO_EDGE, NO_EDGE]

export class MeshWriter {
  private readonly positions: number[] = []
  private readonly normals: number[] = []
  private readonly uvs: number[] = []
  private readonly edges: number[] = []
  private readonly indices: number[] = []
  private readonly groups: number[] = [0]
  private readonly inner: [number, number][] = []

  /** The following triangles belong to a new closed body. */
  startGroup(): void {
    if (this.groups[this.groups.length - 1] !== this.indices.length) this.groups.push(this.indices.length)
  }

  vertex(p: Triple, n: Triple, u: number, v: number, edges: EdgeDistances = NO_EDGES): number {
    const index = this.positions.length / 3
    this.positions.push(p[0], p[1], p[2])
    this.normals.push(n[0], n[1], n[2])
    this.uvs.push(u, v)
    this.edges.push(edges[0], edges[1], edges[2], edges[3])
    return index
  }

  /** Adds a triangle and orders it so that its front side looks along the vertex normals (left-handed). */
  triangle(a: number, b: number, c: number): void {
    const p = this.positions
    const n = this.normals
    const ux = p[b * 3]! - p[a * 3]!
    const uy = p[b * 3 + 1]! - p[a * 3 + 1]!
    const uz = p[b * 3 + 2]! - p[a * 3 + 2]!
    const vx = p[c * 3]! - p[a * 3]!
    const vy = p[c * 3 + 1]! - p[a * 3 + 1]!
    const vz = p[c * 3 + 2]! - p[a * 3 + 2]!
    const cx = uy * vz - uz * vy
    const cy = uz * vx - ux * vz
    const cz = ux * vy - uy * vx
    if (cx * cx + cy * cy + cz * cz < 1e-20) return
    const facing =
      cx * (n[a * 3]! + n[b * 3]! + n[c * 3]!) +
      cy * (n[a * 3 + 1]! + n[b * 3 + 1]! + n[c * 3 + 1]!) +
      cz * (n[a * 3 + 2]! + n[b * 3 + 2]! + n[c * 3 + 2]!)
    if (facing > 0) this.indices.push(a, c, b)
    else this.indices.push(a, b, c)
  }

  /** a-b-c-d go around the face. */
  quad(a: number, b: number, c: number, d: number): void {
    this.triangle(a, b, c)
    this.triangle(a, c, d)
  }

  /** Marks everything `write` adds as an inner wall. */
  innerWall(write: () => void): void {
    const from = this.indices.length
    write()
    this.inner.push([from, this.indices.length])
  }

  finish(): MeshData {
    return {
      positions: new Float32Array(this.positions),
      normals: new Float32Array(this.normals),
      uvs: new Float32Array(this.uvs),
      edges: new Float32Array(this.edges),
      indices: new Uint32Array(this.indices),
      groups: this.groups,
      inner: this.inner,
    }
  }
}
