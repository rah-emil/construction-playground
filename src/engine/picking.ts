import type { Ray } from '@babylonjs/core/Culling/ray'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import type { Plane } from '@babylonjs/core/Maths/math.plane'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'
import '@babylonjs/core/Culling/ray'

export interface Hit {
  mesh: AbstractMesh
  point: Vector3
  faceId: number
}

export interface RaySpan {
  /** Where the visible part begins; > 0 when the camera is in the cut-away half. */
  start: number
  end: number
}

/** Part of a ray that is not cut away. `null` = all of it is. Positive plane side is removed. */
export function visibleSpan(originSide: number, directionSide: number, length: number): RaySpan | null {
  const t = Math.abs(directionSide) < 1e-9 ? Infinity : -originSide / directionSide
  if (originSide > 0) return t > 0 && t < length ? { start: t, end: length } : null
  return { start: 0, end: t > 0 ? Math.min(t, length) : length }
}

/** The caps lie in the plane itself, so the ray starts a little before it. */
const CAP_MARGIN = 0.02

/** First visible thing under a ray. Cut faces are ordinary meshes, the cut-away part is skipped. */
export function pickVisible(
  scene: Scene,
  ray: Ray,
  plane: Plane | null,
  accepts: (mesh: AbstractMesh) => boolean,
): Hit | null {
  let visible = ray
  if (plane) {
    const span = visibleSpan(
      plane.dotCoordinate(ray.origin),
      Vector3.Dot(plane.normal, ray.direction),
      ray.length,
    )
    if (!span) return null
    visible = ray.clone()
    const start = Math.max(0, span.start - CAP_MARGIN)
    visible.origin = ray.origin.add(ray.direction.scale(start))
    visible.length = span.end - start
  }
  const hit = scene.pickWithRay(visible, accepts)
  return hit?.hit && hit.pickedMesh
    ? { mesh: hit.pickedMesh, point: hit.pickedPoint!, faceId: hit.faceId }
    : null
}
