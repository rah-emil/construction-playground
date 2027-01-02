import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { Engine } from '@babylonjs/core/Engines/engine'
import { SelectionOutlineLayer } from '@babylonjs/core/Layers/selectionOutlineLayer'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { Plane } from '@babylonjs/core/Maths/math.plane'
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { Ray } from '@babylonjs/core/Culling/ray'
import { Scene } from '@babylonjs/core/scene'
import type { BuildingElement } from '@/domain/building'
import type { MaterialLook } from '@/domain/catalog'
import type { Overlay, OverlayItem } from '@/domain/education'
import type { Primitive, Vec3 } from '@/domain/geometry'
import { createTransition, poseAt, REST, type Pose, type Transition } from './animation'
import { facingCut, FAR_PLANE, OrbitRig, presetPose, samePose, WalkRig, type OrbitPose } from './cameras'
import {
  boundsOf,
  buildMeshData,
  buildSectionCap,
  centreOf,
  unionBounds,
  type Bounds,
  type MeshData,
} from './geometry'
import { LabelLayer, project, type LabelItem, type LineItem, type Rect } from './labels'
import { Lighting } from './lighting'
import { MaterialLibrary, type MaterialHandle, type SurfaceVariant } from './materials'
import { createMesh, meshFromData } from './meshes'
import { ARROW_COLOR, arrowPrimitives, distance, formatMetres, overlayAnnotations } from './overlays'
import { pickVisible, type Hit } from './picking'
import { listenPinch } from './pinch'
import {
  appearStyle,
  capPriority,
  explodeOffset,
  GROUND_KINDS,
  GROUND_LAYERS,
  highlightTint,
  isThin,
  matchesAny,
  SERVICE_LAYERS,
  sinksOnRemoval,
} from './rules'
import {
  DEFAULT_DISPLAY,
  type CameraView,
  type DisplayOptions,
  type Measurement,
  type SceneContent,
  type SceneMode,
  type SceneStats,
} from './types'

const BACKGROUND = Color4.FromHexString('#eef1f3ff')
const SELECTION = Color3.FromHexString('#1769e0')
/** Drawn after everything else with a fresh depth buffer. */
const ON_TOP_GROUP = 2
/** An outline is dimmed where something stands at least 8 cm in front of it; a share of the camera range. */
const HIDDEN_BEHIND = 0.08 / FAR_PLANE
const HIGHLIGHT_LINE = new Color3(0.93, 0.36, 0)
const XRAY = '#2f7fd6'
const GHOST = 0.14
const PLOT: Bounds = { min: { x: -7.5, y: -0.3, z: -11 }, max: { x: 22.5, y: -0.3, z: 19 } }
const HOUSE: Bounds = { min: { x: 0, y: -0.3, z: 0 }, max: { x: 15, y: 3.4, z: 9.6 } }
const UNSUPPORTED =
  'Браузер не поддерживает WebGL 2, поэтому 3D-сцену показать нельзя. Включите аппаратное ускорение в настройках браузера или откройте страницу в свежей версии Chrome, Edge, Firefox или Safari.'

/** One building element in the scene. */
interface Part {
  element: BuildingElement
  signature: string
  look: MaterialLook
  data: MeshData
  mesh: Mesh
  /** Cut face in the section plane, and where it was cut. */
  cap: (Extra & { key: string }) | null
  material: MaterialHandle
  bounds: Bounds
  offset: Vec3
  pose: Pose
  transition: Transition | null
  /** Copy drawn over everything else (x-ray). */
  behind: Extra | null
  plainUnits: boolean
}

interface Extra {
  mesh: Mesh
  material: MaterialHandle
}

interface OverlayPart {
  signature: string
  extras: Extra[]
  flow: boolean
}

/** Elements are rebuilt often with equal content, so geometry is compared by value. */
const signatures = new WeakMap<object, string>()
function geometrySignature(geometry: readonly Primitive[]): string {
  let known = signatures.get(geometry)
  if (known === undefined) {
    known = hash(JSON.stringify(geometry))
    signatures.set(geometry, known)
  }
  return known
}

function hash(text: string): string {
  let a = 0xdeadbeef
  let b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  return `${text.length}:${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`
}

export class HouseScene {
  /** Rejects with a message for the user when WebGL is not available. */
  static async create(canvas: HTMLCanvasElement, labelRoot: HTMLElement): Promise<HouseScene> {
    let engine: Engine
    try {
      engine = new Engine(canvas, true, {
        stencil: true,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance',
        audioEngine: false,
      })
    } catch {
      throw new Error(UNSUPPORTED)
    }
    if (engine.version < 2) {
      engine.dispose()
      throw new Error(UNSUPPORTED)
    }
    return new HouseScene(engine, canvas, labelRoot)
  }

  private readonly engine: Engine
  private readonly scene: Scene
  private readonly canvas: HTMLCanvasElement
  private readonly materials: MaterialLibrary
  private readonly lighting: Lighting
  private readonly labels: LabelLayer
  private readonly orbit: OrbitRig
  private readonly walk: WalkRig
  private readonly outline: SelectionOutlineLayer
  private readonly highlightOutline: SelectionOutlineLayer

