import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import type { Scene } from '@babylonjs/core/scene'
import type { Primitive } from '@/domain/geometry'
import { buildMeshData, visibleIndices, type MeshData } from './geometry'

/** One mesh with one vertex buffer set for all primitives; null when there is nothing to draw. */
export function createMesh(
  scene: Scene,
  name: string,
  primitives: readonly Primitive[],
  grain = false,
): Mesh | null {
  return meshFromData(scene, name, buildMeshData(primitives, { grain }))
}

export function meshFromData(scene: Scene, name: string, data: MeshData): Mesh | null {
  const indices = visibleIndices(data)
  if (indices.length === 0) return null
  const mesh = new Mesh(name, scene)
  const vertexData = new VertexData()
  vertexData.positions = data.positions
  vertexData.normals = data.normals
  vertexData.uvs = data.uvs
  vertexData.indices = indices
  vertexData.applyToMesh(mesh, false)
  mesh.setVerticesBuffer(
    new VertexBuffer(scene.getEngine(), data.edges, 'edgeDistance', { updatable: false, stride: 4, size: 4 }),
  )
  return mesh
}
