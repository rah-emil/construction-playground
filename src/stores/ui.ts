import { defineStore } from 'pinia'
import { ref } from 'vue'
import { isRecord } from '@/services/json'

export const LESSON_TABS = [
  { id: 'theory', label: 'Теория' },
  { id: 'step', label: 'Шаг' },
  { id: 'mistakes', label: 'Ошибки' },
  { id: 'task', label: 'Задание' },
  { id: 'quiz', label: 'Вопросы' },
  { id: 'quality', label: 'Контроль' },
  { id: 'element', label: 'Элемент' },
  { id: 'materials', label: 'Материалы' },
  { id: 'tools', label: 'Инструменты' },
  { id: 'estimate', label: 'Смета' },
  { id: 'sources', label: 'Источники' },
] as const
export type LessonTab = (typeof LESSON_TABS)[number]['id']

export const useUiStore = defineStore('ui', () => {
  const leftOpen = ref(true)
  const rightOpen = ref(true)
  const maximised = ref(false)
  const tab = ref<LessonTab>('theory')
  const environmentOpen = ref(false)
  /** Mobile only: the list of stages as a sheet. */
  const navigationOpen = ref(false)
  /** Source to scroll to when the Sources tab opens. */
  const focusedReference = ref<string | null>(null)
  const notice = ref<string | null>(null)

  function openTab(next: LessonTab) {
    tab.value = next
    rightOpen.value = true
    maximised.value = false
  }
  function openReference(id: string) {
    focusedReference.value = id
    openTab('sources')
  }

  function reset() {
    leftOpen.value = true
    rightOpen.value = true
    maximised.value = false
    tab.value = 'theory'
  }
  function serialize() {
    return { leftOpen: leftOpen.value, rightOpen: rightOpen.value, tab: tab.value }
  }
  function restore(data: unknown) {
    reset()
    if (!isRecord(data)) return
    leftOpen.value = data.leftOpen !== false
    rightOpen.value = data.rightOpen !== false
    tab.value = LESSON_TABS.find((item) => item.id === data.tab)?.id ?? 'theory'
  }

  return {
    leftOpen,
    rightOpen,
    maximised,
    tab,
    environmentOpen,
    navigationOpen,
    focusedReference,
    notice,
    openTab,
    openReference,
    reset,
    serialize,
    restore,
  }
})
