<script setup lang="ts">
import { computed } from 'vue'
import { useLessonStore } from '@/stores/lesson'
import EmptyState from '@/components/ui/EmptyState.vue'

const lesson = useLessonStore()
const checks = computed(() => lesson.stage!.module.quality)
</script>

<template>
  <ol v-if="checks.length" class="rows -mt-2">
    <li v-for="(check, index) in checks" :key="check.what" class="py-3">
      <h2 class="font-bold">{{ index + 1 }}. {{ check.what }}</h2>
      <p class="mt-0.5">{{ check.why }}</p>
      <dl class="mt-1.5 grid grid-cols-[92px_1fr] gap-x-2 gap-y-1 text-sm">
        <dt class="text-ink-3">Дефекты</dt>
        <dd>{{ check.defects.join('; ') }}</dd>
        <dt class="text-ink-3">Последствия</dt>
        <dd>{{ check.consequences }}</dd>
        <dt class="text-ink-3">Кто проверяет</dt>
        <dd>{{ check.professional }}</dd>
      </dl>
    </li>
  </ol>
  <EmptyState v-else title="Проверок для этого этапа пока нет">
    <p>Критерии готовности смотрите в шагах этапа.</p>
  </EmptyState>
</template>
