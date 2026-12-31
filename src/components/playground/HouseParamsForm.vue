<script setup lang="ts">
import RangeField from '@/components/ui/RangeField.vue'
import SwitchField from '@/components/ui/SwitchField.vue'
import { PARAM_LIMITS } from '@/construction'
import type { HouseParams } from '@/domain/building'
import { CHOICE_KEYS, PARAM_CHOICES } from '@/services/params'

type NumericKey = keyof typeof PARAM_LIMITS

defineProps<{ params: HouseParams }>()
const emit = defineEmits<{ change: [patch: Partial<HouseParams>] }>()

const SIZE: NumericKey[] = ['length', 'width', 'storeyHeight', 'windowScale', 'orientation']
const ENVELOPE: NumericKey[] = ['wallInsulationThickness', 'roofInsulationThickness']
const OTHER: NumericKey[] = ['tileSize', 'pvPanels']
const GROUPS = [
  { title: 'Размеры', numbers: SIZE, choices: [] },
  { title: 'Конструкции', numbers: ENVELOPE, choices: CHOICE_KEYS.filter((key) => key !== 'floorFinish') },
  { title: 'Отделка и участок', numbers: OTHER, choices: CHOICE_KEYS.filter((key) => key === 'floorFinish') },
]
</script>

<template>
  <div>
    <fieldset v-for="group in GROUPS" :key="group.title" class="border-b border-rule px-3 py-3">
      <legend class="sr-only">{{ group.title }}</legend>
      <p class="section-title mb-2" aria-hidden="true">{{ group.title }}</p>
      <div class="grid gap-2.5">
        <label v-for="key in group.choices" :key="key" class="block text-sm">
          {{ PARAM_CHOICES[key].label }}
          <select
            class="field mt-0.5"
            :value="params[key]"
            :data-testid="`param-${key}`"
            @change="emit('change', { [key]: ($event.target as HTMLSelectElement).value })"
          >
            <option v-for="(label, value) in PARAM_CHOICES[key].options" :key="value" :value="value">
              {{ label }}
            </option>
          </select>
        </label>
        <RangeField
          v-for="key in group.numbers"
          :key="key"
          v-bind="PARAM_LIMITS[key]"
          :model-value="params[key]"
          :data-testid="`param-${key}`"
          @update:model-value="emit('change', { [key]: $event })"
        />
        <SwitchField
          v-if="group.numbers === OTHER"
          label="Бассейн"
          :model-value="params.pool"
          @update:model-value="emit('change', { pool: $event })"
        />
      </div>
    </fieldset>
  </div>
</template>
