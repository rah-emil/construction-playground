import type { HouseParams, LayerId } from '@/domain/building'

export const DEFAULT_PARAMS: HouseParams = {
  length: 15,
  width: 9.6,
  storeyHeight: 3.3,
  windowScale: 1,
  foundation: 'raft',
  wallBlock: 'hollow-clay',
  wallInsulation: 'eps',
  wallInsulationThickness: 0.08,
  roofInsulationThickness: 0.1,
  roofCover: 'bitumen',
  facade: 'etics',
  floorFinish: 'porcelain-tile',
  tileSize: 0.6,
  orientation: 0,
  pvPanels: 10,
  pool: false,
}

export type NumericParam =
  | 'length'
  | 'width'
  | 'storeyHeight'
  | 'windowScale'
  | 'wallInsulationThickness'
  | 'roofInsulationThickness'
  | 'tileSize'
  | 'orientation'
  | 'pvPanels'

export const PARAM_LIMITS: Record<
  NumericParam,
  { min: number; max: number; step: number; label: string; unit: string }
> = {
  length: { min: 13, max: 18, step: 0.1, label: 'Длина дома', unit: 'м' },
  width: { min: 8.6, max: 12, step: 0.1, label: 'Ширина дома', unit: 'м' },
  storeyHeight: { min: 3.2, max: 4, step: 0.05, label: 'Высота этажа', unit: 'м' },
  windowScale: { min: 0.6, max: 1.5, step: 0.05, label: 'Ширина окон', unit: '×' },
  wallInsulationThickness: { min: 0, max: 0.2, step: 0.01, label: 'Утеплитель стен', unit: 'м' },
  roofInsulationThickness: { min: 0, max: 0.3, step: 0.01, label: 'Утеплитель кровли', unit: 'м' },
  tileSize: { min: 0.2, max: 1.2, step: 0.05, label: 'Сторона плитки пола', unit: 'м' },
  orientation: { min: -180, max: 180, step: 5, label: 'Поворот террасы от юга', unit: '°' },
  pvPanels: { min: 0, max: 18, step: 1, label: 'Солнечные панели', unit: 'шт' },
}

const CHOICES = {
  foundation: ['raft', 'strip', 'pad', 'pile'],
  wallBlock: ['hollow-clay', 'aac', 'concrete-block'],
  wallInsulation: ['eps', 'xps', 'mineral-wool'],
  roofCover: ['bitumen', 'pvc-membrane'],
  facade: ['etics', 'plain-render'],
  floorFinish: ['porcelain-tile', 'laminate', 'engineered-wood'],
} as const

/** Unknown, missing and out-of-range values become valid ones: the generator never fails on saved data. */
export function normalizeParams(input: Partial<HouseParams>): HouseParams {
  const result: HouseParams = { ...DEFAULT_PARAMS, ...input }
  for (const key of Object.keys(PARAM_LIMITS) as NumericParam[]) {
    const { min, max } = PARAM_LIMITS[key]
    const value = Number(result[key])
    result[key] = Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : DEFAULT_PARAMS[key]
  }
  result.pvPanels = Math.round(result.pvPanels)
  result.pool = result.pool === true
  for (const key of Object.keys(CHOICES) as (keyof typeof CHOICES)[]) {
    if (!(CHOICES[key] as readonly string[]).includes(result[key])) {
      Object.assign(result, { [key]: DEFAULT_PARAMS[key] })
    }
  }
  return result
}

/** Sizes that are the same in every variant of the house, m. Teaching assumptions, not a design. */
export const SIZE = {
  column: 0.3,
  beamWidth: 0.3,
  /** Height of the beam including the slab. */
  beamHeight: 0.5,
  roofSlab: 0.2,
  wall: 0.25,
  partition: 0.1,
  parapet: 0.2,
  /** Topsoil put back on the finished ground. The stripped depth comes from the soil profile. */
  topsoil: 0.2,
  /** Free strip around the foundation inside the pit. */
  pitMargin: 0.8,
  corridor: 1.2,
  plaster: 0.015,
  floorInsulation: 0.06,
  floorFinish: 0.015,
  /** Gap between masonry and beam, filled with foam. */
  topJoint: 0.02,
  plinthInsulation: 0.05,
} as const

