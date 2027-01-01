import { toRefs, type ToRefs } from 'vue'
import { useDraftsStore } from '@/stores/drafts'
import { useLessonStore } from '@/stores/lesson'

/** Refs of an unfinished answer of the open stage. They keep their values when its page of the lesson is closed. */
export function useDraft<T extends object>(name: string, initial: () => T): ToRefs<T> {
  return toRefs(useDraftsStore().open(`${useLessonStore().stageId}/${name}`, initial))
}
