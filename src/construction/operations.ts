/**
 * The construction timeline: one global, ordered list. The order of this array IS the building order.
 * The educational order lives in the stage manifests and may differ (see docs/construction-dependencies.md).
 */
import type { StageId } from '@/domain/education'

interface OperationDefinition {
  id: string
  /** Stage that teaches the operation and owns its cost. */
  stageId: StageId
  title: string
}

export const OPERATIONS = [
  { id: 'site.fence', stageId: '14-site-setup', title: 'Временное ограждение и ворота' },
  { id: 'site.clear', stageId: '14-site-setup', title: 'Расчистка участка' },
  { id: 'site.facilities', stageId: '14-site-setup', title: 'Бытовка, вода, электричество, склад' },
  { id: 'earth.topsoil', stageId: '15-setting-out-earthworks', title: 'Снятие растительного слоя' },
  { id: 'earth.setout', stageId: '15-setting-out-earthworks', title: 'Вынос осей и обноска' },
  { id: 'earth.excavate', stageId: '15-setting-out-earthworks', title: 'Выемка грунта' },
  { id: 'earth.drainage', stageId: '15-setting-out-earthworks', title: 'Водоотведение от котлована' },
  { id: 'fnd.gravel', stageId: '17-foundation', title: 'Щебёночная подготовка с уплотнением' },
  { id: 'earth.ring-electrode', stageId: '26-electrical', title: 'Кольцевой заземлитель в грунте' },
  { id: 'ug.sleeves', stageId: '18-underground-services', title: 'Подземные трубы и гильзы под плитой' },
  { id: 'fnd.blinding', stageId: '17-foundation', title: 'Бетонная подготовка' },
  { id: 'fnd.membrane', stageId: '17-foundation', title: 'Гидроизоляционная мембрана' },
  { id: 'fnd.formwork', stageId: '17-foundation', title: 'Опалубка фундамента' },
  { id: 'fnd.rebar', stageId: '17-foundation', title: 'Арматурный каркас и выпуски' },
  { id: 'fnd.earthing', stageId: '26-electrical', title: 'Уравнивание потенциалов в фундаменте' },
  { id: 'fnd.pour', stageId: '17-foundation', title: 'Бетонирование и уплотнение' },
  { id: 'fnd.cure', stageId: '17-foundation', title: 'Уход за бетоном' },
  { id: 'fnd.strip', stageId: '17-foundation', title: 'Распалубка' },
  { id: 'ug.waterproof', stageId: '18-underground-services', title: 'Гидроизоляция боковых граней' },
  { id: 'ug.insulate', stageId: '18-underground-services', title: 'Утепление цоколя' },
  { id: 'ug.backfill', stageId: '18-underground-services', title: 'Обратная засыпка' },
  { id: 'frame.column-rebar', stageId: '19-concrete-frame', title: 'Арматура колонн' },
  { id: 'frame.column-formwork', stageId: '19-concrete-frame', title: 'Опалубка колонн' },
  { id: 'frame.column-pour', stageId: '19-concrete-frame', title: 'Бетонирование колонн' },
  { id: 'frame.column-strip', stageId: '19-concrete-frame', title: 'Распалубка колонн' },
  { id: 'frame.beam-formwork', stageId: '19-concrete-frame', title: 'Опалубка балок и стойки' },
  { id: 'frame.beam-rebar', stageId: '19-concrete-frame', title: 'Арматура балок' },
  { id: 'slab.formwork', stageId: '20-slabs-stairs-quality', title: 'Опалубка перекрытия' },
  { id: 'slab.rebar', stageId: '20-slabs-stairs-quality', title: 'Арматура перекрытия' },
  { id: 'slab.pour', stageId: '20-slabs-stairs-quality', title: 'Бетонирование балок и перекрытия' },
  { id: 'slab.cure', stageId: '20-slabs-stairs-quality', title: 'Уход за бетоном перекрытия' },
  { id: 'slab.strip', stageId: '20-slabs-stairs-quality', title: 'Снятие опалубки и стоек' },
  { id: 'walls.dpc', stageId: '21-masonry-walls', title: 'Отсечная гидроизоляция под стенами' },
  { id: 'walls.first-course', stageId: '21-masonry-walls', title: 'Первый ряд наружных стен' },
  { id: 'walls.to-sill', stageId: '21-masonry-walls', title: 'Кладка до подоконников' },
  { id: 'walls.scaffold', stageId: '21-masonry-walls', title: 'Леса и ограждение края кровли' },
  { id: 'walls.to-lintel', stageId: '21-masonry-walls', title: 'Кладка до верха проёмов' },
  { id: 'walls.lintels', stageId: '22-openings-junctions', title: 'Перемычки' },
  { id: 'walls.to-beam', stageId: '21-masonry-walls', title: 'Кладка до балок' },
  { id: 'walls.partitions', stageId: '21-masonry-walls', title: 'Внутренние перегородки' },
  { id: 'walls.junctions', stageId: '22-openings-junctions', title: 'Швы и примыкания к каркасу' },
  { id: 'roof.parapet', stageId: '23-flat-roof', title: 'Парапет' },
  { id: 'roof.falls', stageId: '23-flat-roof', title: 'Стяжка с уклоном и воронки' },
  { id: 'roof.vapour', stageId: '23-flat-roof', title: 'Пароизоляция' },
  { id: 'roof.insulation', stageId: '23-flat-roof', title: 'Утеплитель кровли' },
  { id: 'solar.supports', stageId: '28-hot-water-solar', title: 'Опоры под солнечное оборудование' },
  { id: 'roof.membrane', stageId: '23-flat-roof', title: 'Гидроизоляционный ковёр' },
  { id: 'roof.protection', stageId: '23-flat-roof', title: 'Защитный слой и крышка парапета' },
  { id: 'windows.frames', stageId: '24-windows-airtightness', title: 'Окна' },
  { id: 'windows.doors', stageId: '24-windows-airtightness', title: 'Наружные двери' },
  { id: 'windows.sealing', stageId: '24-windows-airtightness', title: 'Герметизация примыканий' },
  { id: 'mep.ventilation', stageId: '27-hvac-fire', title: 'Вентиляция' },
  { id: 'mep.sewer', stageId: '25-water-drainage', title: 'Внутренняя канализация' },
  { id: 'mep.water', stageId: '25-water-drainage', title: 'Холодная и горячая вода' },
  { id: 'mep.rain', stageId: '25-water-drainage', title: 'Ливневая канализация' },
  { id: 'mep.pressure-test', stageId: '25-water-drainage', title: 'Испытание труб до закрытия' },
  { id: 'mep.cooling', stageId: '27-hvac-fire', title: 'Трассы и блоки кондиционеров' },
  { id: 'mep.cables', stageId: '26-electrical', title: 'Кабельные трассы и щит' },
  { id: 'mep.low-current', stageId: '26-electrical', title: 'Слаботочные сети' },
  { id: 'fin.plaster', stageId: '29-wet-finishes', title: 'Штукатурка' },
  { id: 'fin.heating', stageId: '27-hvac-fire', title: 'Контуры тёплого пола' },
  { id: 'fin.screed', stageId: '29-wet-finishes', title: 'Стяжка пола' },
  { id: 'fin.wet-waterproof', stageId: '29-wet-finishes', title: 'Гидроизоляция санузлов' },
  { id: 'fac.insulation', stageId: '32-facade', title: 'Утеплитель фасада' },
  { id: 'fac.basecoat', stageId: '32-facade', title: 'Армирующий слой с сеткой' },
  { id: 'fac.finish', stageId: '32-facade', title: 'Декоративная штукатурка' },
  { id: 'solar.thermal', stageId: '28-hot-water-solar', title: 'Солнечный водонагреватель' },
  { id: 'solar.pv', stageId: '28-hot-water-solar', title: 'Фотоэлектрические панели и инвертор' },
  // The scaffold carries the only guard of the roof edge, so it stays until the last work on the roof.
  { id: 'fac.scaffold-down', stageId: '32-facade', title: 'Демонтаж лесов' },
  { id: 'fin.wall-tiles', stageId: '30-tiles-floors-paint', title: 'Плитка на стенах санузлов' },
  { id: 'fin.ceilings', stageId: '30-tiles-floors-paint', title: 'Потолки' },
  { id: 'fin.paint', stageId: '30-tiles-floors-paint', title: 'Шпаклёвка и покраска' },
  { id: 'fin.floors', stageId: '30-tiles-floors-paint', title: 'Чистовые полы' },
  { id: 'fit.doors', stageId: '31-doors-sanitary-kitchen', title: 'Межкомнатные двери' },
  { id: 'fit.sanitary', stageId: '31-doors-sanitary-kitchen', title: 'Сантехника' },
  { id: 'fit.kitchen', stageId: '31-doors-sanitary-kitchen', title: 'Кухня' },
  { id: 'fit.electrical', stageId: '26-electrical', title: 'Розетки, выключатели, светильники' },
  { id: 'fit.detectors', stageId: '27-hvac-fire', title: 'Датчики дыма' },
  { id: 'land.pool', stageId: '33-landscape', title: 'Бассейн (дополнительно)' },
  {
    id: 'ug.connections',
    stageId: '18-underground-services',
    title: 'Наружные вводы: канализация, вода, электричество',
  },
  { id: 'land.terrace', stageId: '33-landscape', title: 'Терраса и отмостка' },
  { id: 'land.paths', stageId: '33-landscape', title: 'Дорожки и парковка' },
  { id: 'land.fence', stageId: '33-landscape', title: 'Постоянная ограда' },
  { id: 'land.lighting', stageId: '33-landscape', title: 'Наружное освещение' },
  { id: 'land.planting', stageId: '33-landscape', title: 'Озеленение и полив' },
  { id: 'handover.cleanup', stageId: '34-handover', title: 'Демонтаж временных сооружений и уборка' },
  { id: 'handover.tests', stageId: '34-handover', title: 'Испытания и исполнительная документация' },
] as const satisfies readonly OperationDefinition[]

export type OperationId = (typeof OPERATIONS)[number]['id']
export interface Operation {
  id: OperationId
  stageId: StageId
  title: string
}

const indexById = new Map<string, number>(OPERATIONS.map((operation, index) => [operation.id, index]))

export function operationIndex(id: OperationId): number {
  return indexById.get(id)!
}

export function getOperation(id: OperationId): Operation {
  return OPERATIONS[operationIndex(id)]!
}

export function operationsOfStage(stageId: StageId): Operation[] {
  return OPERATIONS.filter((operation) => operation.stageId === stageId)
}