  private readonly parts = new Map<string, Part>()
  private readonly leaving = new Set<Part>()
  private readonly overlayParts = new Map<string, OverlayPart>()
  private readonly byMesh = new Map<AbstractMesh, Part>()
  /** Selectable demonstration bodies: mesh -> "overlay/item". */
  private readonly demoByMesh = new Map<AbstractMesh, string>()
  private guides: Extra[] = []
  private content: SceneContent = {
    elements: [],
    overlays: [],
    looks: () => ({ color: '#b8bec4', pattern: 'plain' }),
  }
  private display: DisplayOptions = { ...DEFAULT_DISPLAY }
  private plane: Plane | null = null
  private mode: SceneMode = 'orbit'
  private selected: string | null = null
  private measured: Vec3[] = []
  private lastView: CameraView = 'iso'

  private readonly selectListeners = new Set<(id: string | null) => void>()
  private readonly measureListeners = new Set<(m: Measurement | null) => void>()
  private readonly cameraListeners = new Set<(pose: OrbitPose) => void>()
  private reportedPose: OrbitPose | null = null
  /** The pose was set from outside without animation: adopt it, limits included, but tell nobody. */
  private quietPose = true
  private readonly events = new AbortController()
  private readonly observers: { disconnect(): void }[] = []
  private press: { id: number; x: number; y: number; time: number } | null = null

  private running = false
  private onScreen = true
  private disposed = false
  /** Frames still to draw after the last change: inertia and late shaders need a few. */
  private pending = 0
  private labelsStale = true
  private readonly lastMatrix = new Float32Array(16)
  private frameTimes: number[] = []

  private constructor(engine: Engine, canvas: HTMLCanvasElement, labelRoot: HTMLElement) {
    this.engine = engine
    this.canvas = canvas
    this.applyPixelRatio()
    const scene = new Scene(engine)
    this.scene = scene
    scene.clearColor = BACKGROUND
    scene.ambientColor = Color3.Black()
    scene.skipPointerMovePicking = true
    scene.skipPointerDownPicking = true
    scene.skipPointerUpPicking = true
    scene.setRenderingAutoClearDepthStencil(1, false)
    this.materials = new MaterialLibrary(scene)
    this.lighting = new Lighting(scene)
    this.labels = new LabelLayer(labelRoot)
    this.orbit = new OrbitRig(scene)
    this.walk = new WalkRig(
      scene,
      canvas,
      (x, y, z) => this.surfaceBelow(x, y, z),
      () => this.invalidate(),
    )
    scene.activeCamera = this.orbit.camera
    this.highlightOutline = new SelectionOutlineLayer('highlight', scene, { mainTextureSamples: 4 })
    this.highlightOutline.outlineColor = HIGHLIGHT_LINE
    this.highlightOutline.outlineThickness = 2
    this.highlightOutline.occlusionStrength = 0.88
    this.highlightOutline.occlusionThreshold = HIDDEN_BEHIND
    this.outline = new SelectionOutlineLayer('selection', scene, { mainTextureSamples: 4 })
    this.outline.outlineColor = SELECTION
    this.outline.outlineThickness = 2.5
    this.outline.occlusionStrength = 0.5
    this.outline.occlusionThreshold = HIDDEN_BEHIND

    if (canvas.tabIndex < 0) canvas.tabIndex = 0
    canvas.style.touchAction = 'none'
    canvas.style.outlineOffset = '-2px'
    this.orbit.camera.attachControl(true, true, 2)
    this.listen()
    this.invalidate()
  }

  // ------------------------------------------------------------ content

  setContent(content: SceneContent, options: { animate?: boolean } = {}): void {
    if (this.disposed) return
    const animate = (options.animate ?? true) && this.canAnimate()
    const now = performance.now()
    // Points measured on another state of the house may hang in the air.
    if (content.elements !== this.content.elements) this.clearMeasure()
    this.content = content
    this.finishLeaving()

    const wanted = new Map(content.elements.filter((e) => e.geometry.length > 0).map((e) => [e.id, e]))
    const fresh: Part[] = []
    for (const [id, part] of [...this.parts]) {
      if (!wanted.has(id)) this.removePart(part, animate, now)
    }
    for (const element of wanted.values()) {
      const look = element.look ?? content.looks(element.materialId, element.kind)
      const signature = `${element.kind}|${element.layer}|${element.addedBy}|${geometrySignature(element.geometry)}|${JSON.stringify(look)}`
      const known = this.parts.get(element.id)
      if (known?.signature === signature) {
        known.element = element
        continue
      }
      if (known) this.removePart(known, animate && sinksOnRemoval(element.kind), now)
      const part = this.createPart(element, look, signature)
      if (!part) continue
      this.parts.set(element.id, part)
      // Changed ground appears at once: the old soil sinks away above it.
      if (animate && !(known && sinksOnRemoval(element.kind))) fresh.push(part)
    }
    this.stagger(fresh, now)

    this.updateOverlays(content.overlays)
    this.applyDisplay()
    this.materials.sweep()
    this.invalidate()
  }

  /** Lower parts start first, the whole step still takes about a second. */
  private stagger(parts: Part[], now: number): void {
    if (parts.length === 0) return
    const bottoms = parts.map((part) => part.bounds.min.y)
    const low = Math.min(...bottoms)
    const span = Math.max(0.5, Math.max(...bottoms) - low)
    parts.forEach((part, i) => {
      const delay = ((bottoms[i]! - low) / span) * 260
      part.transition = createTransition(appearStyle(part.element.kind), now, delay)
      part.pose = poseAt(part.transition, now).pose
    })
  }

