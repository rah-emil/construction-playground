/** Bilingual label. Russian is the UI language, English helps to read international documents. */
export interface LocalizedName {
  ru: string
  en: string
}

/** What kind of statement a text makes. Shown to the user as a small badge. */
export type ClaimKind =
  | 'physics' // universal physical principle
  | 'common-practice' // widespread building practice
  | 'regional-practice' // practice of a region (Cyprus, ...)
  | 'regulation' // mandatory legal or normative requirement
  | 'manufacturer' // manufacturer recommendation
  | 'demo-assumption' // simplification or invented teaching value

/** A real, checked source. Never invent one: see docs/research-guidelines.md. */
export interface Reference {
  id: string
  title: string
  url: string
  publisher: string
  /** Region where the source applies, e.g. "Кипр", "ЕС", "Универсально". */
  region: string
  /** ISO date when somebody really opened the source. */
  checkedAt: string
  /** What exactly this source supports (Russian). */
  supports: string[]
  /** 'full' = the page was read; 'abstract' = only a summary was available (paid standards etc). */
  access: 'full' | 'abstract'
}
