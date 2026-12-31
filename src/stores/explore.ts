/** Position on the construction timeline in Explore: 0 = empty plot, then every operation, then the finished house. */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { TimelinePoint } from '@/construction'
import { OPERATIONS } from '@/construction/operations'

export const LAST_POSITION = OPERATIONS.length + 1

export const useExploreStore = defineStore('explore', () => {
  const position = ref(LAST_POSITION)
  const playing = ref(false)
  const operation = computed(() => OPERATIONS[position.value - 1] ?? null)
  const point = computed<TimelinePoint>(() => {
    if (position.value === 0) return 'empty-plot'
    return operation.value ? { operation: operation.value.id } : 'complete'
  })
  const title = computed(
    () => operation.value?.title ?? (position.value === 0 ? 'Пустой участок' : 'Готовый дом'),
  )
  return { position, playing, operation, point, title }
})
