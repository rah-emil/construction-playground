/**
 * Level-2 demo: why a free-standing wall falls and a tied one does not.
 * Rigid blocks with real masses (Havok). A teaching model, not a structural analysis.
 */
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera'
import { Engine } from '@babylonjs/core/Engines/engine'
import { Color4 } from '@babylonjs/core/Maths/math.color'
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import '@babylonjs/core/Physics/joinedPhysicsEngineComponent'
import '@babylonjs/core/Physics/v2/physicsEngineComponent'
import { PhysicsMotionType } from '@babylonjs/core/Physics/v2/IPhysicsEnginePlugin'
import { PhysicsBody } from '@babylonjs/core/Physics/v2/physicsBody'
import {
  PhysicsShapeBox,
  PhysicsShapeContainer,
  type PhysicsShape,
} from '@babylonjs/core/Physics/v2/physicsShape'
import { HavokPlugin } from '@babylonjs/core/Physics/v2/Plugins/havokPlugin'
import { Scene } from '@babylonjs/core/scene'
import wasmUrl from '@babylonjs/havok/lib/esm/HavokPhysics.wasm?url'
import type { BoxPrimitive } from '@/domain/geometry'
import { Lighting } from './lighting'
import { MaterialLibrary, type MaterialHandle } from './materials'
import { createMesh } from './meshes'
import { arrowPrimitives } from './overlays'
import { listenPinch } from './pinch'

export type StabilityVariant = 'loose' | 'tied' | 'low-wide'

export interface StabilityResult {
  fallen: boolean
  tiltDeg: number
}

/** kg/m3, hollow masonry. */
const DENSITY = 1200
/** push(100) = 1000 N*s, about a heavy person hitting the wall at a run. */
const IMPULSE_PER_UNIT = 10
const BLOCK = { x: 0.5, y: 0.25 }
const LENGTH = 2.5
const SHAPES = {
  loose: { courses: 10, thickness: 0.2 },
  tied: { courses: 10, thickness: 0.2 },
  'low-wide': { courses: 5, thickness: 0.4 },
} as const
/** Cross walls of the tied variant. */
const RETURN = 1.2

type Box = Pick<BoxPrimitive, 'center' | 'size'>

export function wallBoxes(variant: StabilityVariant): Box[] {
  const { courses, thickness } = SHAPES[variant]
  const boxes: Box[] = []
  for (let row = 0; row < courses; row++) {
    const y = (row + 0.5) * BLOCK.y
    // Running bond with half blocks at the ends of every second course.
    const cuts = [0]
    for (let x = row % 2 ? BLOCK.x / 2 : BLOCK.x; x < LENGTH - 1e-6; x += BLOCK.x) cuts.push(x)
    cuts.push(LENGTH)
    for (let i = 1; i < cuts.length; i++) {
      boxes.push({
        center: { x: (cuts[i - 1]! + cuts[i]!) / 2 - LENGTH / 2, y, z: 0 },
        size: { x: cuts[i]! - cuts[i - 1]!, y: BLOCK.y, z: thickness },
      })
    }
    if (variant === 'tied') {
      for (const side of [-1, 1]) {
        boxes.push({
          center: { x: side * (LENGTH / 2 - thickness / 2), y, z: thickness / 2 + RETURN / 2 },
          size: { x: thickness, y: BLOCK.y, z: RETURN },
        })
      }
    }
  }
  return boxes
}

const volume = (box: Box): number => box.size.x * box.size.y * box.size.z

let havok: Promise<unknown> | undefined
function loadHavok(): Promise<unknown> {
  havok ??= import('@babylonjs/havok')
    .then((module) => module.default({ locateFile: () => wasmUrl }))
    .catch((error: unknown) => {
      havok = undefined
      throw error
    })
  return havok
}

interface Piece {
  mesh: Mesh
  body: PhysicsBody
  shapes: PhysicsShape[]
  mass: number
}

