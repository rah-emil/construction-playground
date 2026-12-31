/** Money rules of the lesson, shared by the scenes, the tasks and the tests. Sources are in references.json. */

/** Permit fee table approved by the Council of Ministers on 27 October 2026. It still needs the House. EUR per m². */
export const FEE = { covered: 3, pool: 18 }
export const permitFee = ({ covered, pool = 0 }: { covered: number; pool?: number }) =>
  covered * FEE.covered + pool * FEE.pool

export const VAT = {
  reduced: 0.05,
  full: 0.19,
  reducedArea: 130,
  reducedValue: 350_000,
  maxArea: 190,
  maxValue: 475_000,
}

/**
 * VAT on a main home. The value, capped at 350 000 EUR, is taxed at 5 % in the proportion 130 m² / area (worked examples
 * of the Tax Department circular). The rest is taxed at 19 %; above a limit everything is.
 */
export function homeVat(area: number, perSquareMetre: number) {
  const price = area * perSquareMetre
  const lost = area > VAT.maxArea || price > VAT.maxValue
  const reducedPart = lost ? 0 : Math.min(price, VAT.reducedValue) * Math.min(1, VAT.reducedArea / area)
  return { price, lost, reducedPart, vat: reducedPart * VAT.reduced + (price - reducedPart) * VAT.full }
}

/** Published figures, EUR per m². `to` is missing where the source gives one number. */
export const PUBLISHED: { id: string; label: string; from: number; to?: number }[] = [
  { id: 'statistics', label: 'Статистика', from: 1214 },
  { id: 'developer', label: 'С двором', from: 1700, to: 2500 },
  { id: 'architect', label: 'Без двора', from: 1900, to: 3000 },
]

/** Two invented offers for the same 144 m² house. `null` = the line is not in the offer. */
export const OFFER_LINES = ['Коробка и отделка', 'Окна', 'Двор', 'Подключения'] as const
export const OFFERS = {
  a: { label: 'А', lines: [172_800, null, null, null] as (number | null)[] },
  b: { label: 'Б', lines: [161_000, 24_000, 23_000, 8_000] as (number | null)[] },
}
/** What the owner would pay other people for the lines missing in offer A. */
export const MISSING = [0, 22_000, 25_000, 8_000]
export const offerTotal = (lines: (number | null)[]) => lines.reduce<number>((sum, x) => sum + (x ?? 0), 0)
export const fullOffer = (lines: (number | null)[]) =>
  lines.reduce<number>((sum, x, i) => sum + (x ?? MISSING[i]!), 0)

/** Invented contract: 144 m² at 2000 EUR. The bank pays its share of every finished part a week later. */
export const CONTRACT = 288_000
/** Own money of the family in the lesson, EUR. */
export const OWN_MONEY = 140_000
export const BANK_SHARE = 0.6
export const BANK_DELAY = 1
const FINISH = { from: 15, to: 21, share: 0.35 }
const STAGES = [
  { label: 'Фундамент', week: 4, share: 0.15 },
  { label: 'Каркас', week: 10, share: 0.25 },
  { label: 'Стены', week: 14, share: 0.15 },
  { label: 'Окна', week: 15, share: 0.1 },
]

/** Own money already spent after every payment. In one week the contractor is paid before the bank money comes. The advance is taken off each later bill in equal proportion. */
export function cashFlow({
  advance,
  finishParts,
  bankDelay = BANK_DELAY,
}: {
  advance: number
  finishParts: number
  bankDelay?: number
}) {
  const bills = [
    ...STAGES,
    ...Array.from({ length: finishParts }, (_, i) => ({
      label: finishParts === 1 ? 'Отделка' : `Отделка ${i + 1}`,
      week: FINISH.from + ((FINISH.to - FINISH.from) * (i + 1)) / finishParts,
      share: FINISH.share / finishParts,
    })),
  ]
  const paid = (week: number) =>
    CONTRACT * (advance + (1 - advance) * bills.reduce((sum, b) => sum + (b.week <= week ? b.share : 0), 0))
  const received = (week: number) =>
    CONTRACT * BANK_SHARE * bills.reduce((sum, b) => sum + (b.week + bankDelay < week ? b.share : 0), 0)
  const points = bills.map((b) => ({ label: b.label, week: b.week, own: paid(b.week) - received(b.week) }))
  return {
    points,
    peak: Math.max(CONTRACT * advance, ...points.map((x) => x.own)),
    final: CONTRACT * (1 - BANK_SHARE),
  }
}
