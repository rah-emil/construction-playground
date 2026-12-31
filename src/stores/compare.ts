/** Two variants side by side. Both are saved in the project store; this one holds what is derived from them. */
import { defineStore } from 'pinia'
import { computed } from 'vue'
import { cloneJson } from '@/services/json'
import { getContext, getEstimate } from '@/services/model'
import { useProjectStore, type Variant } from './project'

export type Side = 'A' | 'B'

export const useCompareStore = defineStore('compare', () => {
  const project = useProjectStore()
  const a = computed(() => getContext(project.compareA.params, project.compareA.environment))
  const b = computed(() => getContext(project.compareB.params, project.compareB.environment))
  const estimateA = computed(() => getEstimate(a.value.model))
  const estimateB = computed(() => getEstimate(b.value.model))

  const variant = (side: Side): Variant => (side === 'A' ? project.compareA : project.compareB)
  function setVariant(side: Side, next: Variant) {
    const copy = cloneJson({ params: next.params, environment: next.environment })
    if (side === 'A') project.compareA = copy
    else project.compareB = copy
  }
  return { a, b, estimateA, estimateB, variant, setVariant }
})
