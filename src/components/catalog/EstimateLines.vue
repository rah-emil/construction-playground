<script setup lang="ts">
/** Estimate lines; each opens to formula, inputs and the way from the net quantity to the cost. */
import { computed } from 'vue'
import type { EstimateLine } from '@/domain/estimate'
import { formatMoney, formatNumber, formatQuantity } from '@/services/format'

const props = defineProps<{ lines: EstimateLine[] }>()
const SOURCES_SHOWN = 6
const sorted = computed(() => [...props.lines].sort((a, b) => b.cost - a.cost))

function chain(line: EstimateLine) {
  const steps = [{ label: 'По расчёту', value: formatQuantity(line.netQuantity, line.unit) }]
  if (line.itemType === 'material') {
    steps.push({
      label: `С запасом ${formatNumber(line.wasteFactor * 100, 0)} %`,
      value: formatQuantity(line.requiredQuantity, line.unit),
    })
    steps.push({
      label: `Упаковки по ${formatQuantity(line.packSize, line.unit)}`,
      value: `${formatNumber(line.packs, 2)} → ${formatQuantity(line.purchasedQuantity, line.unit)}`,
    })
    steps.push({ label: 'Останется', value: formatQuantity(line.leftover, line.unit) })
  }
  steps.push({
    label: line.itemType === 'material' ? 'Цена за упаковку' : 'Цена за единицу',
    value: formatMoney(line.unitPrice, 2),
  })
  steps.push({ label: 'Стоимость', value: formatMoney(line.cost, 2) })
  return steps
}
</script>

<template>
  <div class="rows border-y border-rule">
    <details v-for="line in sorted" :key="line.key" class="group">
      <summary
        class="grid list-none grid-cols-[1fr_auto_auto] items-baseline gap-3 py-1.5 text-sm hover:text-accent"
      >
        <span
          ><span class="inline-block w-3 text-ink-3 group-open:rotate-90" aria-hidden="true">›</span
          >{{ line.name }}</span
        >
        <span class="text-right whitespace-nowrap text-ink-2">{{
          formatQuantity(line.itemType === 'material' ? line.purchasedQuantity : line.netQuantity, line.unit)
        }}</span>
        <span class="min-w-16 text-right font-bold whitespace-nowrap"
          >{{ formatMoney(line.cost)
          }}<sup v-if="line.demoPrice" class="ml-0.5 text-warn" title="Демонстрационная цена">демо</sup></span
        >
      </summary>
      <div class="mb-2 ml-3 grid gap-2 bg-well px-3 py-2 text-xs">
        <dl class="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5">
          <template v-for="step in chain(line)" :key="step.label">
            <dt class="text-ink-2">{{ step.label }}</dt>
            <dd class="text-right">{{ step.value }}</dd>
          </template>
        </dl>
        <div
          v-for="(source, index) in line.sources.slice(0, SOURCES_SHOWN)"
          :key="index"
          class="border-t border-rule pt-1.5"
        >
          <p>
            {{ source.line.formula }} = <b>{{ formatQuantity(source.line.quantity, source.line.unit) }}</b>
          </p>
          <p class="text-ink-3">
            <template v-for="(input, position) in source.line.inputs" :key="input.label"
              ><template v-if="position">; </template>{{ input.label }}
              {{ formatQuantity(input.value, input.unit, 3) }}</template
            >
          </p>
        </div>
        <p v-if="line.sources.length > SOURCES_SHOWN" class="text-ink-3">
          Ещё {{ line.sources.length - SOURCES_SHOWN }} таких расчётов по другим элементам.
        </p>
      </div>
    </details>
  </div>
</template>