  private createPart(element: BuildingElement, look: MaterialLook, signature: string): Part | null {
    const bounds = boundsOf(element.geometry)
    if (!bounds) return null
    const data = buildMeshData(element.geometry, { grain: look.pattern === 'wood' })
    const mesh = meshFromData(this.scene, element.id, data)
    if (!mesh) return null
    // Hundreds of separate bricks already show their joints.
    const plainUnits =
      ['brick', 'block', 'tile'].includes(look.pattern) &&
      element.geometry.length >= 8 &&
      element.geometry.every((p) => p.type === 'box')
    const part: Part = {
      element,
      signature,
      look,
      data,
      mesh,
      cap: null,
      material: this.materials.surface(look, { plainUnits }),
      bounds,
      offset: { x: 0, y: 0, z: 0 },
      pose: REST,
      transition: null,
      behind: null,
      plainUnits,
    }
    mesh.material = part.material.material
    mesh.receiveShadows = true
    this.byMesh.set(mesh, part)
    return part
  }

  private removePart(part: Part, animate: boolean, now: number): void {
    this.parts.delete(part.element.id)
    if (animate && part.mesh.isEnabled()) {
      this.dropBehind(part)
      this.dropCap(part)
      part.transition = createTransition(sinksOnRemoval(part.element.kind) ? 'sink' : 'leave', now)
      this.byMesh.delete(part.mesh)
      this.leaving.add(part)
    } else this.disposePart(part)
  }

  private disposePart(part: Part): void {
    this.dropCap(part)
    this.dropBehind(part)
    this.byMesh.delete(part.mesh)
    part.mesh.dispose(false, false)
    this.materials.release(part.material)
  }

  private finishLeaving(): void {
    for (const part of this.leaving) this.disposePart(part)
    this.leaving.clear()
  }

  private disposeExtra(extra: Extra): void {
    extra.mesh.dispose(false, false)
    this.materials.release(extra.material)
  }

  private dropCap(part: Part): void {
    if (!part.cap) return
    this.byMesh.delete(part.cap.mesh)
    this.disposeExtra(part.cap)
    part.cap = null
  }

  /** Cuts the body by the section plane. Moving bodies get their cut face when they arrive. */
  private updateCap(part: Part, highlight: number): void {
    const { section } = this.display
    const { mesh, bounds, offset } = part
    const axis = section?.axis ?? 'x'
    const position = section ? section.position - offset[axis] : 0
    const touched = section && bounds.min[axis] < position && bounds.max[axis] > position
    if (!touched || !mesh.isEnabled() || part.transition) {
      this.dropCap(part)
      return
    }
    const material = this.materials.cap(part.look, highlight)
    const key = `${axis}${position}`
    if (part.cap?.key === key) {
      this.materials.release(part.cap.material)
      part.cap.material = material
    } else {
      this.dropCap(part)
      const data = buildSectionCap(part.data, axis, position, capPriority(part.element.kind) * 0.0008)
      const cap = data && meshFromData(this.scene, `${part.element.id}:cap`, data)
      if (!cap) {
        this.materials.release(material)
        return
      }
      part.cap = { mesh: cap, material, key }
      this.byMesh.set(cap, part)
    }
    const cap = part.cap!.mesh
    cap.material = material.material
    cap.position.copyFrom(mesh.position)
    cap.visibility = mesh.visibility
    cap.isPickable = mesh.isPickable
  }

  private dropBehind(part: Part): void {
    if (part.behind) this.disposeExtra(part.behind)
    part.behind = null
  }

  // ------------------------------------------------------------ overlays

  private updateOverlays(overlays: readonly Overlay[]): void {
    const wanted = new Map<string, OverlayItem>()
    for (const overlay of overlays)
      for (const item of overlay.items) wanted.set(`${overlay.id}/${item.id}`, item)
    for (const [key, part] of this.overlayParts) {
      const item = wanted.get(key)
      if (item && overlaySignature(item) === part.signature) continue
      part.extras.forEach((extra) => {
        this.demoByMesh.delete(extra.mesh)
        this.disposeExtra(extra)
      })
      this.overlayParts.delete(key)
    }
    for (const [key, item] of wanted) {
      if (!this.overlayParts.has(key)) this.overlayParts.set(key, this.createOverlay(key, item))
    }
  }

  private createOverlay(key: string, item: OverlayItem): OverlayPart {
    const extras: Extra[] = []
    const put = (name: string, primitives: readonly Primitive[], material: MaterialHandle): Mesh | null => {
      const mesh = createMesh(this.scene, name, primitives)
      if (!mesh) {
        this.materials.release(material)
        return null
      }
      mesh.material = material.material
      mesh.isPickable = false
      if (item.onTop) mesh.renderingGroupId = ON_TOP_GROUP
      extras.push({ mesh, material })
      return mesh
    }
    if (item.geometry?.length) {
      const look = item.look ?? { color: '#f2a33a', pattern: 'plain', opacity: 0.4 }
      const mesh = put(`${key}:zone`, item.geometry, this.materials.surface(look, { whole: item.onTop }))
      if (mesh && item.part) {
        mesh.isPickable = true
        this.demoByMesh.set(mesh, key)
      }
    }
    if (item.arrow) {
      const color = item.look?.color ?? ARROW_COLOR
      const flow = item.arrow.flow ?? false
      const primitives = arrowPrimitives(item.arrow)
      const mesh = put(`${key}:arrow`, primitives, this.materials.signal(color, { stripes: flow }))
      // Forces inside a wall stay readable: the hidden part shines through.
      if (mesh && !item.onTop)
        extras.push(this.createBehind(mesh, this.materials.signal(color, { alpha: 0.38, behind: true })))
    }
    return { signature: overlaySignature(item), extras, flow: Boolean(item.arrow?.flow) }
  }

