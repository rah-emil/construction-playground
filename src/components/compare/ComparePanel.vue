<script setup lang="ts">
import { computed } from 'vue'
import RuleCard from '@/components/environment/RuleCard.vue'
import type { SceneContext, StageId } from '@/domain/education'
import { STAGES } from '@/education'
import { evaluateRules } from '@/environment'
import { formatDelta, formatMoney, formatNumber, stageNumber } from '@/services/format'
import { getEstimate } from '@/services/model'
import { houseMetrics } from '@/services/params'
import { useCompareStore } from '@/stores/compare'
import VariantEditor from './VariantEditor.vue'

const compare = useCompareStore()

const metrics = computed(() => {
  const second = houseMetrics(compare.b)
  return houseMetrics(compare.a).map((metric) => {
    const b = second.find((item) => item.id === metric.id)?.value ?? NaN
    const delta = b - metric.value
    return { ...metric, b, delta, share: metric.value ? (delta / metric.value) * 100 : 0 }
  })
})
const costs = computed(() => {
  const costOf = ({ model }: SceneContext, stageId: StageId) =>
    getEstimate(model, { type: 'stage', stageId }).total
  const rows = STAGES.map(({ id, title }) => {
    const a = costOf(compare.a, id)
    const b = costOf(compare.b, id)
    return { id, title, a, b, delta: b - a }
  }).filter((row) => row.a || row.b)
  const largest = Math.max(1, ...rows.flatMap((row) => [row.a, row.b]))
  return rows.map((row) => ({ ...row, shareA: (row.a / largest) * 100, shareB: (row.b / largest) * 100 }))
})
const rules = computed(() => {
  const a = evaluateRules(compare.a.environment)
  const b = evaluateRules(compare.b.environment)
  return {
    shared: a.filter((rule) => b.includes(rule)).length,
    groups: [
      { title: 'Только у А', items: a.filter((rule) => !b.includes(rule)) },
      { title: 'Только у Б', items: b.filter((rule) => !a.includes(rule)) },
    ].filter((group) => group.items.length),
  }
})
</script>

<template>
  <div>
    <div class="grid border-b border-rule-2 sm:grid-cols-2 sm:divide-x sm:divide-rule-2">
      <VariantEditor side="A" />
      <VariantEditor side="B" class="max-sm:border-t max-sm:border-rule-2" />
    </div>
    <div class="grid gap-x-8 gap-y-6 px-4 py-4 desk:grid-cols-2">
      <section class="min-w-0">
        <h2 class="section-title">Показатели</h2>
        <div class="table-scroll">
          <table class="data-table mt-1" data-testid="compare-metrics">
            <thead>
              <tr>
                <th>Показатель</th>
                <th class="num">А</th>
                <th class="num">Б</th>
                <th class="num">Б − А</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in metrics" :key="row.id">
                <td>{{ row.label }}, {{ row.unit }}</td>
                <td class="num">{{ formatNumber(row.value, row.digits) }}</td>
                <td class="num">{{ formatNumber(row.b, row.digits) }}</td>
                <td class="num" :class="row.delta ? 'font-bold' : 'text-ink-3'">
                  {{ formatDelta(row.delta, row.digits) }}
                  <span v-if="row.delta" class="font-normal text-ink-3">{{
                    formatDelta(row.share, 0, ' %')
                  }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <h2 class="section-title mt-6">Условия, которые различаются</h2>
        <p v-if="!rules.groups.length" class="mt-1 text-sm text-ink-2">
          Условия участка ставят перед обоими вариантами одни и те же вопросы ({{ rules.shared }}).
        </p>
        <template v-for="group in rules.groups" :key="group.title">
          <h3 class="mt-2 text-sm font-bold">{{ group.title }}</h3>
          <div class="rows border-y border-rule">
            <RuleCard v-for="rule in group.items" :key="rule.id" :rule="rule" class="py-1.5" />
          </div>
        </template>
      </section>
      <section class="min-w-0">
        <h2 class="section-title flex flex-wrap items-center gap-x-4">
          Стоимость по этапам
          <span class="flex items-center gap-3 text-xs font-normal text-ink-2">
            <span class="flex items-center gap-1"><i class="h-2 w-4 bg-blue" /> А</span>
            <span class="flex items-center gap-1"><i class="h-2 w-4 bg-accent" /> Б</span>
            <span class="tag tag-demo">демо-цены</span>
          </span>
        </h2>
        <div class="table-scroll">
          <table class="data-table mt-1">
            <thead>
              <tr>
                <th>Этап</th>
                <th class="num">А</th>
                <th class="num">Б</th>
                <th class="num">Б − А</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in costs" :key="row.id">
                <td>
                  {{ stageNumber(row.id) }} {{ row.title }}
                  <span class="mt-1 grid gap-px" aria-hidden="true">
                    <i class="h-1 bg-blue" :style="{ width: `${row.shareA}%` }" />
                    <i class="h-1 bg-accent" :style="{ width: `${row.shareB}%` }" />
                  </span>
                </td>
                <td class="num">{{ formatMoney(row.a) }}</td>
                <td class="num">{{ formatMoney(row.b) }}</td>
                <td class="num" :class="row.delta ? 'font-bold' : 'text-ink-3'">
                  {{ formatDelta(row.delta, 0, ' €') }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>
