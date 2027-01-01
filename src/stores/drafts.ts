/**
 * Unfinished answers of quizzes and tasks. A page of the lesson is destroyed when another one opens, its draft lives here
 * until the page is closed or the progress is reset. Finished results are kept by the learning store.
 */
import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'

export const useDraftsStore = defineStore('drafts', () => {
  const drafts = new Map<string, object>()
  /** Changes when drafts are thrown away: open answers must be drawn anew. */
  const epoch = ref(0)

  function open<T extends object>(key: string, initial: () => T): T {
    let draft = drafts.get(key)
    if (!draft) drafts.set(key, (draft = reactive(initial())))
    return draft as T
  }
  /** One stage, or everything. */
  function clear(stageId?: string) {
    for (const key of [...drafts.keys()]) if (!stageId || key.startsWith(`${stageId}/`)) drafts.delete(key)
    epoch.value++
  }
  return { epoch, open, clear }
})
