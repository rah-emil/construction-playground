<script setup lang="ts">
import type { Reference } from '@/domain/common'

defineProps<{ references: Reference[]; numbered?: boolean }>()
</script>

<template>
  <ol class="rows">
    <li
      v-for="(reference, index) in references"
      :key="reference.id"
      tabindex="-1"
      :data-source="reference.id"
      class="py-2 text-sm focus:bg-blue-soft"
    >
      <a :href="reference.url" target="_blank" rel="noopener noreferrer" class="link font-bold">
        <template v-if="numbered">{{ index + 1 }}. </template>{{ reference.title }}</a
      >
      <p class="text-ink-2">
        {{ reference.publisher }} · {{ reference.region }} · открыт {{ reference.checkedAt
        }}<template v-if="reference.access === 'abstract'"> · доступна только аннотация</template>
      </p>
      <details v-if="reference.supports.length" class="mt-0.5">
        <summary class="cursor-pointer text-ink-2">Что подтверждает: {{ reference.supports.length }}</summary>
        <ul class="bullets">
          <li v-for="fact in reference.supports" :key="fact">{{ fact }}</li>
        </ul>
      </details>
    </li>
  </ol>
</template>
