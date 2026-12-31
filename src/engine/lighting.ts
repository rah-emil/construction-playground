import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator'
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent'
import { RenderTargetTexture } from '@babylonjs/core/Materials/Textures/renderTargetTexture'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import type { Scene } from '@babylonjs/core/scene'
import type { DisplayOptions } from './types'

/** Unit vector towards the sun. Azimuth clockwise from north (+z), east is +x. */
export function sunVector(azimuth: number, altitude: number): { x: number; y: number; z: number } {
  const a = (azimuth * Math.PI) / 180
  const h = (altitude * Math.PI) / 180
  return { x: Math.sin(a) * Math.cos(h), y: Math.sin(h), z: Math.cos(a) * Math.cos(h) }
}

const DEFAULT_SUN = { azimuth: 205, altitude: 48 }

/** Soft sky light plus one sun. The shadow map is redrawn only when something moved. */
export class Lighting {
  private readonly sky: HemisphericLight
  private readonly sun: DirectionalLight
  private readonly shadows: ShadowGenerator

  constructor(scene: Scene) {
    this.sky = new HemisphericLight('sky', new Vector3(0.15, 1, -0.1), scene)
    this.sky.groundColor = new Color3(0.72, 0.71, 0.69)
    this.sky.specular = Color3.Black()
    this.sun = new DirectionalLight('sun', new Vector3(0, -1, 0), scene)
    this.sun.diffuse = new Color3(1, 0.97, 0.91)
    this.sun.position = new Vector3(7.5, 40, 5)
    // Fixed depth range (the sun stands 45 m away), so the bias means the same few centimetres in every scene.
    this.sun.shadowMinZ = 1
    this.sun.shadowMaxZ = 110
    this.shadows = new ShadowGenerator(2048, this.sun)
    this.shadows.usePercentageCloserFiltering = true
    this.shadows.filteringQuality = ShadowGenerator.QUALITY_MEDIUM
    this.shadows.bias = 0.0004
    this.shadows.normalBias = 0.015
    this.setSun(null)
    this.refresh()
  }

  setSun(sun: DisplayOptions['sun']): void {
    const { azimuth, altitude } = sun ?? DEFAULT_SUN
    const up = Math.max(0, Math.min(1, altitude / 12))
    // Below the horizon there is only faint sky light.
    const direction = sunVector(azimuth, Math.max(4, altitude))
    this.sun.direction = new Vector3(-direction.x, -direction.y, -direction.z)
    this.sun.position = new Vector3(7.5 + direction.x * 45, direction.y * 45, 5 + direction.z * 45)
    this.sun.intensity = 0.6 * up
    this.sun.diffuse = Color3.Lerp(
      new Color3(1, 0.76, 0.52),
      new Color3(1, 0.97, 0.91),
      Math.min(1, altitude / 35),
    )
    this.sky.intensity = altitude > 0 ? 0.52 + 0.08 * up : 0.42
    this.shadows.setDarkness(0.25)
    this.refresh()
  }

  setCasters(meshes: AbstractMesh[]): void {
    this.shadows.getShadowMap()!.renderList = meshes
    this.refresh()
  }

  refresh(): void {
    this.shadows.getShadowMap()!.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE
  }

  dispose(): void {
    this.shadows.dispose()
    this.sun.dispose()
    this.sky.dispose()
  }
}
