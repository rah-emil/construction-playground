import type { Tool } from '@/domain/catalog'
import { FINISHING_TOOLS } from './finishing'
import { MEASURING_TOOLS } from './measuring'
import { SITE_TOOLS } from './site'

export const TOOLS: Tool[] = [...MEASURING_TOOLS, ...SITE_TOOLS, ...FINISHING_TOOLS]

const byId = new Map(TOOLS.map((tool) => [tool.id, tool]))

export function getTool(id: string): Tool | undefined {
  return byId.get(id)
}

export const TOOL_TYPES: Record<Tool['type'], string> = {
  measuring: 'Измерение и контроль',
  hand: 'Ручной инструмент',
  power: 'Электро- и газовый инструмент',
  machine: 'Строительная техника',
  safety: 'Безопасность',
}
