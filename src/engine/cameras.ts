import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera'
import { TargetCamera } from '@babylonjs/core/Cameras/targetCamera'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'
import type { Vec3 } from '@/domain/geometry'
import { easeInOut } from './animation'
import type { Bounds } from './geometry'
import type { CameraView } from './types'

export interface OrbitPose {
  target: Vec3
  alpha: number
  beta: number
  radius: number
}

const FOV = 0.72
const NEAR_PLANE = 0.1
export const FAR_PLANE = 400
const SOUTH = -Math.PI / 2

/** Distance at which the whole box fits into the picture from a given direction. */
export function fitRadius(
  bounds: Bounds,
  target: Vec3,
  alpha: number,
  beta: number,
  aspect: number,
  fov = FOV,
): number {
  const tanV = Math.tan(fov / 2) * 0.88
  const tanH = tanV * aspect
  // From the target to the camera, and the two screen axes.
  const back = [Math.cos(alpha) * Math.sin(beta), Math.cos(beta), Math.sin(alpha) * Math.sin(beta)] as const
  const right = [-Math.sin(alpha), 0, Math.cos(alpha)] as const
  const up = [-Math.cos(alpha) * Math.cos(beta), Math.sin(beta), -Math.sin(alpha) * Math.cos(beta)] as const
  let radius = 2
  for (const x of [bounds.min.x, bounds.max.x]) {
    for (const y of [bounds.min.y, bounds.max.y]) {
      for (const z of [bounds.min.z, bounds.max.z]) {
        const p = [x - target.x, y - target.y, z - target.z] as const
        const along = (axis: readonly [number, number, number]): number =>
          p[0] * axis[0] + p[1] * axis[1] + p[2] * axis[2]
        radius = Math.max(
          radius,
          along(back) + Math.abs(along(right)) / tanH,
          along(back) + Math.abs(along(up)) / tanV,
        )
      }
    }
  }
  return radius
}

/**
 * null = keep the current camera ('free'). `cutAxis`: a section is open on its positive side, so the general view
 * is taken from that side; from the usual south-east corner a cut along z would not be visible at all.
 */
export function presetPose(
  view: CameraView,
  bounds: Bounds,
  aspect: number,
  cutAxis: 'x' | 'y' | 'z' | null = null,
): OrbitPose | null {
  if (view === 'free') return null
  if (typeof view === 'object') return view
  const angles = {
    iso: [
      cutAxis === 'z' ? Math.PI / 2 - 0.62 : cutAxis === 'x' ? -0.55 : SOUTH + 0.62,
      cutAxis === 'x' || cutAxis === 'z' ? 1.18 : 1.02,
    ],
    top: [SOUTH, 0.01],
    front: [SOUTH, 1.45],
    side: [0, 1.45],
  }[view ?? 'iso'] as [number, number]
  const target = {
    x: (bounds.min.x + bounds.max.x) / 2,
    y: (bounds.min.y + bounds.max.y) / 2,
    z: (bounds.min.z + bounds.max.z) / 2,
  }
  return {
    target,
    alpha: angles[0],
    beta: angles[1],
    radius: fitRadius(bounds, target, angles[0], angles[1], aspect),
  }
}

/**
 * The same view from the open side of a cut, or the pose itself when the cut face is already in sight.
 * Distance and target stay, so a close-up remains a close-up.
 */
export function facingCut(pose: OrbitPose, axis: 'x' | 'y' | 'z'): OrbitPose {
  const enough = 0.35
  if (axis === 'y') return pose.beta <= 1.1 ? pose : { ...pose, beta: 0.9 }
  const beta = Math.max(0.6, pose.beta)
  const side = axis === 'x' ? Math.cos(pose.alpha) : Math.sin(pose.alpha)
  if (side * Math.sin(pose.beta) >= enough) return pose
  const mirrored = axis === 'x' ? Math.PI - pose.alpha : -pose.alpha
  // Seen along the cut, the mirrored view is no better: take the usual corner of that side.
  const alpha = -side >= enough ? mirrored : axis === 'x' ? -0.55 : Math.PI / 2 - 0.62
  return { ...pose, alpha, beta }
}

/** The equivalent of `angle` closest to `reference`: transitions take the short way round. */
export function nearestAngle(angle: number, reference: number): number {
  const turn = Math.PI * 2
  return angle + Math.round((reference - angle) / turn) * turn
}

