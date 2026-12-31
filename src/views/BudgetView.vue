<script setup lang="ts">
import { Download } from '@lucide/vue'
import { computed, ref } from 'vue'
import EstimateLines from '@/components/catalog/EstimateLines.vue'
import EstimateTotals from '@/components/catalog/EstimateTotals.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { estimateToCsv, estimateToJson, type EstimateScope } from '@/construction'
import { OPERATIONS, operationsOfStage, type OperationId } from '@/construction/operations'
import type { StageId } from '@/domain/education'
import type { EstimateLine } from '@/domain/estimate'
import { STAGES } from '@/education'
import { downloadText } from '@/services/download'
import { formatMoney, stageNumber } from '@/services/format'
import { getEstimate } from '@/services/model'
import { useProjectStore } from '@/stores/project'

const project = useProjectStore()
const stageId = ref<StageId | ''>('')
const operationId = ref<OperationId | ''>('')
const grouping = ref<'stage' | 'type'>('stage')

const TYPES: Record<EstimateLine['itemType'], string> = {
  material: 'Материалы',
  work: 'Работы',
  equipment: 'Техника',
}
const stagesWithWork = STAGES.filter((stage) =>
  OPERATIONS.some((operation) => operation.stageId === stage.id),
)
const operations = computed(() => (stageId.value ? operationsOfStage(stageId.value) : []))

const scope = computed<EstimateScope>(() => {
  if (operationId.value) return { type: 'operation', operationId: operationId.value }
  return stageId.value ? { type: 'stage', stageId: stageId.value } : { type: 'house' }
})
const model = computed(() => project.context.model)
const estimate = computed(() => getEstimate(model.value, scope.value))

const groups = computed(() => {
  if (grouping.value === 'type') {
    return (Object.keys(TYPES) as EstimateLine['itemType'][])
      .map((type) => {
        const lines = estimate.value.lines.filter((line) => line.itemType === type)
        return {
          key: type as string,
          number: '',
          title: TYPES[type],
          lines,
          total: lines.reduce((sum, line) => sum + line.cost, 0),
        }
      })
      .filter((group) => group.lines.length)
  }
  return stagesWithWork
    .filter((stage) => !stageId.value || stage.id === stageId.value)
    .map((stage) => {
      const part = operationId.value
        ? estimate.value
        : getEstimate(model.value, { type: 'stage', stageId: stage.id })
      return {
        key: stage.id as string,
        number: stageNumber(stage.id),
        title: stage.title,
        lines: part.lines,
        total: part.total,
      }
    })
    .filter((group) => group.lines.length)
})
const largest = computed(() => Math.max(1, ...groups.value.map((group) => group.total)))
/** Packs are rounded inside every group, so the parts can be a little more than the whole. */
const roundingGap = computed(
  () => groups.value.reduce((sum, group) => sum + group.total, 0) - estimate.value.total,
)

function selectStage(value: string) {
  stageId.value = value as StageId | ''
  operationId.value = ''
}
const fileName = computed(() => `smeta-${operationId.value || stageId.value || 'house'}`)
function exportCsv() {
  downloadText(`${fileName.value}.csv`, estimateToCsv(estimate.value), 'text/csv')
}
function exportJson() {
  const meta = {
    exportedAt: new Date().toISOString(),
    scope: scope.value,
    params: project.params,
    environment: project.environment,
    note: 'Учебная смета. Цены с отметкой demo придуманы для примера.',
  }
  downloadText(`${fileName.value}.json`, estimateToJson(estimate.value, meta), 'application/json')
}
</script>

<template>
  <div
    class="mx-auto grid max-w-[1240px] gap-x-10 gap-y-5 px-4 pt-4 pb-16 desk:grid-cols-[300px_minmax(0,1fr)] desk:px-8 desk:pt-6"
  >
    <div class="grid content-start gap-4 desk:sticky desk:top-6 desk:self-start">
      <h1 class="text-xl font-bold">Смета</h1>
      <label class="block text-sm">
        Этап
        <select
          class="field mt-0.5"
          :value="stageId"
          data-testid="budget-stage"
          @change="selectStage(($event.target as HTMLSelectElement).value)"
        >
          <option value="">Весь дом</option>
          <option v-for="stage in stagesWithWork" :key="stage.id" :value="stage.id">
            {{ stageNumber(stage.id) }} {{ stage.title }}
          </option>
        </select>
      </label>
      <label v-if="stageId" class="block text-sm">
        Операция
        <select v-model="operationId" class="field mt-0.5">
          <option value="">Все операции этапа</option>
          <option v-for="operation in operations" :key="operation.id" :value="operation.id">
            {{ operation.title }}
          </option>
        </select>
      </label>
      <EstimateTotals :estimate="estimate" />
      <div class="flex gap-2">
        <button type="button" class="btn flex-1" data-testid="export-csv" @click="exportCsv">
          <Download :size="15" /> CSV
        </button>
        <button type="button" class="btn flex-1" data-testid="export-json" @click="exportJson">
          <Download :size="15" /> JSON
        </button>
      </div>
      <p class="text-sm text-ink-2">
        Количество посчитано по модели дома. Цены демонстрационные: они показывают, как устроена смета, а не
        сколько стоит дом на Кипре. Настоящие цены из магазина есть в карточках некоторых материалов, цены за
        метр с источниками — в этапе 13.
      </p>
    </div>

    <div class="min-w-0">
      <div class="flex flex-wrap items-center gap-1 border-b-2 border-ink pb-2 text-sm">
        <span class="mr-1 text-ink-2">Группировать:</span>
        <button
          v-for="item in [
            { id: 'stage', label: 'по этапам' },
            { id: 'type', label: 'по видам затрат' },
          ] as const"
          :key="item.id"
          type="button"
          class="btn"
          :class="{ 'border-ink! bg-ink! text-white!': grouping === item.id }"
          :aria-pressed="grouping === item.id"
          @click="grouping = item.id"
        >
          {{ item.label }}
        </button>
      </div>
      <div class="rows">
        <details v-for="group in groups" :key="group.key" :open="groups.length === 1">
          <summary
            class="grid list-none grid-cols-[1fr_auto] items-center gap-x-4 py-2 hover:text-accent sm:grid-cols-[1fr_160px_110px]"
          >
            <span class="flex items-center gap-2 font-bold">
              <span v-if="group.number" class="bubble">{{ group.number }}</span>
              {{ group.title }}
            </span>
            <span class="h-2 max-sm:hidden" aria-hidden="true">
              <i class="block h-full bg-blue" :style="{ width: `${(group.total / largest) * 100}%` }" />
            </span>
            <b class="text-right whitespace-nowrap">{{ formatMoney(group.total) }}</b>
          </summary>
          <EstimateLines class="mb-4 sm:ml-8" :lines="group.lines" />
        </details>
      </div>
      <EmptyState v-if="!groups.length" class="mt-3" title="В этой части затрат нет" />
      <p v-if="grouping === 'stage' && Math.abs(roundingGap) > 1" class="mt-3 text-sm text-ink-2">
        Сумма этапов отличается от итога на {{ formatMoney(Math.abs(roundingGap)) }}: упаковки и доставка
        округляются отдельно в каждом этапе, а для всего дома — один раз.
      </p>
    </div>
  </div>
</template>
