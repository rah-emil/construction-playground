<script setup lang="ts">
import { ArrowLeft } from '@lucide/vue'
import { computed, defineAsyncComponent, onBeforeUnmount, ref } from 'vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { EXPERIMENTS } from '@/education'
import { useSceneStore } from '@/stores/scene'
import ExperimentCard from './ExperimentCard.vue'

const StabilityPanel = defineAsyncComponent(() => import('./StabilityPanel.vue'))
const STABILITY = 'stability'

const scene = useSceneStore()
const openId = ref<string | null>(null)
const experiment = computed(() => EXPERIMENTS.find((item) => item.id === openId.value))

function close() {
  openId.value = null
  scene.showOverride(null)
}
onBeforeUnmount(() => scene.showOverride(null))
</script>

<template>
  <div class="h-full overflow-y-auto px-4 pt-3 pb-10">
    <template v-if="openId">
      <button type="button" class="link mb-3 inline-flex items-center gap-1 text-sm" @click="close">
        <ArrowLeft :size="15" /> Все эксперименты
      </button>
      <StabilityPanel v-if="openId === STABILITY" />
      <ExperimentCard v-else-if="experiment" :key="experiment.id" :experiment="experiment" />
    </template>
    <template v-else>
      <h2 class="text-lg font-bold">Эксперименты</h2>
      <p class="mt-0.5 text-sm text-ink-2">
        Один изменённый параметр, тот же дом. Числа считает та же модель, что и смету.
      </p>
      <ul class="rows mt-3 border-y border-rule">
        <li v-for="item in EXPERIMENTS" :key="item.id">
          <button
            type="button"
            class="w-full py-2 text-left hover:text-accent"
            :data-testid="`experiment-${item.id}`"
            @click="openId = item.id"
          >
            <b class="block">{{ item.title }}</b>
            <span class="text-sm text-ink-2">{{ item.question }}</span>
          </button>
        </li>
        <li>
          <button
            type="button"
            class="w-full py-2 text-left hover:text-accent"
            data-testid="experiment-stability"
            @click="openId = STABILITY"
          >
            <b class="block">Почему стену нужно связывать</b>
            <span class="text-sm text-ink-2">Устоит ли отдельная стена от толчка? Физическая модель.</span>
          </button>
        </li>
      </ul>
      <EmptyState v-if="!EXPERIMENTS.length" class="mt-3" title="Расчётные эксперименты ещё не добавлены">
        Меняйте параметры дома слева: показатели под сценой пересчитываются сразу.
      </EmptyState>
    </template>
  </div>
</template>
