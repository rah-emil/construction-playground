<script setup lang="ts">
import { computed } from 'vue'
import HouseParamsForm from '@/components/playground/HouseParamsForm.vue'
import { DEFAULT_PARAMS } from '@/construction'
import type { HouseParams } from '@/domain/building'
import type { SoilType } from '@/domain/environment'
import { CLIMATES, DEFAULT_ENVIRONMENT, SCENARIOS, SOILS } from '@/environment'
import { formatNumber } from '@/services/format'
import { sameJson } from '@/services/json'
import { choiceLabel } from '@/services/params'
import { useCompareStore, type Side } from '@/stores/compare'
import { useProjectStore } from '@/stores/project'

const props = defineProps<{ side: Side }>()
const compare = useCompareStore()
const project = useProjectStore()

const variant = computed(() => compare.variant(props.side))
const name = computed(() => `Вариант ${props.side === 'A' ? 'А' : 'Б'}`)
const scenario = computed(() =>
  SCENARIOS.find((item) => sameJson(item.environment, variant.value.environment)),
)
const summary = computed(() => {
  const { params } = variant.value
  return [
    `${formatNumber(params.length, 1)} × ${formatNumber(params.width, 1)} м`,
    choiceLabel(params, 'foundation').toLowerCase(),
    choiceLabel(params, 'wallBlock').toLowerCase(),
    `утеплитель ${formatNumber(params.wallInsulationThickness * 100, 0)} см`,
  ].join(', ')
})

function load(event: Event) {
  const select = event.target as HTMLSelectElement
  const source =
    {
      current: { params: project.params, environment: project.environment },
      default: { params: DEFAULT_PARAMS, environment: DEFAULT_ENVIRONMENT },
    }[select.value] ?? project.saved.find((item) => item.id === select.value)
  if (source) compare.setVariant(props.side, source)
  select.value = ''
}
function setParams(patch: Partial<HouseParams>) {
  compare.setVariant(props.side, { ...variant.value, params: { ...variant.value.params, ...patch } })
}
function setScenario(id: string) {
  const next = SCENARIOS.find((item) => item.id === id)
  if (next) compare.setVariant(props.side, { ...variant.value, environment: next.environment })
}
function setClimate(climateId: string) {
  const { soilId, site } = variant.value.environment
  compare.setVariant(props.side, { ...variant.value, environment: { climateId, soilId, site } })
}
function setSoil(soilId: SoilType) {
  compare.setVariant(props.side, { ...variant.value, environment: { ...variant.value.environment, soilId } })
}
</script>

<template>
  <section class="min-w-0 px-4 py-2.5" :data-testid="`variant-${side}`" :aria-label="name">
    <div class="flex items-center gap-2">
      <h2 class="font-bold">{{ name }}</h2>
      <p class="min-w-0 flex-1 truncate text-sm text-ink-2" :title="summary">{{ summary }}</p>
      <select class="field w-32!" :aria-label="`${name}: загрузить`" @change="load">
        <option value="">Загрузить…</option>
        <option value="current">Текущий проект</option>
        <option value="default">Исходный дом</option>
        <option v-for="item in project.saved" :key="item.id" :value="item.id">{{ item.name }}</option>
      </select>
    </div>
    <div class="mt-2 grid gap-1.5 sm:grid-cols-3">
      <select
        class="field"
        :aria-label="`${name}: сценарий`"
        :value="scenario?.id ?? 'custom'"
        :data-testid="`compare-scenario-${side}`"
        @change="setScenario(($event.target as HTMLSelectElement).value)"
      >
        <option v-if="!scenario" value="custom" disabled>Свои условия</option>
        <option v-for="item in SCENARIOS" :key="item.id" :value="item.id">{{ item.name.ru }}</option>
      </select>
      <select
        class="field"
        :aria-label="`${name}: климат`"
        :value="variant.environment.climateId"
        @change="setClimate(($event.target as HTMLSelectElement).value)"
      >
        <option v-for="item in CLIMATES" :key="item.id" :value="item.id">{{ item.name.ru }}</option>
      </select>
      <select
        class="field"
        :aria-label="`${name}: грунт`"
        :value="variant.environment.soilId"
        @change="setSoil(($event.target as HTMLSelectElement).value as SoilType)"
      >
        <option v-for="item in SOILS" :key="item.id" :value="item.id">{{ item.name.ru }}</option>
      </select>
    </div>
    <details class="mt-2">
      <summary class="link text-sm">Изменить дом</summary>
      <HouseParamsForm
        class="mt-1 border border-rule bg-white"
        :params="variant.params"
        @change="setParams"
      />
    </details>
  </section>
</template>
