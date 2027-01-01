import { computed, onBeforeUnmount, onMounted, watch, type Ref } from 'vue'
import type { BlockId } from '@/domain/education'
import { useUiStore } from '@/stores/ui'

/** "stage/step" -> how far that page of the lesson was scrolled. Lives until the browser tab is closed. */
export const readingPlaces = new Map<string, number>()

export type TestView = 'start' | 'questions' | 'result'
/** The pages of a part test have their places here too. */
export const testPlace = (block: BlockId, view: TestView = 'start') => `test-${block}/${view}`

/** The place in every page is remembered: the old page is measured before it goes, the new one is scrolled when drawn. */
export function useReadingPlace(
  body: Readonly<Ref<HTMLElement | null>>,
  place: Readonly<Ref<string | null>>,
) {
  const ui = useUiStore()
  /** App.vue hides the panel then: a hidden page has no scroll to read or to set. */
  const shown = computed(() => ui.rightOpen && !ui.maximised)
  function save(key: string | null) {
    if (key && body.value) readingPlaces.set(key, body.value.scrollTop)
  }
  function restore() {
    if (shown.value && place.value) body.value?.scrollTo({ top: readingPlaces.get(place.value) ?? 0 })
  }
  watch([place, shown], (_, [oldKey, wasShown]) => wasShown && save(oldKey))
  watch([place, shown], restore, { flush: 'post' })
  onMounted(restore)
  onBeforeUnmount(() => shown.value && save(place.value))
}
