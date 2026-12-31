import { getEquipment, getMaterial, getPrice, getWork } from '@/catalog'
import type { BuildingElement, BuildingModel } from '@/domain/building'
import type { StageId } from '@/domain/education'
import type { Estimate, EstimateLine, TakeoffLine } from '@/domain/estimate'
import { packsFor } from './calculators'
import { getOperation, type OperationId } from './operations'
import { elementsOfStage } from './timeline'

export type EstimateScope =
  | { type: 'house' }
  | { type: 'stage'; stageId: StageId }
  | { type: 'operation'; operationId: OperationId }
  | { type: 'element'; elementId: string }

/** Teaching rule: delivery is a share of the purchased materials. */
export const DELIVERY_RATE = 0.04
/** The pack of ready-mixed concrete already includes the mixer truck. */
export const DELIVERED_MATERIALS: readonly string[] = ['ready-mix-concrete', 'lean-concrete']
export const DELIVERY_RULE =
  'Доставка — 4 % стоимости купленных материалов, кроме готового бетона: его цена уже с доставкой. Это учебное правило.'

const ORDER = { material: 0, work: 1, equipment: 2 } as const
const cents = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100

function elementsInScope(model: BuildingModel, scope: EstimateScope): BuildingElement[] {
  switch (scope.type) {
    case 'house':
      return model.elements
    case 'stage':
      return elementsOfStage(model, scope.stageId)
    case 'operation':
      return model.elements.filter((e) => e.addedBy === scope.operationId)
    case 'element':
      return model.elements.filter((e) => e.id === scope.elementId)
  }
}

function describe(line: TakeoffLine): { name: string; waste: number; packSize: number } {
  if (line.itemType === 'material') {
    const m = getMaterial(line.itemId)
    return { name: m?.name.ru ?? line.itemId, waste: m?.wasteFactor ?? 0, packSize: m?.packSize || 1 }
  }
  const item = line.itemType === 'work' ? getWork(line.itemId) : getEquipment(line.itemId)
  return { name: item?.name.ru ?? line.itemId, waste: 0, packSize: 1 }
}

/**
 * Net quantity -> with waste -> whole packs -> cost. Packs are rounded once for the whole scope, so stages priced
 * separately may cost slightly more than the house.
 */
export function buildEstimate(model: BuildingModel, scope: EstimateScope): Estimate {
  const groups = new Map<string, EstimateLine['sources']>()
  for (const element of elementsInScope(model, scope)) {
    const stageId = getOperation(element.addedBy).stageId
    for (const line of element.takeoff) {
      if (!(line.quantity > 0)) continue
      const key = `${line.itemType}:${line.itemId}:${line.unit}`
      const sources = groups.get(key) ?? []
      sources.push({ elementId: element.id, operationId: element.addedBy, stageId, line })
      groups.set(key, sources)
    }
  }
  const lines = [...groups].map(([key, sources]): EstimateLine => {
    const first = sources[0]!.line
    const { name, waste, packSize } = describe(first)
    const price = getPrice(first.itemId)
    const netQuantity = sources.reduce((sum, s) => sum + s.line.quantity, 0)
    const requiredQuantity = netQuantity * (1 + waste)
    const isMaterial = first.itemType === 'material'
    const packs = isMaterial ? packsFor(requiredQuantity, packSize) : requiredQuantity
    const purchasedQuantity = isMaterial ? packs * packSize : requiredQuantity
    const unitPrice = price?.amount ?? 0
    return {
      key,
      itemType: first.itemType,
      itemId: first.itemId,
      name,
      unit: first.unit,
      netQuantity,
      wasteFactor: waste,
      requiredQuantity,
      packSize,
      packs,
      purchasedQuantity,
      leftover: Math.max(0, purchasedQuantity - requiredQuantity),
      unitPrice,
      cost: cents(packs * unitPrice),
      demoPrice: price?.demo ?? true,
      sources,
    }
  })
  lines.sort((a, b) => ORDER[a.itemType] - ORDER[b.itemType] || a.name.localeCompare(b.name, 'ru'))

  const total = (type: TakeoffLine['itemType']) =>
    cents(lines.reduce((s, l) => s + (l.itemType === type ? l.cost : 0), 0))
  const materials = total('material')
  const works = total('work')
  const equipment = total('equipment')
  const deliverable = lines.reduce(
    (s, l) => s + (l.itemType === 'material' && !DELIVERED_MATERIALS.includes(l.itemId) ? l.cost : 0),
    0,
  )
  const delivery = cents(deliverable * DELIVERY_RATE)
  return {
    lines,
    materials,
    works,
    equipment,
    delivery,
    tax: null,
    total: cents(materials + works + equipment + delivery),
  }
}

const TYPE_LABEL = { material: 'Материал', work: 'Работа', equipment: 'Техника' } as const
const UNIT_LABEL: Record<TakeoffLine['unit'], string> = {
  m: 'м',
  m2: 'м²',
  m3: 'м³',
  kg: 'кг',
  t: 'т',
  pcs: 'шт',
  l: 'л',
  h: 'ч',
  day: 'день',
  set: 'компл.',
}

function csvCell(value: string | number): string {
  if (typeof value === 'number') return String(Math.round(value * 1000) / 1000).replace('.', ',')
  // A leading = + - @ would be run as a formula by a spreadsheet.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[";\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

/** Semicolon-separated, with BOM: opens correctly in a Russian or European spreadsheet. */
export function estimateToCsv(e: Estimate): string {
  const rows: (string | number)[][] = [
    [
      'Тип',
      'Код',
      'Наименование',
      'Ед. изм.',
      'Количество без запаса',
      'Запас, %',
      'Количество с запасом',
      'Размер упаковки',
      'Упаковок',
      'Куплено',
      'Остаток',
      'Цена, EUR',
      'Стоимость, EUR',
      'Демо-цена',
    ],
    ...e.lines.map((l) => [
      TYPE_LABEL[l.itemType],
      l.itemId,
      l.name,
      UNIT_LABEL[l.unit],
      l.netQuantity,
      l.wasteFactor * 100,
      l.requiredQuantity,
      l.packSize,
      l.packs,
      l.purchasedQuantity,
      l.leftover,
      l.unitPrice,
      l.cost,
      l.demoPrice ? 'да' : 'нет',
    ]),
    [],
    ...(
      [
        ['Материалы', e.materials],
        ['Работы', e.works],
        ['Техника', e.equipment],
        ['Доставка', e.delivery],
        ...(e.tax ? [['Налог', e.tax.amount] as const] : []),
        ['Итого', e.total],
      ] as const
    ).map(([label, value]) => [label, '', '', '', '', '', '', '', '', '', '', '', value, '']),
    [e.tax ? e.tax.note : 'Налог не посчитан: нет проверенных данных.'],
    [DELIVERY_RULE],
  ]
  return '\uFEFF' + rows.map((row) => row.map(csvCell).join(';')).join('\r\n') + '\r\n'
}

export function estimateToJson(e: Estimate, meta: object): string {
  return JSON.stringify(
    { version: 1, currency: 'EUR', meta, deliveryRule: DELIVERY_RULE, estimate: e },
    null,
    2,
  )
}
