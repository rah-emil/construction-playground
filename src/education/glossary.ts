import type { GlossaryTerm } from '@/domain/education'

const files = import.meta.glob<GlossaryTerm[]>('./glossary/*.json', { eager: true, import: 'default' })

export const GLOSSARY: GlossaryTerm[] = Object.values(files)
  .flat()
  .sort((a, b) => a.ru.localeCompare(b.ru, 'ru'))
