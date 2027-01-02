<script setup lang="ts">
import { MousePointerClick } from '@lucide/vue'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import EstimateLines from '@/components/catalog/EstimateLines.vue'
import MaterialSwatch from '@/components/catalog/MaterialSwatch.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { getMaterial } from '@/catalog'
import { LAYERS } from '@/construction'
import { getOperation } from '@/construction/operations'
import { getStage } from '@/education'
import { formatMoney, stageNumber } from '@/services/format'
import { useSceneStore } from '@/stores/scene'

const scene = useSceneStore()
const element = computed(() => scene.selected)
const demo = computed(() => scene.selectedDemo)
const material = computed(() => {
  const made = demo.value?.material
  const id = element.value?.materialId ?? (made && 'id' in made ? made.id : undefined)
  return id ? getMaterial(id) : undefined
})
/** What the body is made of when the catalogue has no such material. */
const plainMaterial = computed(() => {
  const made = demo.value?.material
  return made && 'text' in made ? made.text : null
})
/** A house element or a demonstration body: both have a name, a purpose and facts. */
const shown = computed(() => element.value ?? demo.value)
const operation = computed(() => element.value && getOperation(element.value.addedBy))
const removedBy = computed(() => element.value?.removedBy && getOperation(element.value.removedBy))
const stage = computed(() => operation.value && getStage(operation.value.stageId))
const layer = computed(() => LAYERS.find((item) => item.id === element.value?.layer))
/** The catalogue lists what can replace a material in general. A sample shows one use, where that advice may be wrong. */
const alternatives = computed(() =>
  demo.value && !demo.value.copyOfHouse
    ? []
    : (material.value?.alternatives.flatMap((id) => getMaterial(id) ?? []) ?? []),
)
</script>

<template>
  <div v-if="shown" class="grid gap-3.5" data-testid="element-panel">
    <div>
      <h2 class="text-md font-bold">{{ shown.name.ru }}</h2>
      <p class="label">{{ shown.name.en }}</p>
      <p class="mt-1.5">{{ shown.description }}</p>
    </div>
    <dl v-if="element || shown.facts" class="rows border-y border-rule text-sm">
      <div v-for="(value, label) in shown.facts" :key="label" class="flex justify-between gap-3 py-1">
        <dt class="text-ink-3">{{ label }}</dt>
        <dd class="text-right">{{ value }}</dd>
      </div>
      <div v-if="layer" class="flex justify-between gap-3 py-1">
        <dt class="text-ink-3">Слой</dt>
        <dd>{{ layer.label }}</dd>
      </div>
      <div v-if="operation" class="flex justify-between gap-3 py-1">
        <dt class="text-ink-3">Появляется</dt>
        <dd class="text-right">{{ operation.title }}</dd>
      </div>
      <div v-if="removedBy" class="flex justify-between gap-3 py-1">
        <dt class="text-ink-3">Убирают</dt>
        <dd class="text-right">{{ removedBy.title }}</dd>
      </div>
      <div v-if="stage" class="flex justify-between gap-3 py-1">
        <dt class="text-ink-3">Изучается</dt>
        <dd class="text-right">
          <RouterLink :to="`/learn/${stage.id}`" class="link text-right!"
            >{{ stageNumber(stage.id) }} {{ stage.title }}</RouterLink
          >
        </dd>
      </div>
    </dl>
    <section v-if="material">
      <h3 class="section-title">Материал</h3>
      <RouterLink
        :to="`/materials/${material.id}`"
        target="_blank"
        class="mt-1.5 flex gap-3 hover:text-accent"
      >
        <MaterialSwatch :look="material.look" class="h-14 w-20 flex-none" />
        <span class="text-sm">
          <b>{{ material.name.ru }}</b>
          <span class="line-clamp-2 text-ink-2">{{ material.description }}</span>
        </span>
      </RouterLink>
      <p v-if="alternatives.length" class="mt-2 flex flex-wrap gap-x-3 text-sm">
        <span class="text-ink-3">Чем заменяют:</span>
        <RouterLink
          v-for="item in alternatives"
          :key="item.id"
          :to="`/materials/${item.id}`"
          target="_blank"
          class="link"
          >{{ item.name.ru }}</RouterLink
        >
      </p>
    </section>
    <section v-if="plainMaterial">
      <h3 class="section-title">Материал</h3>
      <p class="mt-1.5">{{ plainMaterial }}</p>
    </section>
    <p v-if="demo?.copyOfHouse" class="text-sm text-ink-2">
      Это копия части нашего дома для схемы. В смете она посчитана на том этапе, где её строят.
    </p>
    <p v-else-if="demo" class="text-sm text-ink-2">
      Это учебный образец для сравнения. Он не часть нашего дома, и в смету не входит.
    </p>
    <section v-else-if="scene.selectedEstimate?.lines.length">
      <h3 class="section-title flex justify-between">
        Количество и стоимость <span>{{ formatMoney(scene.selectedEstimate.total) }}</span>
      </h3>
      <EstimateLines class="mt-1" :lines="scene.selectedEstimate.lines" />
    </section>
    <p v-else class="text-sm text-ink-2">Отдельной строки в смете у этого элемента нет.</p>
  </div>
  <EmptyState v-else title="Выберите элемент на модели">
    <p class="flex gap-2">
      <MousePointerClick :size="17" class="flex-none" /> Щёлкните по стене, трубе или слою. Здесь появятся
      материал, размеры, количество и стоимость.
    </p>
  </EmptyState>
</template>
