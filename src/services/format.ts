import type { ClaimKind } from '@/domain/common'
import type { StageStatus } from '@/domain/education'
import type { Unit } from '@/domain/estimate'

const UNIT_LABELS: Record<Unit, string> = {
  m: 'м',
  m2: 'м²',
  m3: 'м³',
  kg: 'кг',
  t: 'т',
  pcs: 'шт.',
  l: 'л',
  h: 'ч',
  day: 'дн.',
  set: 'компл.',
}

/** Units arrive both as `Unit` codes and as ready labels ("м²", "Вт/(м·К)"). */
export function unitLabel(unit: string): string {
  return UNIT_LABELS[unit as Unit] ?? unit
}

export function formatNumber(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '—'
  // -0.001 rounded to "-0" reads as a mistake.
  const rounded = Number(value.toFixed(digits))
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: digits }).format(rounded === 0 ? 0 : rounded)
}

export function formatQuantity(value: number, unit: string, digits?: number): string {
  const precision = digits ?? (Math.abs(value) >= 100 ? 0 : Math.abs(value) >= 10 ? 1 : 2)
  return `${formatNumber(value, precision)} ${unitLabel(unit)}`.trim()
}

export function formatMoney(value: number, digits = 0): string {
  return `${formatNumber(value, digits)} €`
}

export function formatDelta(value: number, digits = 1, suffix = ''): string {
  const text = formatNumber(Math.abs(value), digits)
  if (text === '0') return '±0'
  return `${value > 0 ? '+' : '−'}${text}${suffix}`
}

/** "5 января, 14:30"; the year only when it is not the current one. */
export function formatMoment(time: number, now = Date.now()): string {
  const date = new Date(time)
  const year = date.getFullYear() === new Date(now).getFullYear() ? undefined : 'numeric'
  const day = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year }).format(date)
  const clock = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(date)
  return `${day}, ${clock}`
}

/** Accepts "12,5", "12.5" and "1 250"; null when it is not a number. */
export function parseNumber(text: string): number | null {
  const normal = text.replace(/\s/g, '').replace(',', '.').replace('−', '-')
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(normal)) return null
  return Number(normal)
}

export function plural(count: number, one: string, few: string, many: string): string {
  const mod10 = Math.abs(count) % 10
  const mod100 = Math.abs(count) % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}

export function stageNumber(stageId: string): string {
  return stageId.slice(0, 2)
}

export const STAGE_STATUS_LABELS: Record<StageStatus, string> = {
  draft: 'Черновик',
  basic: 'Базовый',
  detailed: 'Подробный',
  reviewed: 'Проверен',
}

export const CLAIMS: Record<ClaimKind, { label: string; hint: string }> = {
  physics: { label: 'Физика', hint: 'Универсальный физический принцип' },
  'common-practice': { label: 'Практика', hint: 'Распространённая строительная практика' },
  'regional-practice': { label: 'Регион', hint: 'Практика конкретного региона' },
  regulation: { label: 'Норма', hint: 'Обязательное нормативное требование' },
  manufacturer: { label: 'Производитель', hint: 'Рекомендация производителя' },
  'demo-assumption': { label: 'Допущение', hint: 'Учебное упрощение или условное значение' },
}
