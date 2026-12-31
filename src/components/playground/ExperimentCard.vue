<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import RangeField from '@/components/ui/RangeField.vue'
import type { Experiment } from '@/domain/education'
import { getStage } from '@/education'
import { formatDelta, formatNumber, stageNumber, unitLabel } from '@/services/format'
import { cloneJson } from '@/services/json'
import { getContext } from '@/services/model'
import { useProjectStore } from '@/stores/project'
import { useSceneStore } from '@/stores/scene'

const props = defineProps<{ experiment: Experiment }>()
const project = useProjectStore()
const scene = useSceneStore()

const value = ref<number | string>(props.experiment.control.initial)
const showing = ref<'before' | 'after'>('after')

const start = computed(() => ({ params: project.params, environment: project.environment }))
const changed = computed(() => props.experiment.apply(cloneJson(start.value), value.value))
const before = computed(() => getContext(start.value.params, start.value.environment))
const after = computed(() => getContext(changed.value.params, changed.value.environment))
const rows = computed(() =>
  props.experiment.metrics.map((metric) => {
    const from = metric.value(before.value)
    const to = metric.value(after.value)
    return {
      ...metric,
      from,
      to,
      delta: to - from,
      share: from && !metric.unit.startsWith('°') ? ((to - from) / Math.abs(from)) * 100 : null,
    }
  }),
)
const explanation = computed(() => props.experiment.explain(before.value, after.value))
const stages = computed(() => props.experiment.stageIds.flatMap((id) => getStage(id) ?? []))

watch(
  [changed, start, showing],
  () => {
    const { experiment } = props
    const state = showing.value === 'after' ? changed.value : start.value
    const overlays = experiment.overlays ?? null
    // Overlays of an experiment are all meant to be seen unless the view names some of them.
    const ids =
      experiment.view.overlays ??
      overlays?.(getContext(state.params, state.environment)).map((overlay) => overlay.id)
    scene.showOverride({
      key: `playground/${experiment.id}`,
      view: { ...experiment.view, overlays: ids },
      overlays,
      ...state,
    })
  },
  { immediate: true },
)
</script>

<template>
  <article class="grid gap-4" data-testid="experiment">
    <div>
      <h2 class="text-lg font-bold">{{ experiment.title }}</h2>
      <p class="mt-0.5">{{ experiment.question }}</p>
      <p class="mt-1.5 text-sm text-ink-2"><b>Исходные условия.</b> {{ experiment.baseline }}</p>
    </div>
    <RangeField
      v-if="experiment.control.type === 'range'"
      v-model="value as number"
      :label="experiment.parameterLabel"
      :unit="experiment.control.unit"
      :min="experiment.control.min"
      :max="experiment.control.max"
      :step="experiment.control.step"
      data-testid="experiment-control"
    />
    <label v-else class="block text-sm">
      {{ experiment.parameterLabel }}
      <select v-model="value" class="field mt-0.5" data-testid="experiment-control">
        <option v-for="option in experiment.control.options" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
    </label>
    <div class="flex items-center gap-1 text-sm">
      <span class="mr-1 text-ink-2">На модели:</span>
      <button
        v-for="side in ['before', 'after'] as const"
        :key="side"
        type="button"
        class="btn"
        :class="{ 'border-ink! bg-ink! text-white!': showing === side }"
        :aria-pressed="showing === side"
        @click="showing = side"
      >
        {{ side === 'before' ? 'до' : 'после' }}
      </button>
    </div>
    <table class="data-table">
      <thead>
        <tr>
          <th>Показатель</th>
          <th class="num">До</th>
          <th class="num">После</th>
          <th class="num">Разница</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.label">
          <td>
            {{ row.label }}, {{ unitLabel(row.unit) }}
            <span class="block text-xs text-ink-3">{{ row.formula }}</span>
          </td>
          <td class="num">{{ formatNumber(row.from, row.digits) }}</td>
          <td class="num font-bold">{{ formatNumber(row.to, row.digits) }}</td>
          <td class="num">
            {{ formatDelta(row.delta, row.digits) }}
            <span v-if="row.share !== null" class="block text-xs text-ink-3">{{
              formatDelta(row.share, Math.abs(row.share) < 1 ? 1 : 0, ' %')
            }}</span>
          </td>
        </tr>
      </tbody>
    </table>
    <p aria-live="polite">{{ explanation }}</p>
    <p class="border-t border-rule pt-2 text-sm text-ink-2">
      <b>Границы примера.</b> {{ experiment.limits }}
    </p>
    <p v-if="stages.length" class="flex flex-wrap gap-x-3 text-sm">
      <span class="text-ink-3">Подробнее:</span>
      <RouterLink v-for="stage in stages" :key="stage.id" :to="`/learn/${stage.id}`" class="link">
        {{ stageNumber(stage.id) }} {{ stage.title }}
      </RouterLink>
    </p>
  </article>
</template>
