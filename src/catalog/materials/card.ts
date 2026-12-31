import type { Material, MaterialProperty } from '@/domain/catalog'
import type { MaterialId } from '../ids'

/** A card as it is written in this folder: the unit comes from `../units`, so it cannot disagree with the take-off. */
export type MaterialCard = Omit<Material, 'unit' | 'id' | 'alternatives'> & {
  id: MaterialId
  alternatives: MaterialId[]
}

/** `source` is a reference id from src/education/references or 'typical' (generic textbook range). */
export function prop(label: string, value: string, source = 'typical', numeric?: number, unit?: string) {
  const property: MaterialProperty = { label, value, source }
  if (numeric !== undefined) property.numeric = numeric
  if (unit !== undefined) property.unit = unit
  return property
}

export const density = (numeric: number, value: string, source = 'typical') =>
  prop('Плотность', value, source, numeric, 'кг/м³')

export const conductivity = (numeric: number, value: string, source = 'typical') =>
  prop('Теплопроводность λ', value, source, numeric, 'Вт/(м·К)')

export const strength = (value: string, source = 'typical', numeric?: number) =>
  prop('Прочность на сжатие', value, source, numeric, 'МПа')

export const fire = (value: string, source = 'typical') => prop('Реакция на огонь', value, source)