export function samePose(a: OrbitPose, b: OrbitPose): boolean {
  const near = (p: number, q: number): boolean => Math.abs(p - q) < 1e-5
  return (
    near(a.alpha, b.alpha) &&
    near(a.beta, b.beta) &&
    near(a.radius, b.radius) &&
    near(a.target.x, b.target.x) &&
    near(a.target.y, b.target.y) &&
    near(a.target.z, b.target.z)
  )
}

export class OrbitRig {
  readonly camera: ArcRotateCamera
  /** Lowest allowed height of the camera itself. */
  floor = 0
  allowBelowGround = false
  private flight: { from: OrbitPose; to: OrbitPose; start: number; duration: number } | null = null

  constructor(scene: Scene) {
    const camera = new ArcRotateCamera('orbit', SOUTH + 0.62, 1.02, 30, new Vector3(7.5, 1.2, 4.8), scene)
    camera.fov = FOV
    camera.minZ = NEAR_PLANE
    camera.maxZ = FAR_PLANE
    camera.lowerRadiusLimit = 0.8
    camera.upperRadiusLimit = 90
    camera.lowerBetaLimit = 0.01
    camera.wheelDeltaPercentage = 0.012
    camera.pinchDeltaPercentage = 0.01
    camera.angularSensibilityX = 700
    camera.angularSensibilityY = 700
    camera.panningInertia = 0.8
    camera.inertia = 0.82
    this.camera = camera
  }

  get pose(): OrbitPose {
    const { target, alpha, beta, radius } = this.camera
    return { target: { x: target.x, y: target.y, z: target.z }, alpha, beta, radius }
  }

  go(pose: OrbitPose, now: number, animate: boolean, duration = 750): void {
    const camera = this.camera
    camera.inertialAlphaOffset = camera.inertialBetaOffset = camera.inertialRadiusOffset = 0
    camera.inertialPanningX = camera.inertialPanningY = 0
    const to = { ...pose, alpha: nearestAngle(pose.alpha, camera.alpha) }
    if (!animate) {
      this.flight = null
      this.apply(to)
      return
    }
    this.flight = { from: this.pose, to, start: now, duration }
  }

  /** Brings the camera `factor` times closer to its target. Quick clicks add up: each continues from the last goal. */
  zoom(factor: number, now: number, animate: boolean): void {
    const pose = (animate && this.flight?.to) || this.pose
    const { lowerRadiusLimit, upperRadiusLimit } = this.camera
    const radius = Math.max(lowerRadiusLimit!, Math.min(upperRadiusLimit!, pose.radius / factor))
    this.go({ ...pose, radius }, now, animate, 220)
  }

  interrupt(): void {
    this.flight = null
  }

  /** Before each frame. Returns true while the camera flies. */
  tick(now: number, viewHeight: number): boolean {
    const camera = this.camera
    if (this.flight) {
      const { from, to, start, duration } = this.flight
      const t = Math.min(1, (now - start) / duration)
      const k = easeInOut(t)
      const mix = (a: number, b: number): number => a + (b - a) * k
      this.apply({
        target: {
          x: mix(from.target.x, to.target.x),
          y: mix(from.target.y, to.target.y),
          z: mix(from.target.z, to.target.z),
        },
        alpha: mix(from.alpha, to.alpha),
        beta: mix(from.beta, to.beta),
        radius: mix(from.radius, to.radius),
      })
      if (t >= 1) this.flight = null
    }
    // One pixel of the mouse moves the point under it by about one pixel at the distance of the target.
    const metresPerPixel = (2 * camera.radius * Math.tan(camera.fov / 2)) / Math.max(1, viewHeight)
    camera.panningSensibility = 1 / ((1 - camera.panningInertia) * metresPerPixel)
    this.limit()
    return this.flight !== null
  }

  private limit(): void {
    const camera = this.camera
    const { target } = camera
    target.x = Math.max(-20, Math.min(40, target.x))
    target.z = Math.max(-25, Math.min(35, target.z))
    target.y = Math.max(this.allowBelowGround ? -8 : this.floor - 0.5, Math.min(18, target.y))
    if (this.allowBelowGround) {
      camera.upperBetaLimit = Math.PI - 0.1
      return
    }
    const cosine = (this.floor + 0.25 - target.y) / camera.radius
    camera.upperBetaLimit = Math.max(0.02, Math.acos(Math.max(-1, Math.min(1, cosine))))
  }

  private apply(pose: OrbitPose): void {
    const camera = this.camera
    camera.target.copyFromFloats(pose.target.x, pose.target.y, pose.target.z)
    // Limits of the last frame must not clip the new pose; `limit` sets the right ones before drawing.
    camera.upperBetaLimit = Math.PI - 0.1
    camera.alpha = pose.alpha
    camera.beta = pose.beta
    camera.radius = pose.radius
  }
}