export class StabilityDemo {
  static async create(canvas: HTMLCanvasElement): Promise<StabilityDemo> {
    const instance = await loadHavok()
    let engine: Engine
    try {
      engine = new Engine(canvas, true, { audioEngine: false })
    } catch {
      throw new Error('Браузер не поддерживает WebGL, поэтому опыт с устойчивостью показать нельзя.')
    }
    return new StabilityDemo(engine, canvas, new HavokPlugin(true, instance))
  }

  private readonly engine: Engine
  private readonly scene: Scene
  private readonly materials: MaterialLibrary
  private readonly lighting: Lighting
  private readonly camera: ArcRotateCamera
  private readonly brick: MaterialHandle
  private readonly ground: { mesh: Mesh; body: PhysicsBody; shape: PhysicsShape }
  private readonly listeners = new Set<(result: StabilityResult) => void>()
  private readonly observer: ResizeObserver
  private readonly events = new AbortController()
  private variant: StabilityVariant = 'loose'
  private pieces: Piece[] = []
  private arrow: Mesh | null = null
  private readonly arrowMaterial: MaterialHandle
  /** Seconds since the push; null = nothing is happening. */
  private elapsed: number | null = null
  private quiet = 0
  private pending = 0
  private running = false
  private disposed = false

  private constructor(engine: Engine, canvas: HTMLCanvasElement, plugin: HavokPlugin) {
    this.engine = engine
    engine.setHardwareScalingLevel(1 / Math.min(2, window.devicePixelRatio || 1))
    const scene = new Scene(engine)
    this.scene = scene
    scene.clearColor = Color4.FromHexString('#eef1f3ff')
    scene.enablePhysics(new Vector3(0, -9.81, 0), plugin)
    // Fixed small steps: the result does not depend on the refresh rate of the screen.
    scene.getPhysicsEngine()!.setSubTimeStep(1000 / 120)
    scene.physicsEnabled = false
    this.materials = new MaterialLibrary(scene)
    this.lighting = new Lighting(scene)
    this.brick = this.materials.surface({ color: '#c98a62', pattern: 'plain' })
    this.arrowMaterial = this.materials.signal('#e2562b')
    this.ground = this.createGround()

    const camera = new ArcRotateCamera('camera', -Math.PI / 2 + 0.75, 1.2, 7.4, new Vector3(0, 1, 0.4), scene)
    camera.minZ = 0.05
    camera.lowerRadiusLimit = 3
    camera.upperRadiusLimit = 16
    camera.upperBetaLimit = 1.54
    camera.wheelDeltaPercentage = 0.012
    camera.attachControl(true)
    this.camera = camera
    canvas.style.touchAction = 'none'
    const { signal } = this.events
    for (const type of ['pointerdown', 'pointermove', 'wheel', 'keydown'] as const) {
      canvas.addEventListener(type, () => this.invalidate(30), { signal, passive: true })
    }
    listenPinch(canvas.parentElement ?? canvas, (factor) => this.zoom(factor), signal)
    document.addEventListener('visibilitychange', () => this.updateLoop(), { signal })
    this.observer = new ResizeObserver(() => {
      engine.resize()
      this.invalidate()
    })
    this.observer.observe(canvas)
    engine.onContextRestoredObservable.add(() => {
      this.lighting.refresh()
      this.invalidate(10)
    })
    this.reset()
  }

  setVariant(variant: StabilityVariant): void {
    this.variant = variant
    this.reset()
  }

  /** Brings the camera `factor` times closer; below 1 moves it away. */
  zoom(factor: number): void {
    if (this.disposed) return
    const { camera } = this
    camera.inertialRadiusOffset = 0
    camera.radius = Math.max(
      camera.lowerRadiusLimit!,
      Math.min(camera.upperRadiusLimit!, camera.radius / factor),
    )
    this.invalidate()
  }