  private createBehind(source: Mesh, material: MaterialHandle): Extra {
    const mesh = source.clone(`${source.name}:behind`, null, true)
    mesh.material = material.material
    mesh.renderingGroupId = 1
    mesh.isPickable = false
    mesh.receiveShadows = false
    return { mesh, material }
  }

  // ------------------------------------------------------------ display

  setDisplay(options: Partial<DisplayOptions>): void {
    if (this.disposed) return
    const defined = Object.fromEntries(Object.entries(options).filter(([, value]) => value !== undefined))
    const before = this.display
    this.display = { ...before, ...defined }
    const { section, grid, sun } = this.display
    if (section?.axis !== before.section?.axis || section?.position !== before.section?.position) {
      this.plane = section
        ? new Plane(
            +(section.axis === 'x'),
            +(section.axis === 'y'),
            +(section.axis === 'z'),
            -section.position - 0.0004,
          )
        : null
      this.materials.setSection(this.plane)
    }
    this.materials.setGrid(grid)
    if (sun?.azimuth !== before.sun?.azimuth || sun?.altitude !== before.sun?.altitude)
      this.lighting.setSun(sun)
    this.applyDisplay()
    this.materials.sweep()
    this.invalidate()
  }

  /** Brings every mesh in line with the display options. Cheap enough to run after any change. */
  private applyDisplay(): void {
    const { hiddenLayers, ghostLayers, highlight, explode, xray, grid } = this.display
    const hidden = new Set(hiddenLayers)
    const ghosts = new Set(ghostLayers)
    const houseCentre = centreOf(this.houseBounds() ?? HOUSE)
    for (const part of this.parts.values()) {
      const { element, mesh } = part
      const visible = !hidden.has(element.layer)
      mesh.setEnabled(visible)
      const ghost = ghosts.has(element.layer)
      const tint = matchesAny(element.id, highlight) ? highlightTint(element) : 0
      const variant: SurfaceVariant = {
        highlight: tint,
        ground: GROUND_KINDS.has(element.kind),
        plainUnits: part.plainUnits,
      }
      const next = this.materials.surface(part.look, variant)
      this.materials.release(part.material)
      part.material = next
      if (mesh.material !== next.material) mesh.material = next.material
      mesh.isPickable = visible && !ghost
      part.offset = explodeOffset(element, centreOf(part.bounds), houseCentre, explode)

      const service = xray && visible && SERVICE_LAYERS.has(element.layer)
      if (service && !part.behind) {
        const color =
          part.look.pattern === 'metal' && part.look.color.toLowerCase() === '#ffffff'
            ? XRAY
            : part.look.color
        part.behind = this.createBehind(
          mesh,
          this.materials.signal(color, { alpha: 0.9, onTop: true, clipped: true }),
        )
      } else if (!service) this.dropBehind(part)
      this.applyPose(part)
      this.updateCap(part, tint)
    }
    this.orbit.allowBelowGround =
      this.plane !== null ||
      hidden.has('terrain') ||
      ghosts.has('terrain') ||
      (typeof this.lastView === 'object' && this.lastView.beta > Math.PI / 2)
    this.updateGuides(grid)
    this.updateOutline()
    this.updateCasters()
    this.labelsStale = true
  }

  private baseVisibility(part: Part): number {
    const { ghostLayers, opacity, xray } = this.display
    const { layer } = part.element
    if (ghostLayers.includes(layer)) return GHOST
    if (GROUND_LAYERS.has(layer)) return 1
    const faded = Math.max(0.03, Math.min(1, opacity))
    return xray && !SERVICE_LAYERS.has(layer) ? faded * 0.55 : faded
  }

  private applyPose(part: Part): void {
    const { mesh, pose, offset, bounds } = part
    mesh.scaling.y = pose.rise
    mesh.position.set(offset.x, offset.y + pose.lift + (1 - pose.rise) * bounds.min.y, offset.z)
    mesh.visibility = this.baseVisibility(part) * pose.visibility
    if (part.behind) {
      part.behind.mesh.position.copyFrom(mesh.position)
      part.behind.mesh.scaling.copyFrom(mesh.scaling)
      part.behind.mesh.visibility = pose.visibility
      part.behind.mesh.setEnabled(mesh.isEnabled())
    }
  }

  private updateCasters(): void {
    const casters: AbstractMesh[] = []
    for (const part of [...this.parts.values(), ...this.leaving]) {
      if (GROUND_KINDS.has(part.element.kind) || part.element.kind === 'groundwater') continue
      if (!part.mesh.isEnabled() || part.mesh.visibility < 0.5) continue
      if ((part.material.material.alpha ?? 1) < 0.7) continue
      casters.push(part.mesh)
    }
    this.lighting.setCasters(casters)
  }

  private updateOutline(): void {
    const meshes = (p: Part): AbstractMesh[] => (p.cap ? [p.mesh, p.cap.mesh] : [p.mesh])
    this.highlightOutline.clearSelection()
    const { highlight } = this.display
    if (highlight.length > 0) {
      const parts = [...this.parts.values()].filter(
        (p) =>
          p.element.id !== this.selected &&
          p.mesh.isEnabled() &&
          !isThin(p.element) &&
          matchesAny(p.element.id, highlight),
      )
      if (parts.length > 0) this.highlightOutline.addSelection(parts.flatMap(meshes))
    }
    this.outline.clearSelection()
    const part = this.selected ? this.parts.get(this.selected) : undefined
    if (part?.mesh.isEnabled()) this.outline.addSelection(meshes(part))
    for (const [mesh, id] of this.demoByMesh) if (id === this.selected) this.outline.addSelection([mesh])
  }

  // ------------------------------------------------------------ guides: grid, north, sizes

