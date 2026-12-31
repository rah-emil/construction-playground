import { Constants } from '@babylonjs/core/Engines/constants'
import { Material } from '@babylonjs/core/Materials/material'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { Plane } from '@babylonjs/core/Maths/math.plane'
import type { Scene } from '@babylonjs/core/scene'
import type { MaterialLook, SurfacePattern } from '@/domain/catalog'
import { NEUTRAL, PATTERNS, PATTERN_SIZE, patternPixels } from './patterns'
import { SurfacePlugin, type SurfaceState } from './surfacePlugin'

export interface SurfaceVariant {
  /** Ignores the section plane. */
  whole?: boolean
  /** Strength of the highlight tint, 0 = none. */
  highlight?: number
  ground?: boolean
  /** Every primitive is one brick/tile already: do not draw joints over them. */
  plainUnits?: boolean
}

export interface MaterialHandle {
  readonly key: string
  readonly material: Material
}

interface Slot extends MaterialHandle {
  users: number
  plugin?: SurfacePlugin
  textureKey?: string
  /** Obeys the section plane. */
  clipped: boolean
}

/** Mixed into the colour of highlighted parts. */
const HIGHLIGHT = new Color3(1, 0.56, 0.08)
const LOOSE: readonly SurfacePattern[] = ['soil', 'gravel', 'grass', 'water']

export function parseColor(hex: string): Color3 {
  return /^#[0-9a-f]{6}$/i.test(hex) ? Color3.FromHexString(hex) : new Color3(0.7, 0.7, 0.7)
}

const tinted = (look: MaterialLook, highlight = 0): Color3 =>
  Color3.Lerp(parseColor(look.color), HIGHLIGHT, highlight)

const capColor = (look: MaterialLook, highlight = 0): Color3 => tinted(look, highlight).scale(0.84)

/** Materials are shared by look and counted: a material without users is disposed by `sweep`. */
export class MaterialLibrary {
  private readonly scene: Scene
  private readonly slots = new Map<string, Slot>()
  private readonly textures = new Map<string, { texture: RawTexture; users: number }>()
  private readonly state: SurfaceState = { section: false, grid: false }
  private clipPlane: Plane | null = null

  constructor(scene: Scene) {
    this.scene = scene
  }

  /** Textured solid of the house. */
  surface(look: MaterialLook, variant: SurfaceVariant = {}): MaterialHandle {
    const pattern = variant.plainUnits ? 'plain' : look.pattern
    const spec = PATTERNS[look.pattern]
    const key = [
      'surface',
      look.color.toLowerCase(),
      pattern,
      look.pattern,
      look.opacity ?? spec.opacity,
      look.scale ?? spec.scale,
      variant.highlight ?? 0,
      variant.ground ? 'g' : '',
      variant.whole ? 'w' : '',
    ].join('|')
    return this.acquire(key, () => {
      const material = new StandardMaterial(key, this.scene)
      const color = tinted(look, variant.highlight)
      // Groundwater shares its space with the soil; its sides win over the sides of the soil block.
      if (look.pattern === 'water') material.zOffset = -2
      material.diffuseColor = color
      material.specularColor = Color3.White().scale(spec.gloss)
      material.specularPower = spec.gloss > 0.3 ? 72 : 28
      material.emissiveColor = HIGHLIGHT.scale((variant.highlight ?? 0) * 0.3)
      material.alpha = look.opacity ?? spec.opacity
      material.maxSimultaneousLights = 2
      let textureKey: string | undefined
      if (PATTERNS[pattern].textured) {
        textureKey = `${pattern}|${look.scale ?? spec.scale}`
        material.diffuseTexture = this.texture(textureKey, pattern, (look.scale ?? spec.scale) * spec.repeats)
      }
      const plugin = new SurfacePlugin(material, this.state, {
        joint: spec.joint,
        cap: capColor(look, variant.highlight),
        ground: variant.ground ?? false,
      })
      const clipped = !variant.whole
      if (clipped) this.applySection(material)
      return { material, plugin, textureKey, clipped }
    })
  }

  /** Cut face of a section: flat, hatched; loose materials show their grain instead. */
  cap(look: MaterialLook, highlight = 0): MaterialHandle {
    const loose = LOOSE.includes(look.pattern)
    const opacity = look.opacity ?? PATTERNS[look.pattern].opacity
    const key = ['cap', look.color.toLowerCase(), loose ? look.pattern : 'hatch', opacity, highlight].join(
      '|',
    )
    return this.acquire(key, () => {
      const material = new StandardMaterial(key, this.scene)
      material.disableLighting = true
      material.diffuseColor = Color3.Black()
      material.specularColor = Color3.Black()
      material.emissiveColor = capColor(look, highlight)
      material.alpha = opacity
      const textureKey = loose ? `${look.pattern}|${PATTERNS[look.pattern].scale}` : 'hatch'
      material.diffuseTexture = loose
        ? this.texture(
            textureKey,
            look.pattern,
            PATTERNS[look.pattern].scale * PATTERNS[look.pattern].repeats,
          )
        : this.hatchTexture()
      return { material, textureKey, clipped: false }
    })
  }

