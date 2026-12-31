import { getMaterial } from '@/catalog'
import { RSE, RSI, SIZE } from '@/construction'
import type { HouseParams } from '@/domain/building'

/** Indoor conditions of the winter lessons. Teaching values. */
export const INDOOR = { temperature: 20, humidity: 65 }

const BLOCK = { 'hollow-clay': 'hollow-clay-block', aac: 'aac-block', 'concrete-block': 'concrete-block' }

export interface WallLayer {
  name: string
  thickness: number
  conductivity: number
}

const lambda = (materialId: string, fallback: number) =>
  getMaterial(materialId)?.thermalConductivity?.numeric ?? fallback

/** Conductivity of the chosen wall insulation, W/(m K). */
export const insulationLambda = (params: HouseParams) => lambda(params.wallInsulation, 0.04)

/** Main layers of the external wall from inside to outside. Thin coats are left out: they hardly change the result. */
export function wallLayers(params: HouseParams, core: 'masonry' | 'column'): WallLayer[] {
  const layers: WallLayer[] = [
    core === 'masonry'
      ? { name: 'Блок', thickness: SIZE.wall, conductivity: lambda(BLOCK[params.wallBlock], 0.3) }
      : { name: 'Колонна', thickness: SIZE.column, conductivity: lambda('ready-mix-concrete', 2) },
  ]
  if (params.facade === 'etics' && params.wallInsulationThickness > 0)
    layers.push({
      name: 'Утеплитель',
      thickness: params.wallInsulationThickness,
      conductivity: insulationLambda(params),
    })
  return layers
}

/** Heat flow and temperatures at every border: inner surface first, outer surface last. */
export function temperatures(layers: WallLayer[], inside: number, outside: number) {
  const total = RSI + RSE + layers.reduce((sum, layer) => sum + layer.thickness / layer.conductivity, 0)
  const flow = (inside - outside) / total
  let current = inside - flow * RSI
  const borders = [current]
  for (const layer of layers) {
    current -= (flow * layer.thickness) / layer.conductivity
    borders.push(current)
  }
  return { u: 1 / total, flow, borders }
}

/** Magnus formula, °C. Good to a few tenths of a degree at room conditions. */
export function dewPoint(temperature: number, humidity: number): number {
  const g = Math.log(humidity / 100) + (17.62 * temperature) / (243.12 + temperature)
  return (243.12 * g) / (17.62 - g)
}
