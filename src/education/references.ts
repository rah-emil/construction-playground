import type { Reference } from '@/domain/common'

const files = import.meta.glob<Reference[]>('./references/*.json', { eager: true, import: 'default' })

/** Sources shared by several stages, the catalogue and the environment profiles. */
export const REFERENCES: Map<string, Reference> = new Map(
  Object.values(files)
    .flat()
    .map((reference) => [reference.id, reference]),
)
