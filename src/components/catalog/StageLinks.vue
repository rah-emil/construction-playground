<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { getStage } from '@/education'
import { stageNumber } from '@/services/format'

const props = defineProps<{ title: string; ids: Iterable<string> }>()
const stages = computed(() =>
  [...new Set(props.ids)].flatMap((id) => getStage(id) ?? []).sort((a, b) => a.order - b.order),
)
</script>

<template>
  <section v-if="stages.length">
    <h2 class="section-title">{{ title }}</h2>
    <ul class="mt-1 flex flex-wrap gap-x-5 gap-y-1">
      <li v-for="stage in stages" :key="stage.id">
        <RouterLink :to="`/learn/${stage.id}`" class="flex items-center gap-1.5 text-sm hover:text-accent">
          <span class="bubble size-5! text-xs!">{{ stageNumber(stage.id) }}</span> {{ stage.title }}
        </RouterLink>
      </li>
    </ul>
  </section>
</template>
