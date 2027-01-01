<script setup lang="ts">
import { computed } from 'vue'
import EstimateLines from '@/components/catalog/EstimateLines.vue'
import { getOperation } from '@/construction/operations'
import type { Substage } from '@/domain/education'
import { formatMoney } from '@/services/format'
import { getContext, getEstimate } from '@/services/model'
import { useProjectStore } from '@/stores/project'
import FeedSection from './FeedSection.vue'

const props = defineProps<{ step: Substage }>()

const project = useProjectStore()
/** Of the house on the scene: a step may add something the learner's house does not have, such as a pool. */
const model = computed(
  () => getContext({ ...project.params, ...props.step.view.params }, project.environment).model,
)
const parts = computed(() =>
  (props.step.operations ?? [])
    .map((operationId) => ({
      operation: getOperation(operationId),
      estimate: getEstimate(model.value, { type: 'operation', operationId }),
    }))
    .filter((part) => part.estimate.lines.length),
)
</script>

<template>
  <FeedSection v-if="parts.length" title="Сколько это стоит" short="Стоимость">
    <section v-for="{ operation, estimate } in parts" :key="operation.id" class="mb-3">
      <h3 class="section-title mb-1 flex justify-between gap-3">
        {{ operation.title }} <span class="whitespace-nowrap">{{ formatMoney(estimate.total) }}</span>
      </h3>
      <EstimateLines :lines="estimate.lines" />
    </section>
    <p v-if="step.view.params" class="text-sm text-ink-2">
      Посчитано для дома, который сейчас на сцене: он отличается от вашего.
    </p>
    <p class="text-sm text-ink-2">Смету всего этапа смотрите в его итогах.</p>
  </FeedSection>
</template>