const EYE = 1.65
const KEYS: Record<string, [forward: number, side: number]> = {
  KeyW: [1, 0],
  ArrowUp: [1, 0],
  KeyS: [-1, 0],
  ArrowDown: [-1, 0],
  KeyA: [0, -1],
  ArrowLeft: [0, -1],
  KeyD: [0, 1],
  ArrowRight: [0, 1],
}

/** First person. Keys are read by position (`code`), so WASD works with a Russian layout too. */
export class WalkRig {
  readonly camera: TargetCamera
  private readonly pressed = new Set<string>()
  private readonly canvas: HTMLCanvasElement
  private readonly groundAt: (x: number, y: number, z: number) => number | null
  private readonly wake: () => void
  private yaw = 0
  private pitch = 0
  private feet = 0
  private drag: { id: number; x: number; y: number } | null = null
  private last = 0
  private stop: AbortController | null = null

  /** `groundAt`: height of the surface under a point, searched downwards from `y`. */
  constructor(
    scene: Scene,
    canvas: HTMLCanvasElement,
    groundAt: (x: number, y: number, z: number) => number | null,
    wake: () => void,
  ) {
    this.canvas = canvas
    this.groundAt = groundAt
    this.wake = wake
    this.camera = new TargetCamera('walk', new Vector3(7.5, EYE, -6), scene, false)
    this.camera.fov = 1.05
    this.camera.minZ = NEAR_PLANE
    this.camera.maxZ = FAR_PLANE
  }

  enter(position: { x: number; z: number }): void {
    this.leave()
    this.yaw = 0
    this.pitch = 0
    this.feet = this.groundAt(position.x, 1, position.z) ?? 0
    this.camera.position.set(position.x, this.feet + EYE, position.z)
    this.last = 0
    this.stop = new AbortController()
    const { signal } = this.stop
    const { canvas } = this
    canvas.addEventListener(
      'keydown',
      (event) => {
        if (!KEYS[event.code] || event.ctrlKey || event.metaKey || event.altKey) return
        event.preventDefault()
        this.pressed.add(event.code)
        this.wake()
      },
      { signal },
    )
    window.addEventListener('keyup', (event) => this.pressed.delete(event.code), { signal })
    window.addEventListener('blur', () => this.pressed.clear(), { signal })
    canvas.addEventListener('blur', () => this.pressed.clear(), { signal })
    canvas.addEventListener(
      'pointerdown',
      (event) => {
        if (this.drag) return
        this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
      },
      { signal },
    )
    window.addEventListener(
      'pointermove',
      (event) => {
        if (this.drag?.id !== event.pointerId) return
        this.yaw += (event.clientX - this.drag.x) * 0.004
        this.pitch = Math.max(-1.3, Math.min(1.3, this.pitch + (event.clientY - this.drag.y) * 0.004))
        this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
        this.wake()
      },
      { signal },
    )
    for (const type of ['pointerup', 'pointercancel'] as const) {
      window.addEventListener(
        type,
        (event) => (this.drag = this.drag?.id === event.pointerId ? null : this.drag),
        { signal },
      )
    }
    canvas.focus({ preventScroll: true })
  }

  leave(): void {
    this.stop?.abort()
    this.stop = null
    this.pressed.clear()
    this.drag = null
  }

  tick(now: number): boolean {
    const step = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0
    this.last = this.pressed.size > 0 ? now : 0
    let forward = 0
    let side = 0
    for (const code of this.pressed) {
      forward += KEYS[code]![0]
      side += KEYS[code]![1]
    }
    const { position, rotation } = this.camera
    const length = Math.hypot(forward, side)
    if (length > 0 && step > 0) {
      const metres = (2.6 * step) / length
      position.x += (Math.sin(this.yaw) * forward + Math.cos(this.yaw) * side) * metres
      position.z += (Math.cos(this.yaw) * forward - Math.sin(this.yaw) * side) * metres
      position.x = Math.max(-12, Math.min(27, position.x))
      position.z = Math.max(-16, Math.min(24, position.z))
      this.feet = this.groundAt(position.x, this.feet + 0.6, position.z) ?? this.feet
    }
    const height = this.feet + EYE
    position.y += (height - position.y) * (step > 0 ? Math.min(1, step * 12) : 1)
    rotation.set(this.pitch, this.yaw, 0)
    return this.pressed.size > 0
  }
}