  /** Horizontal push near the top. `strength` 0..100. */
  push(strength: number): void {
    if (this.disposed) return
    const impulse = Math.max(0, Math.min(100, strength)) * IMPULSE_PER_UNIT
    const height = SHAPES[this.variant].courses * BLOCK.y
    // Spread over the upper part of the wall, like a gust or a shoulder, not a bullet through one block.
    const targets =
      this.pieces.length === 1 ? this.pieces : this.pieces.filter((p) => p.mesh.position.y > height * 0.6)
    const mass = targets.reduce((sum, piece) => sum + piece.mass, 0)
    for (const piece of targets) {
      const centre = piece.mesh.getAbsolutePosition()
      const point = this.pieces.length === 1 ? new Vector3(0, height * 0.8, centre.z) : centre
      piece.body.applyImpulse(new Vector3(0, 0, (impulse * piece.mass) / mass), point)
    }
    this.arrow?.setEnabled(false)
    this.elapsed = 0
    this.quiet = 0
    this.scene.physicsEnabled = true
    this.invalidate()
  }

  reset(): void {
    if (this.disposed) return
    this.clearPieces()
    this.elapsed = null
    this.scene.physicsEnabled = false
    const boxes = wallBoxes(this.variant)
    if (this.variant === 'tied') this.pieces = [this.createPiece('tied', boxes, { x: 0, y: 0, z: 0 })]
    else {
      this.pieces = boxes.map((box, i) => {
        const local = { center: { x: 0, y: 0, z: 0 }, size: { ...box.size, x: box.size.x - 0.004 } }
        return this.createPiece(`block${i}`, [local], box.center)
      })
    }
    const { courses, thickness } = SHAPES[this.variant]
    const y = courses * BLOCK.y * 0.8
    this.arrow = createMesh(
      this.scene,
      'push',
      arrowPrimitives({
        from: { x: 0, y, z: -thickness / 2 - 1 },
        to: { x: 0, y, z: -thickness / 2 - 0.04 },
        width: 0.09,
      }),
    )
    this.arrow!.material = this.arrowMaterial.material
    this.lighting.setCasters(this.pieces.map((piece): AbstractMesh => piece.mesh))
    this.invalidate(10)
  }

  onSettled(listener: (result: StabilityResult) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.updateLoop()
    this.events.abort()
    this.observer.disconnect()
    this.listeners.clear()
    this.clearPieces()
    this.ground.body.dispose()
    this.ground.shape.dispose()
    this.camera.detachControl()
    this.lighting.dispose()
    this.materials.dispose()
    this.scene.dispose()
    this.engine.dispose()
  }

  private createGround(): { mesh: Mesh; body: PhysicsBody; shape: PhysicsShape } {
    const size = new Vector3(14, 0.4, 14)
    const mesh = createMesh(this.scene, 'ground', [
      { type: 'box', center: { x: 0, y: 0, z: 0 }, size: { x: size.x, y: size.y, z: size.z } },
    ])!
    mesh.position.y = -size.y / 2
    mesh.material = this.materials.surface({ color: '#cfd4d3', pattern: 'concrete' }).material
    mesh.receiveShadows = true
    const shape = new PhysicsShapeBox(Vector3.Zero(), Quaternion.Identity(), size, this.scene)
    shape.material = { friction: 0.7, restitution: 0 }
    const body = new PhysicsBody(mesh, PhysicsMotionType.STATIC, false, this.scene)
    body.shape = shape
    return { mesh, body, shape }
  }

