import { defineStore } from 'pinia'
import { ref } from 'vue'
import { isRecord } from '@/services/json'

/** A glossary term or a source of the stage explained under the lesson, so that the text stays where it was. */
export interface LessonNote {
  kind: 'term' | 'source'
  id: string
}

export const useUiStore = defineStore('ui', () => {
  const leftOpen = ref(true)
  const rightOpen = ref(true)
  const maximised = ref(false)
  const environmentOpen = ref(false)
  /** Mobile only: the list of stages as a sheet. */
  const navigationOpen = ref(false)
  const note = ref<LessonNote | null>(null)
  /** The card of the picked element covers the lesson, which keeps its place underneath. */
  const elementOpen = ref(false)
  const notice = ref<string | null>(null)

  function openElement() {
    elementOpen.value = true
    rightOpen.value = true
    maximised.value = false
  }

  function reset() {
    leftOpen.value = true
    rightOpen.value = true
    maximised.value = false
    note.value = null
    elementOpen.value = false
  }
  function serialize() {
    return { leftOpen: leftOpen.value, rightOpen: rightOpen.value }
  }
  function restore(data: unknown) {
    reset()
    if (!isRecord(data)) return
    leftOpen.value = data.leftOpen !== false
    rightOpen.value = data.rightOpen !== false
  }

  return {
    leftOpen,
    rightOpen,
    maximised,
    environmentOpen,
    navigationOpen,
    note,
    elementOpen,
    notice,
    openElement,
    reset,
    serialize,
    restore,
  }
})
