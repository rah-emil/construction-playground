import type { Material, MaterialCategory } from '@/domain/catalog'
import { MATERIAL_UNITS } from '../units'
import type { MaterialCard } from './card'
import { CONCRETE_STEEL } from './concrete-steel'
import { ELECTRICAL } from './electrical'
import { FLOORING } from './flooring'
import { GROUND_WATERPROOFING } from './ground-waterproofing'
import { HVAC_SOLAR } from './hvac-solar'
import { INSULATION } from './insulation'
import { LANDSCAPE } from './landscape'
import { MASONRY } from './masonry'
import { MORTARS_FINISHES } from './mortars-finishes'
import { OPENINGS } from './openings'
import { PLUMBING } from './plumbing'

const cards: MaterialCard[] = [
  ...CONCRETE_STEEL,
  ...GROUND_WATERPROOFING,
  ...INSULATION,
  ...MASONRY,
  ...MORTARS_FINISHES,
  ...FLOORING,
  ...OPENINGS,
  ...PLUMBING,
  ...ELECTRICAL,
  ...HVAC_SOLAR,
  ...LANDSCAPE,
]

export const MATERIALS: Material[] = cards.map((card) => ({ ...card, unit: MATERIAL_UNITS[card.id] }))

const byId = new Map(MATERIALS.map((material) => [material.id, material]))

export function getMaterial(id: string): Material | undefined {
  return byId.get(id)
}

export const MATERIAL_CATEGORIES: Record<MaterialCategory, string> = {
  concrete: 'Бетон',
  steel: 'Сталь и арматура',
  masonry: 'Кладка',
  timber: 'Дерево и опалубка',
  insulation: 'Теплоизоляция',
  waterproofing: 'Гидро- и пароизоляция',
  aggregates: 'Щебень, песок и дренаж',
  mortars: 'Растворы, клеи и стяжки',
  finishes: 'Внутренняя отделка',
  flooring: 'Напольные покрытия',
  openings: 'Окна и двери',
  plumbing: 'Вода и канализация',
  electrical: 'Электрика и связь',
  hvac: 'Вентиляция и климат',
  solar: 'Солнечная энергия',
  facade: 'Фасад',
  landscape: 'Участок',
  fixings: 'Крепёж и герметики',
}
