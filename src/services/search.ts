/** Case-insensitive search by all words, "ё" equals "е". */
const normalize = (text: string) => text.toLowerCase().replaceAll('ё', 'е')

export function matchesSearch(query: string, ...fields: (string | undefined)[]): boolean {
  const text = normalize(fields.filter(Boolean).join(' '))
  return normalize(query)
    .split(/\s+/)
    .every((word) => text.includes(word))
}
