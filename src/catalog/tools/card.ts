import type { Tool } from '@/domain/catalog'
import type { ToolId } from '../ids'

export type ToolCard = Tool & { id: ToolId }
