<script setup lang="ts">
import { computed } from 'vue'
import EstimateLines from '@/components/catalog/EstimateLines.vue'
import { getOperation } from '@/construction/operations'
import type { Substage } from '@/domain/education'
import { formatMoney } from '@/services/format'
import { getEstimate } from '@/services/model'
import { stageOperation } from '@/services/stepOperation'
import { useLessonStore } from '@/stores/lesson'
import { useProjectStore } from '@/stores/project'
import FeedSection from './FeedSection.vue'

const props = defineProps<{ step: Substage }>()

const lesson = useLessonStore()
const project = useProjectStore()
const operationId = computed(() => stageOperation(props.step, lesson.stageId))
const estimate = computed(
  () =>
    operationId.value &&
    getEstimate(project.context.model, { type: 'operation', operationId: operationId.value }),
)
</script>

<template>
  <FeedSection v-if="operationId && estimate?.lines.length" title="Сколько это стоит" short="Стоимость">
    <p class="mb-2 text-sm text-ink-2">
      Операция «{{ getOperation(operationId)?.title }}» целиком:
      <b class="text-ink">{{ formatMoney(estimate.total) }}</b>. Смету всего этапа смотрите в его итогах.
    </p>
    <EstimateLines :lines="estimate.lines" />
  </FeedSection>
</template>
