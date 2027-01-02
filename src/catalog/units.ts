import type { Unit } from '@/domain/estimate'
import type { EquipmentId, MaterialId, WorkId } from './ids'

/**
 * The only place that fixes the unit of every estimate item. The building model writes its take-off in these units,
 * cards and prices use the same ones. The reasons are in docs/materials-catalog.md.
 */
export const MATERIAL_UNITS: Record<MaterialId, Unit> = {
  'ready-mix-concrete': 'm3',
  'lean-concrete': 'm3',
  'rebar-b500': 'kg',
  'tie-wire': 'kg',
  'rebar-spacer': 'pcs',
  'formwork-plywood': 'm2', // contact area with concrete, one use
  'formwork-timber': 'm3', // one use
  'crushed-stone': 'm3', // compacted volume in place
  sand: 'm3',
  geotextile: 'm2',
  'pe-membrane': 'm2',
  'bitumen-membrane': 'm2', // area of one layer: two layers = double area
  'bitumen-primer': 'l',
  'pvc-membrane': 'm2',
  'drainage-pipe': 'm',
  xps: 'm3', // thickness is a parameter of the house, so insulation is measured by volume
  eps: 'm3',
  'mineral-wool': 'm3',
  'hollow-clay-block': 'pcs', // see BLOCK_FORMATS
  'aac-block': 'pcs',
  'concrete-block': 'pcs',
  'masonry-mortar': 'kg', // dry mix
  'thin-bed-adhesive': 'kg',
  'precast-lintel': 'm',
  'wall-tie': 'pcs',
  'cement-plaster': 'kg',
  'gypsum-plaster': 'kg',
  'gypsum-board': 'm2',
  'cement-screed': 'm3',
  'liquid-waterproofing': 'kg',
  'sealing-tape': 'm',
  'tile-adhesive': 'kg',
  'tile-grout': 'kg',
  'porcelain-tile': 'm2',
  'ceramic-wall-tile': 'm2',
  laminate: 'm2',
  'engineered-wood': 'm2',
  'wall-putty': 'kg',
  'interior-paint': 'l',
  'etics-adhesive': 'kg', // bonding + base coat
  'fibreglass-mesh': 'm2',
  'facade-render': 'kg',
  'aluminium-window': 'm2', // area of the opening
  'external-door': 'pcs',
  'internal-door': 'pcs',
  sealant: 'm', // length of joint
  'pu-foam': 'm', // length of joint
  'vapour-barrier': 'm2',
  'roof-drain': 'pcs',
  'roof-gravel': 'm3',
  'parapet-coping': 'm',
  'pvc-sewer-pipe': 'm',
  'inspection-chamber': 'pcs',
  'pex-pipe': 'm',
  'pipe-insulation': 'm',
  'copper-cable': 'm',
  conduit: 'm',
  'distribution-board': 'pcs',
  'earthing-conductor': 'm',
  'socket-switch': 'pcs',
  luminaire: 'pcs',
  'data-cable': 'm',
  'ventilation-duct': 'm',
  'ventilation-fan': 'pcs',
  'split-ac': 'set', // indoor + outdoor unit
  'refrigerant-pipe': 'm', // insulated pair liquid + gas
  'underfloor-pipe': 'm',
  'smoke-detector': 'pcs',
  'solar-collector': 'pcs',
  'hot-water-tank': 'pcs',
  'cold-water-tank': 'pcs',
  'pressure-set': 'set',
  'water-heater-switch': 'pcs',
  'pv-module': 'pcs',
  'pv-inverter': 'pcs',
  toilet: 'pcs',
  washbasin: 'pcs',
  'shower-set': 'set',
  'kitchen-unit': 'm', // running metre along the wall
  'concrete-paver': 'm2',
  'kerb-stone': 'm',
  'temporary-fence': 'm',
  'metal-fence': 'm',
  plant: 'pcs',
  'drip-irrigation': 'm',
  'pool-shell': 'set',
}