  private updateGuides(grid: boolean): void {
    const groundVisible = [...this.parts.values()].some(
      (p) => GROUND_KINDS.has(p.element.kind) && p.mesh.isEnabled(),
    )
    const wanted = grid ? (groundVisible ? 'arrow' : 'arrow+plane') : ''
    if (this.guides[0]?.mesh.metadata === wanted || (!wanted && this.guides.length === 0)) return
    this.guides.forEach((guide) => this.disposeExtra(guide))
    this.guides = []
    if (!wanted) return
    const { max } = PLOT
    const y = -0.3
    const x = max.x + 1.4
    const z = max.z - 3
    const arrow = createMesh(this.scene, 'guide:north', [
      {
        type: 'prism',
        y0: y,
        y1: y + 0.06,
        polygon: [
          { x: x - 0.7, z: z - 1.2 },
          { x, z: z - 0.8 },
          { x: x + 0.7, z: z - 1.2 },
          { x, z: z + 1.2 },
        ],
      },
    ])!
    const arrowMaterial = this.materials.signal('#c23b2e')
    arrow.material = arrowMaterial.material
    this.guides.push({ mesh: arrow, material: arrowMaterial })
    if (!groundVisible) {
      const plane = createMesh(this.scene, 'guide:plane', [
        {
          type: 'box',
          center: { x: (PLOT.min.x + max.x) / 2, y: y - 0.01, z: (PLOT.min.z + max.z) / 2 },
          size: { x: max.x - PLOT.min.x, y: 0.02, z: max.z - PLOT.min.z },
        },
      ])!
      const material = this.materials.surface(
        { color: '#e3e8eb', pattern: 'plain', opacity: 0.55 },
        { ground: true },
      )
      plane.material = material.material
      this.guides.push({ mesh: plane, material })
    }
    for (const { mesh } of this.guides) mesh.isPickable = false
    arrow.metadata = wanted
  }

  /** The bearing structure decides the size of the house; without it, whatever is built already. */
  private houseBounds(): Bounds | null {
    const parts = [...this.parts.values()].filter((p) => p.mesh.isEnabled())
    const frame = parts.filter((p) => ['frame', 'walls', 'slab'].includes(p.element.layer))
    const list =
      frame.length > 0
        ? frame
        : parts.filter(
            (p) =>
              p.element.layer === 'foundation' &&
              !/^fnd\.(gravel|blinding|membrane)$/.test(p.element.addedBy),
          )
    return unionBounds(list.map((p) => p.bounds))
  }

  private focusBounds(): Bounds {
    const parts = [...this.parts.values()].filter((p) => p.mesh.isEnabled())
    const lifted = (part: Part): Bounds => shift(part.bounds, part.offset)
    const house = parts.filter((p) => !GROUND_LAYERS.has(p.element.layer))
    // Pipes run far out to the street; they decide the view only when there is nothing else.
    const body = house.filter((p) => !SERVICE_LAYERS.has(p.element.layer))
    return (
      unionBounds(body.map(lifted)) ??
      unionBounds(house.map(lifted)) ??
      unionBounds(parts.map(lifted)) ?? { ...PLOT, max: { ...PLOT.max, y: 2 } }
    )
  }

  /** Size lines stand on the sides of the house that face the camera. */
  private mainDimensions(): { labels: LabelItem[]; lines: LineItem[] } {
    const bounds = this.houseBounds()
    if (!bounds) return { labels: [], lines: [] }
    const eye = this.scene.activeCamera!.globalPosition
    const { min, max } = bounds
    const centre = centreOf(bounds)
    const gap = 0.9
    const z = eye.z < centre.z ? min.z - gap : max.z + gap
    const x = eye.x < centre.x ? min.x - gap : max.x + gap
    // The height goes to the far end of the long side, so it does not cross the width line.
    const xh = eye.x < centre.x ? max.x + gap * 0.6 : min.x - gap * 0.6
    // From high above, lines at the foot of the house would run across its roof.
    const above = eye.y - centre.y > 2.5 * Math.hypot(eye.x - centre.x, eye.z - centre.z)
    const y = above ? max.y : Math.max(min.y, -0.25)
    const sizes: [string, Vec3, Vec3][] = [
      ['length', { x: min.x, y, z }, { x: max.x, y, z }],
      ['width', { x, y, z: min.z }, { x, y, z: max.z }],
    ]
    if (!above && max.y - y > 1) sizes.push(['height', { x: xh, y, z }, { x: xh, y: max.y, z }])
    return {
      lines: sizes.map(([id, from, to]) => ({ id: `size:${id}`, from, to, kind: 'dimension' })),
      labels: sizes.map(([id, from, to]) => ({
        id: `size:${id}`,
        text: formatMetres(distance(from, to)),
        at: { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, z: (from.z + to.z) / 2 },
        kind: 'dimension',
        priority: 7,
      })),
    }
  }

