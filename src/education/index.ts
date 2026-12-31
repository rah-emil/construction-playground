/** Public entry of the educational content. Stages are discovered by directory: no registry to edit. */
import type { Reference } from '@/domain/common'
import type {
  BlockId,
  Experiment,
  GlossaryTerm,
  LoadedStage,
  QuizQuestion,
  StageId,
  StageManifest,
  StageModule,
} from '@/domain/education'

export const BLOCKS: { id: BlockId; title: string }[] = [
  { id: 'A', title: 'Основы строительства' },
  { id: 'B', title: 'Участок' },
  { id: 'C', title: 'Проектирование' },
  { id: 'D', title: 'Подготовка и земляные работы' },
  { id: 'E', title: 'Фундамент и подземная часть' },
  { id: 'F', title: 'Несущие конструкции' },
  { id: 'G', title: 'Стены' },
  { id: 'H', title: 'Кровля и защита здания' },
  { id: 'I', title: 'Инженерные системы' },
  { id: 'J', title: 'Внутренняя отделка' },
  { id: 'K', title: 'Фасад и участок' },
  { id: 'L', title: 'Завершение и эксплуатация' },
]

const manifests = import.meta.glob<StageManifest>('./stages/*/manifest.json', {
  eager: true,
  import: 'default',
})

export const STAGES: StageManifest[] = Object.values(manifests).sort((a, b) => a.order - b.order)

const referenceFiles = import.meta.glob<Reference[]>('./references/*.json', {
  eager: true,
  import: 'default',
})

/** Sources shared by several stages, the catalogue and the environment profiles. */
export const REFERENCES: Map<string, Reference> = new Map(
  Object.values(referenceFiles)
    .flat()
    .map((reference) => [reference.id, reference]),
)

const modules = import.meta.glob<StageModule>('./stages/*/index.ts', { import: 'default' })
const theories = import.meta.glob<string>('./stages/*/theory.md', { query: '?raw', import: 'default' })
const quizzes = import.meta.glob<QuizQuestion[]>('./stages/*/quiz.json', { import: 'default' })
/** An entry is the id of a shared reference or a full reference used only by this stage. */
const stageReferences = import.meta.glob<(string | Reference)[]>('./stages/*/references.json', {
  import: 'default',
})

const cache = new Map<StageId, Promise<LoadedStage>>()

async function load(id: StageId): Promise<LoadedStage> {
  const manifest = STAGES.find((stage) => stage.id === id)
  const path = `./stages/${id}`
  const module = modules[`${path}/index.ts`]
  const theory = theories[`${path}/theory.md`]
  const quiz = quizzes[`${path}/quiz.json`]
  const references = stageReferences[`${path}/references.json`]
  if (!manifest || !module || !theory || !quiz || !references) throw new Error(`Этап «${id}» не найден`)

  const [loadedModule, theoryText, questions, entries] = await Promise.all([
    module(),
    theory(),
    quiz(),
    references(),
  ])
  return {
    manifest,
    module: loadedModule,
    theory: theoryText,
    quiz: questions,
    references: entries.map((entry) => {
      if (typeof entry !== 'string') return entry
      const reference = REFERENCES.get(entry)
      if (!reference) throw new Error(`Источник «${entry}» этапа «${id}» не найден`)
      return reference
    }),
  }
}

/** Loads the heavy part of a stage once. A failed load (offline chunk) is not cached, so it can be retried. */
export function loadStage(id: StageId): Promise<LoadedStage> {
  let promise = cache.get(id)
  if (!promise) {
    promise = load(id)
    promise.catch(() => cache.delete(id))
    cache.set(id, promise)
  }
  return promise
}

export function getStage(id: string): StageManifest | undefined {
  return STAGES.find((stage) => stage.id === id)
}

const experimentFiles = import.meta.glob<Experiment>('./experiments/*.ts', { eager: true, import: 'default' })
export const EXPERIMENTS: Experiment[] = Object.values(experimentFiles)

const glossaryFiles = import.meta.glob<GlossaryTerm[]>('./glossary/*.json', {
  eager: true,
  import: 'default',
})
export const GLOSSARY: GlossaryTerm[] = Object.values(glossaryFiles)
  .flat()
  .sort((a, b) => a.ru.localeCompare(b.ru, 'ru'))