export const WORK_UNITS: Record<WorkId, Unit> = {
  'work-site-clearing': 'm2',
  'work-temporary-facilities': 'set',
  'work-setting-out': 'set',
  'work-topsoil': 'm3',
  'work-excavation': 'm3',
  'work-soil-removal': 'm3',
  'work-drainage': 'm',
  'work-gravel-bed': 'm3',
  'work-lean-concrete': 'm3',
  'work-membrane': 'm2',
  'work-formwork': 'm2',
  'work-rebar': 'kg',
  'work-concreting': 'm3',
  'work-curing': 'm2',
  'work-waterproofing': 'm2',
  'work-insulation': 'm2',
  'work-backfill': 'm3',
  'work-masonry': 'm2',
  'work-lintel': 'm',
  'work-joints': 'm',
  'work-roof-screed': 'm2',
  'work-roof-membrane': 'm2',
  'work-roof-protection': 'm2',
  'work-window': 'm2',
  'work-door': 'pcs',
  'work-sealing': 'm',
  'work-sewer': 'm',
  'work-water-pipe': 'm',
  'work-cabling': 'm',
  'work-panel': 'pcs',
  'work-earthing': 'm',
  'work-low-current': 'm',
  'work-ventilation': 'm',
  'work-ac': 'set',
  'work-underfloor': 'm2',
  'work-plaster': 'm2',
  'work-screed': 'm2',
  'work-tiling': 'm2',
  'work-flooring': 'm2',
  'work-ceiling': 'm2',
  'work-painting': 'm2',
  'work-sanitary': 'pcs',
  'work-kitchen': 'm',
  'work-device': 'pcs',
  'work-facade': 'm2',
  'work-solar-thermal': 'set',
  'work-pv': 'pcs', // per module
  'work-paving': 'm2',
  'work-fence': 'm',
  'work-planting': 'pcs',
  'work-pool': 'set',
  'work-pile': 'm',
  'work-cleanup': 'm2',
  'work-testing': 'set',
}

export const EQUIPMENT_UNITS: Record<EquipmentId, Unit> = {
  'eq-excavator': 'h',
  'eq-truck': 'h',
  'eq-plate-compactor': 'day',
  'eq-concrete-pump': 'h',
  'eq-props': 'm2', // supported slab or beam area, one casting cycle
  'eq-scaffold': 'm2', // facade area, whole rental period
  'eq-crane': 'h',
  'eq-piling-rig': 'day',
}

/** Unit of any catalogue item, undefined for an unknown id. */
export function unitOf(itemId: string): Unit | undefined {
  const all: Record<string, Unit> = { ...MATERIAL_UNITS, ...WORK_UNITS, ...EQUIPMENT_UNITS }
  return Object.hasOwn(all, itemId) ? all[itemId] : undefined
}

/**
 * Teaching block formats, m. `perM2` = pieces per m2 of a wall one block thick, joints included.
 * A thinner partition block is counted as an equivalent piece: 0.10 m partition = perM2 * 0.10 / thickness.
 */
export const BLOCK_FORMATS = {
  'hollow-clay-block': { length: 0.3, height: 0.2, thickness: 0.25, joint: 0.01, perM2: 15.4 },
  'aac-block': { length: 0.6, height: 0.25, thickness: 0.25, joint: 0.002, perM2: 6.6 },
  'concrete-block': { length: 0.39, height: 0.19, thickness: 0.25, joint: 0.01, perM2: 12.5 },
} as const

/** Typical teaching consumption rates for items the geometry does not give directly. Net, without waste. */
export const CONSUMPTION = {
  /** kg of wire per kg of reinforcement */
  tieWirePerKgRebar: 0.01,
  /** pcs per m2 of a reinforced face */
  spacersPerM2: 4,
  /** m3 of boards and beams per m2 of formwork, one use */
  formworkTimberPerM2: 0.008,
  /** l per m2 */
  bitumenPrimerPerM2: 0.3,
  /** dry mortar, kg per m2 of a wall 0.25 m thick; scale with the thickness */
  masonryMortarPerM2: 45,
  /** thin-bed adhesive for AAC, kg per m2 of a wall 0.25 m thick; scale with the thickness */
  thinBedAdhesivePerM2: 6,
  /** pcs per m of the joint between masonry and a column (one tie every 0.5 m) */
  wallTiesPerMetre: 2,
  /** kg per m2 and per mm of thickness */
  cementPlasterPerM2Mm: 1.5,
  gypsumPlasterPerM2Mm: 1,
  facadeRenderPerM2Mm: 1.6,
  /** kg per m2, both coats */
  liquidWaterproofingPerM2: 3,
  tileAdhesivePerM2: 4.5,
  tileGroutPerM2: 0.4,
  wallPuttyPerM2: 1.5,
  /** l per m2, two coats */
  paintPerM2: 0.2,
  /** kg per m2: bonding about 4.5 + base coat about 4.5 */
  eticsAdhesivePerM2: 9,
  /** m2 of mesh per m2 of facade; overlaps are in the waste factor */
  meshPerM2: 1,
  /** m of pipe per m2 of heated floor at 0.15 m spacing */
  underfloorPipePerM2: 6.7,
} as const
