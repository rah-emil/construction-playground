<script setup lang="ts">
import { computed } from 'vue'
import ElementPanel from '@/components/learn/ElementPanel.vue'
import { formatNumber } from '@/services/format'
import { useProjectStore } from '@/stores/project'
import { useSceneStore } from '@/stores/scene'

const project = useProjectStore()
const scene = useSceneStore()
const model = computed(() => project.context.model)
const totals = computed(() => {
  const { metrics } = model.value
  return [
    ['Площадь по наружным размерам', metrics.grossArea, 'м²'],
    ['Площадь помещений', metrics.netFloorArea, 'м²'],
    ['Объём', metrics.volume, 'м³'],
    ['Наружные стены', metrics.externalWallArea, 'м²'],
    ['Окна', metrics.windowArea, 'м²'],
    ['Кровля', metrics.roofArea, 'м²'],
    ['Бетон', metrics.concreteTotal, 'м³'],
    ['Арматура', metrics.rebarMass / 1000, 'т'],
  ] as const
})
</script>

<template>
  <div class="h-full overflow-y-auto px-4 pt-3 pb-10">
    <ElementPanel />
    <button v-if="scene.selected" type="button" class="btn mt-3" @click="scene.pick(null)">
      Снять выделение
    </button>
    <section class="mt-6">
      <h2 class="section-title">Дом в цифрах</h2>
      <dl class="rows mt-1 border-y border-rule text-sm">
        <div v-for="[label, value, unit] in totals" :key="label" class="flex justify-between py-1">
          <dt class="text-ink-2">{{ label }}</dt>
          <dd class="font-bold">{{ formatNumber(value, 1) }} {{ unit }}</dd>
        </div>
      </dl>
    </section>
    <section class="mt-5">
      <h2 class="section-title">Помещения</h2>
      <dl class="rows mt-1 border-y border-rule text-sm">
        <div v-for="room in model.rooms" :key="room.id" class="flex justify-between py-1">
          <dt>
            {{ room.name.ru }} <span class="text-ink-3">{{ room.name.en }}</span>
          </dt>
          <dd>{{ formatNumber(room.area, 1) }} м²</dd>
        </div>
      </dl>
    </section>
  </div>
</template>
