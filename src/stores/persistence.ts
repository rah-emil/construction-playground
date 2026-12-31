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
  unsavedChanges,
  type KnownRevision,
  type LoadResult,
  type Sections,
} from '@/services/persistence'
import { useDraftsStore } from './drafts'
import { mergeLearning, useLearningStore } from './learning'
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
  let synced = collect()
  let revision: KnownRevision = 'empty'
  let loaded = false
  /** "Reset everything" was pressed before the saved data arrived: it must not come back. */
  let discardSaved = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let queue: Promise<unknown> = Promise.resolve()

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
    if (!sameJson(next.learning, mine.learning)) learning.restore(next.learning)
    synced = { ...theirs, ui: base.ui }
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
    const unsaved = discardSaved ? null : unsavedChanges.read()
    if (unsaved) {
      // The stored state is `theirs` here: another tab may have written after that page was closed.
      const next = merge(unsaved.base, unsaved.mine, collect())
      project.restore(next.project)
      learning.restore(next.learning)
    }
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
        unsavedChanges.clear()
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
    })
  }

  async function start() {
    storage.onOtherTab(onOtherTab)
    await enqueue(async () => adopt(await storage.load()))
    watch(collect, schedule)
    if (unsavedChanges.read()) schedule()
    // The page may be closed inside the delay or during a write.
    const flushPending = () => {
      if (loaded && !sameJson(collect(), synced)) unsavedChanges.write({ base: synced, mine: collect() })
      if (timer) void flush()
    }
    window.addEventListener('pagehide', flushPending)
    document.addEventListener('visibilitychange', () => document.hidden && flushPending())
  }

  async function resetEverything() {
    if (!loaded) discardSaved = true
    project.reset()
    learning.reset()
    drafts.clear()
    ui.reset()
    await flush()
  }

  return { state, savedAt, start, flush, resetEverything, close: () => storage.close() }
})
