import type { GridSolidPrimitive, Primitive } from '@/domain/geometry'
import { writeBox } from './box'
import { writeGridSolid } from './gridSolid'
import { writePrism } from './prism'
import { writeCylinder, writeSphere, writeTube } from './round'
import { MeshWriter, type MeshData } from './writer'

export { visibleIndices, type MeshData } from './writer'
export * from './bounds'
export { buildSectionCap, type Axis } from './section'

/** All primitives of one element in one vertex buffer. `grain` turns wood fibres along the longest side. */
export function buildMeshData(primitives: readonly Primitive[], options: { grain?: boolean } = {}): MeshData {
  const writer = new MeshWriter()
  for (const primitive of primitives) {
    writer.startGroup()
    switch (primitive.type) {
      case 'box':
        writeBox(writer, primitive, options.grain)
        break
      case 'cylinder':
        writeCylinder(writer, primitive)
        break
      case 'tube':
        writeTube(writer, primitive)
        break
      case 'prism':
        writePrism(writer, primitive, options.grain)
        break
      case 'gridSolid':
        writeGridSolid(
          writer,
          primitive,
          primitives.filter(
            (other) => other.type === 'gridSolid' && other !== primitive,
          ) as GridSolidPrimitive[],
        )
        break
      case 'sphere':
        writeSphere(writer, primitive)
        break
    }
  }
  return writer.finish()
}
