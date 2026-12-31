/** Connects the stores with StateStorage: load once, then save after every change with a short delay. */
import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { StateStorage } from '@/services/persistence'
import { useLearningStore } from './learning'
import { useProjectStore } from './project'
import { useUiStore } from './ui'

const SAVE_DELAY = 400

export type SaveState = 'loading' | 'saved' | 'saving' | 'unavailable'

export const usePersistenceStore = defineStore('persistence', () => {
  const state = ref<SaveState>('loading')
  const savedAt = ref<string | null>(null)
  const storage = new StateStorage()
  const sections = { project: useProjectStore(), learning: useLearningStore(), ui: useUiStore() }
  let timer: ReturnType<typeof setTimeout> | undefined
  let queue = Promise.resolve()

  const collect = () => ({
    project: sections.project.serialize(),
    learning: sections.learning.serialize(),
    ui: sections.ui.serialize(),
  })

  function flush(): Promise<void> {
    clearTimeout(timer)
    timer = undefined
    const data = collect()
    // One write after another: an older state can never land on top of a newer one.
    queue = queue.then(async () => {
      try {
        await storage.save(data)
        savedAt.value = new Date().toISOString()
        if (!timer) state.value = 'saved'
      } catch {
        state.value = 'unavailable'
      }
    })
    return queue
  }

  async function start() {
    const result = await storage.load()
    if (result.status === 'loaded') {
      const saved = result.document.sections
      sections.project.restore(saved.project)
      sections.learning.restore(saved.learning)
      sections.ui.restore(saved.ui)
      savedAt.value = result.document.savedAt || null
    }
    if (result.status === 'corrupted') {
      sections.ui.notice = `Сохранение не прочитано: ${result.reason}. Начат новый проект, старые данные отложены в браузере.`
    }
    state.value = result.status === 'unavailable' ? 'unavailable' : 'saved'

    watch(
      collect,
      () => {
        if (state.value !== 'unavailable') state.value = 'saving'
        clearTimeout(timer)
        timer = setTimeout(() => void flush(), SAVE_DELAY)
      },
      { deep: true },
    )
    // The page may be closed inside the delay.
    window.addEventListener('pagehide', () => {
      if (timer) void flush()
    })
  }

  async function resetEverything() {
    sections.project.reset()
    sections.learning.reset()
    sections.ui.reset()
    await flush()
  }

  return { state, savedAt, start, flush, resetEverything, close: () => storage.close() }
})