  private refreshLabels(): void {
    const labels: LabelItem[] = []
    const lines: LineItem[] = []
    if (this.display.labels) {
      const overlay = overlayAnnotations(this.content.overlays)
      labels.push(...overlay.labels)
      lines.push(...overlay.lines)
    }
    if (this.display.dimensions) {
      const sizes = this.mainDimensions()
      labels.push(...sizes.labels)
      lines.push(...sizes.lines)
    }
    if (this.display.grid) {
      const mark = (id: string, text: string, x: number, z: number): void => {
        labels.push({ id: `grid:${id}`, text, at: { x, y: -0.3, z }, kind: 'mark', priority: 1 })
      }
      for (let x = -5; x <= 20; x += 5) mark(`x${x}`, x === 0 ? '0' : `${x} м`, x, PLOT.min.z - 0.6)
      for (let z = -10; z <= 15; z += 5) mark(`z${z}`, z === 0 ? '0' : `${z} м`, PLOT.min.x - 0.9, z)
      mark('north', 'С', PLOT.max.x + 1.4, PLOT.max.z - 1.1)
    }
    if (this.mode === 'measure' && this.measured.length > 0) {
      const [from, to] = this.measured as [Vec3, Vec3?]
      lines.push({ id: 'measure', from, to: to ?? { ...from, y: from.y + 0.02 }, kind: 'measure' })
      if (to) {
        labels.push({
          id: 'measure',
          text: formatMetres(distance(from, to)),
          at: { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, z: (from.z + to.z) / 2 },
          kind: 'note',
          priority: 10,
        })
      } else
        labels.push({ id: 'measure', text: 'Выберите вторую точку', at: from, kind: 'note', priority: 10 })
    }
    this.labels.set(labels, lines)
  }

  // ------------------------------------------------------------ camera and modes

