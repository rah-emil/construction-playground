import type { MaterialLook } from '@/domain/catalog'
import type { SceneContext } from '@/domain/education'
import type { SoilProfile, SoilType } from '@/domain/environment'
import type { BoxPrimitive, Primitive, Vec3 } from '@/domain/geometry'

export const look = (
  color: string,
  opacity = 1,
  pattern: MaterialLook['pattern'] = 'plain',
): MaterialLook => ({
  color,
  pattern,
  opacity,
})
export const LOAD = look('#c2410c')
export const WATER = look('#2f7fb8')
export const CONCRETE = look('#b4b8ba', 1, 'concrete')
export const INK = look('#1f2933')

const PATTERN: Partial<Record<SoilType, MaterialLook['pattern']>> = {
  rock: 'concrete',
  gravel: 'gravel',
  fill: 'gravel',
}
export const soilLook = (soil: SoilType, color: string): MaterialLook =>
  look(color, 1, PATTERN[soil] ?? 'soil')

export const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
export const box = (
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
): BoxPrimitive => ({
  type: 'box',
  center: v((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  size: v(x1 - x0, y1 - y0, z1 - z0),
})
export const rod = (from: Vec3, to: Vec3, radius: number): Primitive => ({
  type: 'cylinder',
  from,
  to,
  radius,
})

/** Layers of a profile with their depth below the surface. */
export function depthsOf(profile: SoilProfile) {
  let top = 0
  return profile.layers.map((layer) => {
    const from = top
    top += layer.thickness
    return { ...layer, from, to: top }
  })
}

export const groundOf =
  ({ model, environment }: SceneContext) =>
  (z: number) =>
    -0.3 + Math.tan((environment.site.slope * Math.PI) / 180) * (z - model.params.width / 2)
