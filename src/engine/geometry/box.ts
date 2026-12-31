import type { BoxPrimitive } from '@/domain/geometry'
import type { MeshWriter, Triple } from './writer'

/** `grain`: turn the texture so that its u axis follows the longest side (boards, beams). */
export function writeBox(writer: MeshWriter, box: BoxPrimitive, grain = false): void {
  const angle = ((box.rotY ?? 0) * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  // Clockwise seen from above for a positive angle, the same as Babylon's rotation.y.
  const axes: Triple[] = [
    [cos, 0, -sin],
    [0, 1, 0],
    [sin, 0, cos],
  ]
  const half: Triple = [box.size.x / 2, box.size.y / 2, box.size.z / 2]
  const { center } = box

  for (let axis = 0; axis < 3; axis++) {
    // Sides: u horizontal, v up. Top and bottom: u = x, v = z.
    const uAxis = axis === 0 ? 2 : 0
    const vAxis = axis === 1 ? 2 : 1
    const n = axes[axis]!
    const u = axes[uAxis]!
    const v = axes[vAxis]!
    const hu = half[uAxis]!
    const hv = half[vAxis]!
    const swap = grain && hv > hu
    for (const side of [-1, 1]) {
      const normal: Triple = [n[0] * side, n[1] * side, n[2] * side]
      const corner = (su: number, sv: number): number => {
        const h = half[axis]! * side
        const p: Triple = [
          center.x + n[0] * h + u[0] * hu * su + v[0] * hv * sv,
          center.y + n[1] * h + u[1] * hu * su + v[1] * hv * sv,
          center.z + n[2] * h + u[2] * hu * su + v[2] * hv * sv,
        ]
        const tu = p[0] * u[0] + p[1] * u[1] + p[2] * u[2]
        const tv = p[0] * v[0] + p[1] * v[1] + p[2] * v[2]
        return writer.vertex(p, normal, swap ? tv : tu, swap ? tu : tv, [
          hu * (1 + su),
          hu * (1 - su),
          hv * (1 + sv),
          hv * (1 - sv),
        ])
      }
      writer.quad(corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1))
    }
  }
}
