import { CONSUMPTION, unitOf } from '@/catalog/units'
import type { EquipmentId, MaterialId, WorkId } from '@/catalog/ids'
import type { FormulaInput, TakeoffLine } from '@/domain/estimate'

/** { "Длина": [15, 'м'] } — short form of the formula inputs. */
export type Inputs = Record<string, [number, string]>

function line(
  itemType: TakeoffLine['itemType'],
  itemId: string,
  quantity: number,
  formula: string,
  inputs: Inputs,
): TakeoffLine {
  const list: FormulaInput[] = Object.entries(inputs).map(([label, [value, unit]]) => ({
    label,
    value,
    unit,
  }))
  return { itemType, itemId, quantity, unit: unitOf(itemId)!, formula, inputs: list }
}

export const material = (
  id: MaterialId,
  quantity: number,
  formula: string,
  inputs: Inputs = {},
): TakeoffLine => line('material', id, quantity, formula, inputs)
export const work = (id: WorkId, quantity: number, formula: string, inputs: Inputs = {}): TakeoffLine =>
  line('work', id, quantity, formula, inputs)
export const equipment = (
  id: EquipmentId,
  quantity: number,
  formula: string,
  inputs: Inputs = {},
): TakeoffLine => line('equipment', id, quantity, formula, inputs)

/** Material by consumption per unit of a base quantity, e.g. adhesive per m2. */
export function byRate(
  id: MaterialId,
  base: number,
  rate: number,
  baseLabel: string,
  unit = 'м²',
): TakeoffLine {
  return material(id, base * rate, `${baseLabel.toLowerCase()} × расход`, {
    [baseLabel]: [base, unit],
    'Расход на единицу': [rate, `на 1 ${unit}`],
  })
}

/** Same net quantity for the material and the work that installs it. */
export function pair(
  m: MaterialId,
  w: WorkId,
  quantity: number,
  formula: string,
  inputs: Inputs = {},
): TakeoffLine[] {
  return [material(m, quantity, formula, inputs), work(w, quantity, formula, inputs)]
}

/** Concrete with pouring and pump time. Pump: 1 h per 20 m3, a teaching rate. */
export function concrete(volume: number, formula: string, inputs: Inputs, pump = true): TakeoffLine[] {
  const lines = pair('ready-mix-concrete', 'work-concreting', volume, formula, inputs)
  if (pump) {
    lines.push(
      equipment('eq-concrete-pump', volume / 20, 'объём бетона ÷ производительность', {
        'Объём бетона': [volume, 'м³'],
        Производительность: [20, 'м³/ч'],
      }),
    )
  }
  return lines
}

export function formwork(area: number, formula: string, inputs: Inputs): TakeoffLine[] {
  return [
    material('formwork-plywood', area, formula, inputs),
    byRate('formwork-timber', area, CONSUMPTION.formworkTimberPerM2, 'Площадь опалубки'),
    work('work-formwork', area, formula, inputs),
  ]
}
