/**
 * Public entry of the educational content. Stages are discovered by directory: no registry to edit.
 * Sources, experiments and the glossary are separate modules, so that only the screens that use them load them.
 */
import type { Reference } from '@/domain/common'
import type {
  BankQuestion,
  BlockId,
  LoadedCase,
  LoadedStage,
  MistakeNote,
  PartQuestion,
  QuizQuestion,
  StageId,
  StageManifest,
  StageModule,
} from '@/domain/education'

export { EXPERIMENTS } from './experiments'
export { GLOSSARY } from './glossary'
export { REFERENCES } from './references'
export { ROLES } from './roles'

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

const modules = import.meta.glob<StageModule>('./stages/*/index.ts', { import: 'default' })
const theories = import.meta.glob<string>('./stages/*/theory.md', { query: '?raw', import: 'default' })
const quizzes = import.meta.glob<QuizQuestion[]>('./stages/*/quiz.json', { import: 'default' })
/** An entry is the id of a shared reference or a full reference used only by this stage. */
const stageReferences = import.meta.glob<(string | Reference)[]>('./stages/*/references.json', {
  import: 'default',
})

const stageMistakes = import.meta.glob<Record<string, MistakeNote[]>>('./stages/*/mistakes.json', {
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
  const mistakes = stageMistakes[`${path}/mistakes.json`]
  if (!manifest || !module || !theory || !quiz || !references || !mistakes)
    throw new Error(`Этап «${id}» не найден`)

  const [loadedModule, theoryText, questions, entries, notes, { REFERENCES }, { CASES }] = await Promise.all([
    module(),
    theory(),
    quiz(),
    references(),
    mistakes(),
    import('./references'),
    import('./cases'),
  ])
  const shared = (reference: string) => {
    const found = REFERENCES.get(reference)
    if (!found) throw new Error(`Источник «${reference}» этапа «${id}» не найден`)
    return found
  }
  return {
    manifest,
    module: loadedModule,
    theory: theoryText,
    quiz: questions,
    references: entries.map((entry) => (typeof entry === 'string' ? shared(entry) : entry)),
    mistakes: notes,
    cases: CASES.filter((item) => item.steps.some((step) => step.startsWith(`${id}/`))).map(
      (item): LoadedCase => ({ ...item, references: item.referenceIds.map(shared) }),
    ),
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

const banks = import.meta.glob<BankQuestion[]>('./stages/*/bank.json', { import: 'default' })

/** All questions a test of this part can choose from, in the order of the stages. */
export async function loadPartQuestions(block: BlockId): Promise<PartQuestion[]> {
  const stages = STAGES.filter((stage) => stage.block === block)
  const loaded = await Promise.all(
    stages.map(async ({ id }) => {
      const questions = (await banks[`./stages/${id}/bank.json`]?.()) ?? []
      return questions.map((question) => ({ ...question, key: `${id}/${question.id}`, stageId: id }))
    }),
  )
  return loaded.flat()
}
