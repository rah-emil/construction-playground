/**
 * Connects the stores with StateStorage: load once, then save after every change with a short delay.
 * Nothing is written before a load has succeeded, otherwise the defaults would replace the real data.
 */
import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { cloneJson, isRecord, sameJson } from '@/services/json'
import { mergeFields } from '@/services/merge'
import {
  StateStorage,
  UnsavedChangesStorage,
  type KnownRevision,
  type LoadResult,
  type Sections,
  type UnsavedChanges,
  type UnsavedCopy,
} from '@/services/persistence'
import { useDraftsStore } from './drafts'
import { mergeLearning, resetStages, useLearningStore } from './learning'
import { mergeProject, useProjectStore } from './project'
import { useUiStore } from './ui'

const SAVE_DELAY = 400
const IN_MEMORY =
  'Сохранение в браузере пока недоступно: прошлый прогресс не загружен, новые изменения хранятся только в этой вкладке.'

export type SaveState = 'loading' | 'saved' | 'saving' | 'unavailable'

export const usePersistenceStore = defineStore('persistence', () => {
  const state = ref<SaveState>('loading')
  const savedAt = ref<string | null>(null)
  const storage = new StateStorage()
  const project = useProjectStore()
  const learning = useLearningStore()
  const ui = useUiStore()
  const drafts = useDraftsStore()

  // Serialised state may hold undefined values, stored state cannot: compare plain JSON only.
  const collect = (): Sections =>
    cloneJson({ project: project.serialize(), learning: learning.serialize(), ui: ui.serialize() })

  /** The state this tab and the database had in common last time: the base of every merge. */
  const initial = collect()
  const unsaved = new UnsavedChangesStorage(Object.keys(initial))
  let synced = initial
  /** Copies left by closed tabs, already merged here: removed as soon as the result is saved. */
  let leftovers: UnsavedCopy[] = []
  let revision: KnownRevision = 'empty'
  let loaded = false
  /** "Reset everything" was pressed before the saved data arrived: it must not come back. */
  let discardSaved = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let queue: Promise<unknown> = Promise.resolve()
  const listeners = new AbortController()

  /** One storage operation after another: an older state can never land on top of a newer one. */
  function enqueue(job: () => Promise<void> | void): Promise<void> {
    const next = queue.then(job)
    queue = next.catch(() => undefined)
    return next
  }

  /** Open panels belong to a tab, so they are never taken from another one. */
  const merge = (base: Sections, mine: Sections, theirs: Sections): Sections => ({
    project: mergeProject(base.project, mine.project, theirs.project),
    learning: mergeLearning(base.learning, mine.learning, theirs.learning),
    ui: mine.ui,
  })
  /** Puts the stored state into the stores and keeps what was changed here since `base`. */
  function take(base: Sections, theirs: Sections) {
    const mine = collect()
    const next = merge(base, mine, theirs)
    if (!sameJson(next.project, mine.project)) project.restore(next.project)
    if (!sameJson(next.learning, mine.learning)) {
      learning.restore(next.learning)
      // A stage reset in another tab: its unfinished answers go here too.
      for (const stageId of resetStages(mine.learning, next.learning)) drafts.clear(stageId)
    }
    synced = { ...theirs, ui: base.ui }
  }

  const numberOf = (known: KnownRevision) => (typeof known === 'number' ? known : 0)
  /** Changes of a tab closed before its write. What is stored may be later than they are, so it wins a conflict. */
  function recover({ base, mine, revision: from }: UnsavedChanges) {
    // The state they were made on is not in the database any more: it was lost, so nothing in it counts as deleted.
    const next = merge(from > numberOf(revision) ? initial : base, collect(), mine)
    project.restore(next.project)
    learning.restore(next.learning)
  }

  function adopt(result: LoadResult) {
    if (loaded) return
    if (result.status === 'unavailable') {
      state.value = 'unavailable'
      ui.notice ??= IN_MEMORY
      void result.later?.then((late) =>
        enqueue(() => {
          if (loaded || late.status === 'unavailable') return
          adopt(late)
          schedule()
        }),
      )
      return
    }
    loaded = true
    if (ui.notice === IN_MEMORY) ui.notice = null
    if (result.status === 'corrupted') {
      revision = 'unreadable'
      ui.notice = `Сохранение не прочитано: ${result.reason}. Начат новый проект, старые данные отложены в браузере.`
    }
    if (result.status === 'loaded') {
      const { document } = result
      revision = document.revision
      savedAt.value = document.savedAt || null
      if (discardSaved) synced = document.sections
      else {
        const panels = document.sections.ui
        const before = synced.ui as object
        const mine = collect().ui as object
        take(synced, document.sections)
        ui.restore(isRecord(panels) ? mergeFields(before, mine, panels) : mine)
        synced.ui = panels
      }
    }
    leftovers = unsaved.readOthers()
    if (!discardSaved) for (const { changes } of leftovers) if (changes) recover(changes)
    state.value = 'saved'
  }

  function schedule() {
    if (state.value !== 'unavailable') state.value = 'saving'
    clearTimeout(timer)
    timer = setTimeout(() => void flush(), SAVE_DELAY)
  }

  function flush(): Promise<void> {
    clearTimeout(timer)
    timer = undefined
    return enqueue(async () => {
      if (!loaded) adopt(await storage.load())
      if (!loaded) return
      const mine = collect()
      try {
        if (!sameJson(mine, synced)) {
          const written = await storage.save(mine, {
            revision,
            merge: (theirs) => merge(synced, mine, theirs),
          })
          revision = written.revision
          savedAt.value = written.savedAt
          take(mine, written.sections)
        }
        unsaved.remove(leftovers)
        leftovers = []
        // Something may have changed during the write: then the copy is still needed.
        if (sameJson(collect(), synced)) unsaved.clearOwn()
        if (!timer) state.value = 'saved'
      } catch (error) {
        console.warn('The state was not saved', error)
        state.value = 'unavailable'
      }
    })
  }

  /** Another tab has saved: show its changes here too. */
  function onOtherTab(next: number) {
    void enqueue(async () => {
      if (!loaded || next === revision) return
      const result = await storage.load()
      if (result.status !== 'loaded' || result.document.revision === revision) return
      revision = result.document.revision
      savedAt.value = result.document.savedAt || null
      take(synced, result.document.sections)
      // A tab with an older app has dropped what it does not know: it is still here, put it back.
      if (!sameJson(collect().learning, synced.learning)) schedule()
    })
  }

  async function start() {
    storage.onOtherTab(onOtherTab)
    await enqueue(async () => adopt(await storage.load()))
    watch(collect, schedule)
    if (leftovers.length) schedule()
    // The page may be closed inside the delay or during a write.
    const flushPending = () => {
      const mine = collect()
      if (loaded && !sameJson(mine, synced))
        unsaved.write({ revision: numberOf(revision), base: synced, mine })
      if (timer) void flush()
    }
    const { signal } = listeners
    window.addEventListener('pagehide', flushPending, { signal })
    document.addEventListener('visibilitychange', () => document.hidden && flushPending(), { signal })
  }

  async function resetEverything() {
    if (!loaded) discardSaved = true
    project.reset()
    learning.reset()
    drafts.clear()
    ui.reset()
    // Changes that closed tabs could not save are part of "everything".
    leftovers = unsaved.readOthers()
    await flush()
  }

  function close(): Promise<void> {
    listeners.abort()
    clearTimeout(timer)
    return storage.close()
  }

  return { state, savedAt, start, flush, resetEverything, close }
})
