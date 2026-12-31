import type { Experiment } from '@/domain/education'

const files = import.meta.glob<Experiment>('./experiments/*.ts', { eager: true, import: 'default' })

export const EXPERIMENTS: Experiment[] = Object.values(files)