  /** Flat bright colour for arrows and markers. `stripes` moves with `flowOffset`; `behind` shows only the hidden part, `onTop` ignores depth. */
  signal(
    color: string,
    options: { alpha?: number; stripes?: boolean; behind?: boolean; onTop?: boolean; clipped?: boolean } = {},
  ): MaterialHandle {
    const { alpha = 1, stripes = false, behind = false, onTop = false, clipped = false } = options
    const key = ['signal', color.toLowerCase(), alpha, stripes, behind, onTop, clipped].join('|')
    return this.acquire(key, () => {
      const material = new StandardMaterial(key, this.scene)
      const base = parseColor(color)
      material.diffuseColor = base.scale(0.35)
      material.emissiveColor = base.scale(0.72)
      material.specularColor = Color3.Black()
      material.alpha = alpha
      material.maxSimultaneousLights = 2
      let textureKey: string | undefined
      if (stripes) {
        textureKey = 'flow'
        material.disableLighting = true
        material.emissiveColor = Color3.Lerp(base, Color3.White(), 0.15)
        material.diffuseTexture = this.flowTexture()
      }
      if (onTop) {
        // Faded walls write no depth, so "behind something" cannot be tested here: x-ray draws over everything.
        material.depthFunction = Constants.ALWAYS
        material.disableDepthWrite = true
      }
      if (behind) {
        material.disableLighting = true
        material.emissiveColor = base
        material.depthFunction = Constants.GREATER
        material.disableDepthWrite = true
      }
      if (clipped) this.applySection(material)
      return { material, textureKey, clipped }
    })
  }

  release(handle: MaterialHandle): void {
    const slot = this.slots.get(handle.key)
    if (slot) slot.users--
  }

  /** Frees everything nobody uses. Called after a content change, so A -> B -> A does not rebuild shared materials. */
  sweep(): void {
    for (const [key, slot] of this.slots) {
      if (slot.users > 0) continue
      slot.material.dispose(false, false)
      this.slots.delete(key)
      const entry = slot.textureKey ? this.textures.get(slot.textureKey) : undefined
      if (entry && --entry.users === 0) {
        entry.texture.dispose()
        this.textures.delete(slot.textureKey!)
      }
    }
  }

  setSection(plane: Plane | null): void {
    const toggled = (plane !== null) !== this.state.section
    this.clipPlane = plane
    this.state.section = plane !== null
    for (const slot of this.slots.values()) {
      if (slot.clipped) this.applySection(slot.material)
      if (toggled) slot.plugin?.refresh()
    }
  }

  setGrid(visible: boolean): void {
    if (this.state.grid === visible) return
    this.state.grid = visible
    for (const slot of this.slots.values()) slot.plugin?.refresh()
  }

  setFlowOffset(offset: number): void {
    const flow = this.textures.get('flow')
    if (flow) flow.texture.uOffset = -offset
  }

  dispose(): void {
    for (const slot of this.slots.values()) slot.users = 0
    this.sweep()
  }

  private applySection(material: Material): void {
    material.clipPlane = this.clipPlane
    // Inner sides of opened solids are drawn flat, see SurfacePlugin.
    material.backFaceCulling = !this.state.section
  }

  private acquire(key: string, create: () => Omit<Slot, 'key' | 'users'>): MaterialHandle {
    let slot = this.slots.get(key)
    if (!slot) {
      slot = { key, users: 0, ...create() }
      this.slots.set(key, slot)
    }
    slot.users++
    return slot
  }

  private texture(key: string, pattern: SurfacePattern, period: number): RawTexture {
    return this.shared(key, () => {
      const texture = this.raw(patternPixels(pattern), PATTERN_SIZE, PATTERN_SIZE)
      texture.uScale = 1 / period
      texture.vScale = 1 / period
      texture.level = 1 / NEUTRAL
      texture.anisotropicFilteringLevel = 8
      return texture
    })
  }

  private hatchTexture(): RawTexture {
    return this.shared('hatch', () => {
      const size = 128
      const pixels = new Uint8Array(size * size * 4)
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          // Two diagonal lines per repeat.
          const d = Math.abs(((x + y) % 64) + 0.5 - 32)
          const light = 255 - 84 * Math.max(0, Math.min(1, 3.5 - d))
          pixels.set([light, light, light, 255], (y * size + x) * 4)
        }
      }
      const texture = this.raw(pixels, size, size)
      texture.uScale = 1 / 0.36
      texture.vScale = 1 / 0.36
      texture.anisotropicFilteringLevel = 8
      return texture
    })
  }

  private flowTexture(): RawTexture {
    return this.shared('flow', () => {
      const size = 32
      const pixels = new Uint8Array(size * 4)
      for (let i = 0; i < size; i++) {
        const t = i / size
        // A dash with a bright front: the direction is readable even in a still picture.
        const light = t < 0.6 ? 150 + 105 * (t / 0.6) : 105
        pixels.set([light, light, light, 255], i * 4)
      }
      const texture = this.raw(pixels, size, 1)
      texture.uScale = 1 / 0.45
      return texture
    })
  }

  private shared(key: string, create: () => RawTexture): RawTexture {
    let entry = this.textures.get(key)
    if (!entry) {
      entry = { texture: create(), users: 0 }
      this.textures.set(key, entry)
    }
    entry.users++
    return entry.texture
  }

  private raw(pixels: Uint8Array, width: number, height: number): RawTexture {
    const texture = RawTexture.CreateRGBATexture(
      pixels,
      width,
      height,
      this.scene,
      true,
      false,
      Texture.TRILINEAR_SAMPLINGMODE,
    )
    texture.wrapU = Texture.WRAP_ADDRESSMODE
    texture.wrapV = Texture.WRAP_ADDRESSMODE
    return texture
  }
}