export const PLOT = { x0: -7.5, z0: -11, x1: 22.5, z1: 19 } as const

export interface Levels {
  /** Finished ground around the house. */
  ground: number
  /** Graded building platform, mineral soil. */
  platform: number
  slabTop: 0
  finishedFloor: number
  sill: number
  /** Sill of small windows in wet rooms. */
  highSill: number
  /** Underside of lintels over external openings. */
  lintel: number
  lintelTop: number
  /** Top of internal door openings. */
  doorHead: number
  ceiling: number
  beamBottom: number
  roofSlabBottom: number
  roofSlabTop: number
  parapetTop: number
}

export function levelsFor(params: Pick<HouseParams, 'storeyHeight' | 'roofInsulationThickness'>): Levels {
  const top = params.storeyHeight
  const beamBottom = top - SIZE.beamHeight
  return {
    ground: -0.3,
    platform: -0.3 - SIZE.topsoil,
    slabTop: 0,
    finishedFloor: 0.15,
    sill: 1.05,
    highSill: 1.65,
    lintel: 2.4,
    lintelTop: 2.6,
    doorHead: 2.25,
    ceiling: beamBottom - 0.05,
    beamBottom,
    roofSlabBottom: top - SIZE.roofSlab,
    roofSlabTop: top,
    parapetTop: top + Math.max(0.5, params.roofInsulationThickness + 0.42),
  }
}

/** Levels of the default house. For a changed house use `levelsFor(model.params)`. */
export const LEVELS: Levels = levelsFor(DEFAULT_PARAMS)

export const LAYERS: { id: LayerId; label: string; color: string }[] = [
  { id: 'terrain', label: 'Рельеф', color: '#7fa35b' },
  { id: 'soil', label: 'Слои грунта', color: '#a47b52' },
  { id: 'water', label: 'Грунтовые воды', color: '#4a90c2' },
  { id: 'site', label: 'Стройплощадка', color: '#e0a030' },
  { id: 'earthworks', label: 'Земляные работы', color: '#8b6b4a' },
  { id: 'foundation', label: 'Фундамент', color: '#8f9499' },
  { id: 'formwork', label: 'Опалубка', color: '#c79a5b' },
  { id: 'rebar', label: 'Арматура', color: '#8a4b38' },
  { id: 'frame', label: 'Каркас', color: '#9aa0a6' },
  { id: 'slab', label: 'Перекрытие', color: '#a9aeb3' },
  { id: 'walls', label: 'Наружные стены', color: '#c4693d' },
  { id: 'partitions', label: 'Перегородки', color: '#d08a5e' },
  { id: 'openings', label: 'Окна и двери', color: '#4f7f9f' },
  { id: 'roof', label: 'Кровля', color: '#5d6670' },
  { id: 'insulation', label: 'Утепление', color: '#f0c95a' },
  { id: 'waterproofing', label: 'Гидроизоляция', color: '#34495e' },
  { id: 'plumbing', label: 'Водоснабжение', color: '#2f7ed8' },
  { id: 'sewer', label: 'Канализация и ливнёвка', color: '#8a5a2b' },
  { id: 'electrical', label: 'Электрика', color: '#e74c3c' },
  { id: 'low-current', label: 'Слаботочные сети', color: '#9b59b6' },
  { id: 'ventilation', label: 'Вентиляция', color: '#5dade2' },
  { id: 'hvac', label: 'Отопление и охлаждение', color: '#17a589' },
  { id: 'solar', label: 'Солнечные системы', color: '#1f3a68' },
  { id: 'finishes', label: 'Отделка', color: '#e8e0d2' },
  { id: 'furniture', label: 'Мебель и сантехника', color: '#b58b63' },
  { id: 'facade', label: 'Фасад', color: '#f4efe6' },
  { id: 'landscape', label: 'Участок и благоустройство', color: '#5f9e4a' },
]
