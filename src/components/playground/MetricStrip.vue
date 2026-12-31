<script setup lang="ts">
import { computed } from 'vue'
import { useSceneRequest } from '@/composables/useSceneRequest'
import { formatDelta, formatNumber } from '@/services/format'
import { houseMetrics } from '@/services/params'
import { useProjectStore } from '@/stores/project'

const project = useProjectStore()

useSceneRequest(() => ({
  key: 'playground/house',
  view: { at: 'complete', camera: 'iso' },
  overlays: null,
  params: project.params,
  environment: project.environment,
}))

const metrics = computed(() => {
  const before = houseMetrics(project.baseline)
  return houseMetrics(project.context)
    .filter((metric) => metric.id !== 'gross')
    .map((metric) => ({
      ...metric,
      delta: metric.value - (before.find((item) => item.id === metric.id)?.value ?? metric.value),
    }))
})
</script>

<template>
  <dl class="strip" data-testid="live-metrics">
    <div v-for="metric in metrics" :key="metric.id" class="cell" :title="metric.label">
      <dt class="label truncate">{{ metric.short }}</dt>
      <dd class="leading-[18px] font-bold whitespace-nowrap">
        {{ formatNumber(metric.value, metric.digits) }}
        <span class="text-xs font-normal">{{ metric.unit }}</span>
      </dd>
      <dd class="text-xs whitespace-nowrap" :class="metric.delta ? 'text-accent' : 'text-ink-3'">
        {{ formatDelta(metric.delta, metric.digits) }}
      </dd>
    </div>
  </dl>
</template>

<style scoped>
.strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(88px, 1fr));
}
.cell {
  min-width: 0;
  padding: 6px 10px;
  border-right: 1px solid var(--color-rule);
}
@media (max-width: 959px) {
  .strip {
    display: flex;
    overflow-x: auto;
  }
  .cell {
    flex: none;
    min-width: 96px;
  }
}
</style>
