import type { EquipmentItem } from '@/domain/catalog'
import type { EquipmentId } from '../ids'
import { EQUIPMENT_UNITS } from '../units'

const texts: Record<EquipmentId, [ru: string, en: string, description: string]> = {
  'eq-excavator': [
    'Экскаватор с машинистом',
    'Excavator with operator',
    'Час работы вместе с топливом и машинистом.',
  ],
  'eq-truck': [
    'Самосвал с водителем',
    'Dump truck with driver',
    'Час работы, включая дорогу до места выгрузки.',
  ],
  'eq-plate-compactor': [
    'Виброплита, аренда',
    'Plate compactor hire',
    'День аренды. Работа людей считается отдельно.',
  ],
  'eq-concrete-pump': [
    'Бетононасос с оператором',
    'Concrete pump with operator',
    'Час на площадке с установкой и промывкой.',
  ],
  'eq-props': [
    'Стойки и балки опалубки, аренда',
    'Props and beams hire',
    'Цена за м² поддерживаемой площади на один цикл бетонирования.',
  ],
  'eq-scaffold': [
    'Фасадные леса, аренда',
    'Facade scaffold hire',
    'Цена за м² фасада за весь срок, с монтажом и разборкой.',
  ],
  'eq-crane': [
    'Автокран с машинистом',
    'Mobile crane with operator',
    'Час работы на подъёме поддонов, окон и баков.',
  ],
  'eq-piling-rig': [
    'Буровая установка для свай',
    'Piling rig',
    'День работы установки; доставка в учебной цене.',
  ],
}

export const EQUIPMENT: EquipmentItem[] = (
  Object.entries(texts) as [EquipmentId, [string, string, string]][]
).map(([id, [ru, en, description]]) => ({ id, name: { ru, en }, unit: EQUIPMENT_UNITS[id], description }))

const byId = new Map(EQUIPMENT.map((item) => [item.id, item]))

export function getEquipment(id: string): EquipmentItem | undefined {
  return byId.get(id)
}