  private createPiece(name: string, boxes: Box[], at: { x: number; y: number; z: number }): Piece {
    const mesh = createMesh(
      this.scene,
      name,
      boxes.map((box): BoxPrimitive => ({ type: 'box', ...box })),
    )!
    mesh.material = this.brick.material
    mesh.receiveShadows = true
    mesh.position.set(at.x, at.y, at.z)
    mesh.rotationQuaternion = Quaternion.Identity()
    const mass = boxes.reduce((sum, box) => sum + volume(box), 0) * DENSITY
    const shapes: PhysicsShape[] = boxes.map((box) => {
      const { center, size } = box
      const shape = new PhysicsShapeBox(
        new Vector3(center.x, center.y, center.z),
        Quaternion.Identity(),
        new Vector3(size.x, size.y, size.z),
        this.scene,
      )
      shape.material = { friction: 0.65, restitution: 0 }
      return shape
    })
    const body = new PhysicsBody(mesh, PhysicsMotionType.DYNAMIC, false, this.scene)
    if (shapes.length === 1) body.shape = shapes[0]!
    else {
      const container = new PhysicsShapeContainer(this.scene)
      for (const shape of shapes) container.addChild(shape)
      body.shape = container
      shapes.push(container)
    }
    // Havok derives the centre of mass and the inertia from the shape; only the mass is ours.
    body.setMassProperties({ ...body.computeMassProperties(), mass })
    body.setAngularDamping(0.05)
    return { mesh, body, shapes, mass }
  }

  private clearPieces(): void {
    for (const { mesh, body, shapes } of this.pieces) {
      body.dispose()
      for (const shape of shapes) shape.dispose()
      mesh.dispose(false, false)
    }
    this.pieces = []
    this.arrow?.dispose(false, false)
    this.arrow = null
  }

  private invalidate(frames = 3): void {
    this.pending = Math.max(this.pending, frames)
    this.updateLoop()
  }

  private updateLoop(): void {
    const wanted = !this.disposed && !document.hidden && (this.pending > 0 || this.elapsed !== null)
    if (wanted === this.running) return
    this.running = wanted
    if (wanted) this.engine.runRenderLoop(this.frame)
    else this.engine.stopRenderLoop(this.frame)
  }

  private readonly frame = (): void => {
    this.pending--
    if (this.elapsed !== null) this.lighting.refresh()
    this.scene.render()
    if (!this.scene.isReady(false)) {
      this.pending = Math.max(this.pending, 2)
      this.lighting.refresh()
    }
    if (this.elapsed !== null) this.watch(Math.min(0.1, this.engine.getDeltaTime() / 1000))
    this.updateLoop()
  }

  /** The experiment is over when everything has been still for a moment, or after ten seconds at most. */
  private watch(delta: number): void {
    this.elapsed! += delta
    const velocity = new Vector3()
    let fastest = 0
    for (const { body } of this.pieces) {
      body.getLinearVelocityToRef(velocity)
      fastest = Math.max(fastest, velocity.length())
      body.getAngularVelocityToRef(velocity)
      fastest = Math.max(fastest, velocity.length() * 0.5)
    }
    this.quiet = fastest < 0.03 ? this.quiet + delta : 0
    if (this.quiet < 0.4 && this.elapsed! < 10) return
    this.elapsed = null
    this.scene.physicsEnabled = false
    const result = this.measure()
    this.listeners.forEach((listener) => listener(result))
  }

  /** Lean of the line from the foot of the wall to its top course. */
  private measure(): StabilityResult {
    const { courses } = SHAPES[this.variant]
    const height = (courses - 0.5) * BLOCK.y
    let top: Vector3
    if (this.pieces.length === 1) {
      top = Vector3.TransformCoordinates(
        new Vector3(0, height, 0),
        this.pieces[0]!.mesh.computeWorldMatrix(true),
      )
      top.subtractInPlace(this.pieces[0]!.mesh.position)
    } else {
      const upper = this.pieces.slice(-(courses % 2 ? 5 : 6))
      top = upper.reduce((sum, piece) => sum.add(piece.mesh.position), Vector3.Zero()).scale(1 / upper.length)
    }
    const tiltDeg = (Math.atan2(Math.hypot(top.x, top.z), Math.max(0, top.y)) * 180) / Math.PI
    return { fallen: top.y < height * 0.7, tiltDeg: Math.round(tiltDeg * 10) / 10 }
  }
}
