import type { Level } from '@/domain/environment'

export const LEVELS_ORDER: readonly Level[] = ['none', 'low', 'medium', 'high']

export const LEVEL_LABELS: Record<Level, string> = {
  none: 'нет',
  low: 'низкий',
  medium: 'средний',
  high: 'высокий',
}

export function levelIndex(level: Level): number {
  return LEVELS_ORDER.indexOf(level)
}

export function atLeast(level: Level, threshold: Level): boolean {
  return levelIndex(level) >= levelIndex(threshold)
}

export function atMost(level: Level, threshold: Level): boolean {
  return levelIndex(level) <= levelIndex(threshold)
}

export function isLevel(value: unknown): value is Level {
  return LEVELS_ORDER.includes(value as Level)
}
