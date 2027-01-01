<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import MaterialSwatch from '@/components/catalog/MaterialSwatch.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { getMaterial, getPrice } from '@/catalog'
import type { Material } from '@/domain/catalog'
import type { Substage } from '@/domain/education'
import { formatMoney, formatQuantity } from '@/services/format'
import { getEstimate } from '@/services/model'
import { useLessonStore } from '@/stores/lesson'
import { useProjectStore } from '@/stores/project'

/** Without `step` the list is for the whole stage. */
const props = defineProps<{ step?: Substage }>()

const lesson = useLessonStore()
const project = useProjectStore()

const estimate = computed(() =>
  getEstimate(project.context.model, { type: 'stage', stageId: lesson.stage!.manifest.id }),
)
/** Of a stage: named in the steps plus everything it really spends. */
const materials = computed(() => {
  const ids = new Set(
    props.step?.materials ?? [
      ...lesson.stage!.module.substages.flatMap((step) => step.materials),
      ...estimate.value.lines.filter((line) => line.itemType === 'material').map((line) => line.itemId),
    ],
  )
  return [...ids]
    .flatMap((id) => getMaterial(id) ?? [])
    .map((material) => ({
      material,
      line: estimate.value.lines.find((line) => line.itemType === 'material' && line.itemId === material.id),
    }))
})

function properties(material: Material) {
  return [material.density, material.thermalConductivity, material.strength, material.fireReaction]
    .filter((property) => property !== undefined)
    .slice(0, 3)
}
</script>

<template>
  <ul v-if="materials.length" class="rows">
    <li v-for="{ material, line } in materials" :key="material.id" class="flex gap-3 py-3">
      <MaterialSwatch :look="material.look" class="h-16 w-20 flex-none" />
      <div class="min-w-0 flex-1 text-sm">
        <RouterLink :to="`/materials/${material.id}`" target="_blank" class="link font-bold">{{
          material.name.ru
        }}</RouterLink>
        <span class="ml-1.5 text-ink-3">{{ material.name.en }}</span>
        <p class="mt-0.5 line-clamp-2">{{ material.purpose[0] ?? material.description }}</p>
        <p v-if="properties(material).length" class="mt-0.5 text-xs text-ink-2">
          <span v-for="property in properties(material)" :key="property.label" class="mr-3"
            >{{ property.label }}: {{ property.value }}</span
          >
        </p>
        <p v-if="line" class="mt-0.5 text-xs">
          На этап: <b>{{ formatQuantity(line.purchasedQuantity, line.unit) }}</b>,
          {{ formatMoney(line.cost) }}
          <span v-if="getPrice(material.id)?.demo" class="tag tag-demo ml-1">демо-цена</span>
        </p>
      </div>
    </li>
  </ul>
  <EmptyState v-else title="На этом этапе материалы не тратят">
    <RouterLink to="/materials" target="_blank" class="link">Открыть весь каталог</RouterLink>
  </EmptyState>
</template>