  setCamera(view: CameraView, options: { animate?: boolean } = {}): void {
    if (this.disposed) return
    this.lastView = view
    if (typeof view === 'object' && view.beta > Math.PI / 2) this.orbit.allowBelowGround = true
    const aspect = this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight) || 1.6
    const pose = presetPose(view, this.focusBounds(), aspect, this.display.section?.axis)
    if (pose && options.animate === false) this.quietPose = true
    if (pose) this.orbit.go(pose, performance.now(), (options.animate ?? true) && this.canAnimate())
    this.invalidate()
  }

  /** Turns the camera to the open side of the current section, if it looks from the other one. */
  faceSection(options: { animate?: boolean } = {}): void {
    const axis = this.display.section?.axis
    if (this.disposed || !axis || this.mode === 'walk') return
    const pose = this.orbit.pose
    const next = facingCut(pose, axis)
    if (next !== pose) this.setCamera(next, options)
  }

  /** Brings the camera `factor` times closer; below 1 moves it away. A walk has no distance to change. */
  zoom(factor: number, options: { animate?: boolean } = {}): void {
    if (this.disposed || this.mode === 'walk') return
    this.orbit.zoom(factor, performance.now(), (options.animate ?? true) && this.canAnimate())
    this.invalidate()
  }

  /** Metres from the camera to the point it turns around. */
  get cameraDistance(): number {
    return this.orbit.pose.radius
  }

  /** Places taken by toolbars above the canvas, CSS pixels from its top left corner. Labels keep clear of them. */
  setLabelObstacles(rects: readonly Rect[]): void {
    if (this.disposed) return
    this.labels.obstacles = [...rects]
    this.labelsStale = true
    this.invalidate()
  }

  /**
   * Orbit pose after every frame in which the user or an animated transition changed it. Stays silent after
   * `setCamera(pose, { animate: false })`, so two scenes can follow each other without a feedback loop.
   */
  onCamera(listener: (pose: OrbitPose) => void): () => void {
    this.cameraListeners.add(listener)
    return () => this.cameraListeners.delete(listener)
  }

  private reportCamera(): void {
    if (this.mode === 'walk') return
    const pose = this.orbit.pose
    const changed = !this.reportedPose || !samePose(pose, this.reportedPose)
    const quiet = this.quietPose
    this.quietPose = false
    if (!changed) return
    this.reportedPose = pose
    if (!quiet) this.cameraListeners.forEach((listener) => listener(pose))
  }

  setMode(mode: SceneMode): void {
    if (this.disposed || mode === this.mode) return
    const before = this.mode
    this.mode = mode
    if (before === 'measure') this.clearMeasure()
    if (before === 'walk') {
      this.walk.leave()
      this.orbit.camera.attachControl(true, true, 2)
    }
    if (mode === 'walk') {
      this.orbit.interrupt()
      this.orbit.camera.detachControl()
      this.scene.activeCamera = this.walk.camera
      const house = this.houseBounds() ?? HOUSE
      this.canvas.style.outline = 'none'
      this.walk.enter({ x: (house.min.x + house.max.x) / 2, z: house.min.z - 6 })
    } else this.scene.activeCamera = this.orbit.camera
    this.canvas.style.cursor = mode === 'measure' ? 'crosshair' : ''
    this.labelsStale = true
    this.invalidate()
  }

  private surfaceBelow(x: number, y: number, z: number): number | null {
    const ray = new Ray(new Vector3(x, y, z), new Vector3(0, -1, 0), 12)
    const hit = this.scene.pickWithRay(ray, (mesh) => this.byMesh.has(mesh) && mesh.isEnabled())
    return hit?.hit ? hit.pickedPoint!.y : null
  }

  // ------------------------------------------------------------ selection and measuring

  onSelect(listener: (elementId: string | null) => void): () => void {
    this.selectListeners.add(listener)
    return () => this.selectListeners.delete(listener)
  }

  /** Marks an element without calling the listeners. */
  select(elementId: string | null): void {
    if (this.disposed || this.selected === elementId) return
    this.selected = elementId
    this.updateOutline()
    this.invalidate()
  }

  onMeasure(listener: (m: Measurement | null) => void): () => void {
    this.measureListeners.add(listener)
    return () => this.measureListeners.delete(listener)
  }

  private clearMeasure(): void {
    if (this.measured.length === 0) return
    this.measured = []
    this.labelsStale = true
    this.measureListeners.forEach((listener) => listener(null))
  }

  private pick(clientX: number, clientY: number): Hit | null {
    const rect = this.canvas.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top
    const camera = this.scene.activeCamera!
    const ray = this.scene.createPickingRay(x, y, Matrix.Identity(), camera)
    ray.length = 300
    const accepts = (mesh: AbstractMesh): boolean =>
      mesh.isPickable &&
      mesh.isEnabled() &&
      // The sizes of demonstration bodies are only for the eye: nothing to measure.
      (this.byMesh.has(mesh) || (this.mode !== 'measure' && this.demoByMesh.has(mesh)))
    if (this.display.xray && this.mode !== 'measure') {
      const service = pickVisible(this.scene, ray, this.plane, (mesh) => {
        const part = this.byMesh.get(mesh)
        return part !== undefined && accepts(mesh) && SERVICE_LAYERS.has(part.element.layer)
      })
      if (service) return service
    }
    return pickVisible(this.scene, ray, this.plane, accepts)
  }

  private click(clientX: number, clientY: number): void {
    const hit = this.pick(clientX, clientY)
    if (this.mode === 'measure') {
      if (!hit) return
      if (this.measured.length === 2) this.clearMeasure()
      this.measured.push(this.snap(hit, clientX, clientY))
      if (this.measured.length === 2) {
        const [from, to] = this.measured as [Vec3, Vec3]
        const result = { from, to, distance: distance(from, to) }
        this.measureListeners.forEach((listener) => listener(result))
      }
      this.labelsStale = true
      this.invalidate()
      return
    }
    const id = hit ? (this.byMesh.get(hit.mesh)?.element.id ?? this.demoByMesh.get(hit.mesh) ?? null) : null
    // A repeated click is reported too: the user may want to see the card again.
    if (id === null && this.selected === null) return
    this.select(id)
    this.selectListeners.forEach((listener) => listener(id))
  }

  /** Corners attract the click within a few pixels, so real sizes are easy to hit. */
  private snap(hit: Hit, clientX: number, clientY: number): Vec3 {
    const plain = { x: hit.point.x, y: hit.point.y, z: hit.point.z }
    const positions = hit.faceId >= 0 ? hit.mesh.getVerticesData(VertexBuffer.PositionKind) : null
    const indices = hit.mesh.getIndices()
    if (!positions || !indices) return plain
    const rect = this.canvas.getBoundingClientRect()
    const matrix = this.scene.activeCamera!.getTransformationMatrix().asArray()
    let best = plain
    let nearest = 12
    for (let k = 0; k < 3; k++) {
      const i = indices[hit.faceId * 3 + k]! * 3
      const world = Vector3.TransformCoordinates(
        new Vector3(positions[i]!, positions[i + 1]!, positions[i + 2]!),
        hit.mesh.getWorldMatrix(),
      )
      if (this.plane && this.plane.dotCoordinate(world) > 0) continue
      const point = project(world, matrix, rect.width, rect.height)
      if (!point) continue
      const d = Math.hypot(point.x - (clientX - rect.left), point.y - (clientY - rect.top))
      if (d < nearest) {
        nearest = d
        best = { x: world.x, y: world.y, z: world.z }
      }
    }
    return best
  }

  // ------------------------------------------------------------ rendering

  /** Asks for new frames; the loop stops by itself when nothing changes. */
  private invalidate(frames = 3): void {
    this.pending = Math.max(this.pending, frames)
    this.updateLoop()
  }

  private updateLoop(): void {
    const wanted = !this.disposed && this.pending > 0 && this.onScreen && !document.hidden
    if (wanted === this.running) return
    this.running = wanted
    if (wanted) {
      this.frameTimes = []
      this.engine.runRenderLoop(this.frame)
    } else this.engine.stopRenderLoop(this.frame)
  }

  private readonly frame = (): void => {
    const now = performance.now()
    if (this.canvas.clientWidth === 0 || this.canvas.clientHeight === 0) return
    this.frameTimes.push(now)
    if (this.frameTimes.length > 60) this.frameTimes.shift()
    this.pending--
    if (this.advance(now)) this.pending = Math.max(this.pending, 2)
    this.draw()
    // Shaders compile in the background; until then meshes are missing from the picture.
    if (!this.scene.isReady(false)) {
      this.pending = Math.max(this.pending, 2)
      this.lighting.refresh()
    }
    if (this.pending <= 0) this.updateLoop()
  }

  /** Moves everything that is in motion. Returns true while there is something left to move. */
  private advance(now: number): boolean {
    let moving = false
    let landed = false
    for (const part of [...this.parts.values(), ...this.leaving]) {
      if (!part.transition) continue
      const { pose, done } = poseAt(part.transition, now)
      part.pose = pose
      if (done) part.transition = null
      if (done && this.display.section) landed = true
      moving = true
      if (done && this.leaving.has(part)) {
        this.leaving.delete(part)
        this.disposePart(part)
      } else this.applyPose(part)
    }
    if (landed) this.applyDisplay()
    if (moving) {
      this.updateCasters()
      if (this.leaving.size === 0) this.materials.sweep()
    }
    if (this.canAnimate() && [...this.overlayParts.values()].some((part) => part.flow)) {
      this.materials.setFlowOffset(((now / 1000) * 1.3) % 1)
      moving = true
    }
    const travelling =
      this.mode === 'walk' ? this.walk.tick(now) : this.orbit.tick(now, this.canvas.clientHeight)
    return moving || travelling
  }

  private draw(): void {
    this.scene.render()
    this.reportCamera()
    const matrix = this.scene.activeCamera!.getTransformationMatrix().asArray()
    let turned = false
    for (let i = 0; i < 16; i++) {
      if (Math.abs(this.lastMatrix[i]! - matrix[i]!) > 1e-5) turned = true
      this.lastMatrix[i] = matrix[i]!
    }
    if (turned) this.pending = Math.max(this.pending, 2)
    if (!turned && !this.labelsStale) return
    if (this.labelsStale || this.display.dimensions) this.refreshLabels()
    this.labelsStale = false
    this.labels.update(matrix, this.canvas.clientWidth, this.canvas.clientHeight)
  }

  private canAnimate(): boolean {
    return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  }

  private applyPixelRatio(): void {
    this.engine.setHardwareScalingLevel(1 / Math.min(2, window.devicePixelRatio || 1))
  }

  private listen(): void {
    const { signal } = this.events
    const { canvas } = this
    const wake = (): void => this.invalidate(4)
    canvas.addEventListener(
      'pointerdown',
      (event) => {
        this.orbit.interrupt()
        // The focus ring is for keyboard users only.
        canvas.style.outline = 'none'
        canvas.focus({ preventScroll: true })
        // A second finger means zoom or pan, never a click.
        this.press =
          this.press || event.button !== 0
            ? null
            : { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp }
        wake()
      },
      { signal },
    )
    canvas.addEventListener('pointermove', (event) => event.buttons !== 0 && wake(), { signal })
    window.addEventListener(
      'pointerup',
      (event) => {
        const press = this.press
        this.press = null
        if (!press || press.id !== event.pointerId) return
        const still = Math.hypot(event.clientX - press.x, event.clientY - press.y) < 5
        if (still && event.timeStamp - press.time < 600) this.click(event.clientX, event.clientY)
      },
      { signal },
    )
    window.addEventListener('pointercancel', () => (this.press = null), { signal })
    canvas.addEventListener(
      'wheel',
      () => {
        this.orbit.interrupt()
        wake()
      },
      { signal, passive: true },
    )
    // The parent holds the toolbars too: a pinch over a button must not zoom the page either.
    listenPinch(canvas.parentElement ?? canvas, (factor) => this.zoom(factor, { animate: false }), signal)
    canvas.addEventListener('keydown', wake, { signal })
    canvas.addEventListener('blur', () => canvas.style.removeProperty('outline'), { signal })
    canvas.addEventListener('contextmenu', (event) => event.preventDefault(), { signal })
    document.addEventListener('visibilitychange', () => this.invalidate(), { signal })
    const size = new ResizeObserver(() => this.resize())
    size.observe(canvas)
    const sight = new IntersectionObserver(([entry]) => {
      this.onScreen = entry!.isIntersecting
      this.invalidate()
    })
    sight.observe(canvas)
    this.observers.push(size, sight)
    // The engine rebuilds buffers and textures itself; the picture and the shadows have to be drawn again.
    this.engine.onContextRestoredObservable.add(() => {
      this.lighting.refresh()
      this.labelsStale = true
      this.invalidate(10)
    })
  }

  // ------------------------------------------------------------ service

  getStats(): SceneStats {
    const times = this.frameTimes
    const span = times.length > 1 ? times[times.length - 1]! - times[0]! : 0
    return {
      meshes: this.scene.meshes.length,
      materials: this.scene.materials.length,
      geometries: this.scene.geometries.length,
      textures: this.scene.textures.length,
      fps: span > 0 ? Math.round(((times.length - 1) / span) * 1000) : 0,
    }
  }

  /** PNG data URL with labels and dimension lines. */
  async screenshot(): Promise<string> {
    await this.scene.whenReadyAsync()
    this.lighting.refresh()
    this.labelsStale = true
    this.draw()
    const { width, height, clientWidth } = this.canvas
    const picture = document.createElement('canvas')
    picture.width = width
    picture.height = height
    const context = picture.getContext('2d')!
    context.drawImage(this.canvas, 0, 0)
    this.labels.paint(context, width / Math.max(1, clientWidth))
    return picture.toDataURL('image/png')
  }

  resize(): void {
    if (this.disposed || this.canvas.clientWidth === 0) return
    this.applyPixelRatio()
    this.engine.resize()
    this.labelsStale = true
    // Resizing clears the canvas; draw at once to avoid a flash.
    if (!document.hidden && this.onScreen) this.draw()
    this.invalidate()
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.updateLoop()
    this.events.abort()
    this.observers.forEach((observer) => observer.disconnect())
    this.selectListeners.clear()
    this.measureListeners.clear()
    this.cameraListeners.clear()
    this.walk.leave()
    this.orbit.camera.detachControl()
    this.finishLeaving()
    this.parts.forEach((part) => this.disposePart(part))
    this.parts.clear()
    this.overlayParts.forEach((part) => part.extras.forEach((extra) => this.disposeExtra(extra)))
    this.overlayParts.clear()
    this.demoByMesh.clear()
    this.guides.forEach((guide) => this.disposeExtra(guide))
    this.outline.dispose()
    this.highlightOutline.dispose()
    this.lighting.dispose()
    this.materials.dispose()
    this.labels.dispose()
    this.scene.dispose()
    this.engine.dispose()
  }
}

function overlaySignature(item: OverlayItem): string {
  return JSON.stringify([item.geometry, item.look, item.arrow, item.onTop, Boolean(item.part)])
}

function shift(bounds: Bounds, by: Vec3): Bounds {
  const move = (p: Vec3): Vec3 => ({ x: p.x + by.x, y: p.y + by.y, z: p.z + by.z })
  return { min: move(bounds.min), max: move(bounds.max) }
}
