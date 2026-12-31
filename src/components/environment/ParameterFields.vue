<script setup lang="ts">
import { computed } from 'vue'
import RangeField from '@/components/ui/RangeField.vue'
import type { EnvironmentParameter, Level, ResolvedEnvironment } from '@/domain/environment'
import { LEVELS_ORDER, parameterValue, type ParameterDefinition } from '@/environment'

const props = defineProps<{
  definitions: Partial<Record<EnvironmentParameter, ParameterDefinition>>
  environment: ResolvedEnvironment
}>()
const emit = defineEmits<{ change: [parameter: EnvironmentParameter, value: number | Level] }>()

const fields = computed(() =>
  (Object.entries(props.definitions) as [EnvironmentParameter, ParameterDefinition][]).map(
    ([key, definition]) => ({ key, definition, value: parameterValue(props.environment, key) }),
  ),
)
</script>

<template>
  <div class="grid gap-3">
    <template v-for="{ key, definition, value } in fields" :key="key">
      <RangeField
        v-if="definition.type === 'number'"
        :label="definition.label"
        :unit="definition.unit"
        :min="definition.min"
        :max="definition.max"
        :step="definition.step"
        :hint="definition.description"
        :model-value="Number(value)"
        :data-testid="`parameter-${key}`"
        @update:model-value="emit('change', key, $event)"
      />
      <label v-else class="grid grid-cols-[1fr_136px] items-center gap-x-3 text-sm">
        {{ definition.label }}
        <select
          class="field"
          :value="value"
          :data-testid="`parameter-${key}`"
          @change="emit('change', key, ($event.target as HTMLSelectElement).value as Level)"
        >
          <option v-for="level in LEVELS_ORDER" :key="level" :value="level">
            {{ definition.valueLabels[level] }}
          </option>
        </select>
        <span class="col-span-2 text-xs text-ink-3">{{ definition.description }}</span>
      </label>
    </template>
  </div>
</template>
