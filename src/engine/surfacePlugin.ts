import type { Color3 } from '@babylonjs/core/Maths/math.color'
import type { MaterialDefines } from '@babylonjs/core/Materials/materialDefines'
import { MaterialPluginBase } from '@babylonjs/core/Materials/materialPluginBase'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { UniformBuffer } from '@babylonjs/core/Materials/uniformBuffer'

/** Shared by all materials of one scene. */
export interface SurfaceState {
  section: boolean
  grid: boolean
}

export interface SurfaceOptions {
  joint: readonly [number, number, number]
  cap: Color3
  /** Metre grid on upward faces. */
  ground: boolean
}

const DEFINES = { CP_SURFACE: true, CP_SECTION: false, CP_GRID: false }

/**
 * Three things on top of StandardMaterial, all in one draw call:
 * - joints of masonry and tiles in their own colour, thin edge lines from the `edgeDistance` attribute;
 * - metre grid on the ground;
 * - flat inner sides of solids opened by the section plane.
 */
export class SurfacePlugin extends MaterialPluginBase {
  private readonly state: SurfaceState
  private readonly options: SurfaceOptions

  constructor(material: StandardMaterial, state: SurfaceState, options: SurfaceOptions) {
    super(material, 'CpSurface', 200, { ...DEFINES }, true, false)
    this.state = state
    this.options = options
    this._enable(true)
  }

  override getClassName(): string {
    return 'CpSurfacePlugin'
  }

  override isCompatible(): boolean {
    return true
  }

  refresh(): void {
    this.markAllDefinesAsDirty()
  }

  override prepareDefines(defines: MaterialDefines): void {
    const target = defines as MaterialDefines & typeof DEFINES
    target.CP_SURFACE = true
    target.CP_SECTION = this.state.section
    target.CP_GRID = this.state.grid && this.options.ground
  }

  override getAttributes(attributes: string[]): void {
    attributes.push('edgeDistance')
  }

  override getUniforms(): { ubo: { name: string; size: number; type: string }[]; fragment: string } {
    return {
      ubo: [
        { name: 'cpJoint', size: 4, type: 'vec4' },
        { name: 'cpCap', size: 4, type: 'vec4' },
      ],
      fragment: 'uniform vec4 cpJoint;\nuniform vec4 cpCap;',
    }
  }

  override bindForSubMesh(buffer: UniformBuffer): void {
    const { joint, cap } = this.options
    buffer.updateFloat4('cpJoint', joint[0], joint[1], joint[2], 1)
    buffer.updateFloat4('cpCap', cap.r, cap.g, cap.b, 1)
  }

  override getCustomCode(shaderType: string): Record<string, string> | null {
    if (shaderType === 'vertex') {
      return {
        CUSTOM_VERTEX_DEFINITIONS: 'attribute vec4 edgeDistance;\nvarying vec4 vEdgeDistance;',
        CUSTOM_VERTEX_MAIN_END: 'vEdgeDistance = edgeDistance;',
      }
    }
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `
        varying vec4 vEdgeDistance;
        #if defined(CP_SECTION) && defined(CLIPPLANE)
          uniform vec4 vClipPlane;
        #endif
        float cpEdge() {
          vec4 d = vEdgeDistance / max(fwidth(vEdgeDistance), vec4(1e-6));
          vec2 line = 1. - smoothstep(vec2(.5), vec2(1.6), vec2(min(d.x, d.y), min(d.z, d.w)));
          if (vEdgeDistance.w < 1500.) line *= smoothstep(vec2(4.), vec2(14.), vec2(d.x + d.y, d.z + d.w));
          return max(line.x, line.y);
        }
        float cpGrid(vec2 p, float width) {
          vec2 g = abs(fract(p - .5) - .5) / max(fwidth(p), vec2(1e-6));
          return 1. - smoothstep(width - .5, width + .5, min(g.x, g.y));
        }`,
      CUSTOM_FRAGMENT_UPDATE_DIFFUSE: `
        #ifdef DIFFUSE
          diffuseColor = mix(cpJoint.rgb, diffuseColor, baseColor.a);
          baseColor.a = 1.;
        #endif`,
      CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `
        #ifdef CP_GRID
          if (normalW.y > .5) {
            float cpMinor = cpGrid(vPositionW.xz, .5) * .28 * (1. - smoothstep(.12, .4, fwidth(vPositionW.x) + fwidth(vPositionW.z)));
            float cpMajor = cpGrid(vPositionW.xz / 5., .9) * .5;
            color.rgb = mix(color.rgb, vec3(.12, .17, .22), max(cpMinor, cpMajor));
          }
        #endif
        color.rgb *= 1. - .42 * cpEdge();
        #if defined(CP_SECTION) && defined(CLIPPLANE)
          // Seen through the cut, a back face is the inside of a solid. The real cap lies in front of it;
          // the same flat colour here hides hairline gaps.
          if (!gl_FrontFacing) {
            if (dot(vec4(vEyePosition.xyz, 1.), vClipPlane) <= 0.) discard;
            color.rgb = cpCap.rgb;
          }
        #endif`,
    }
  }
}
