<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <div class="border border-dashed border-rule-2 px-4 py-5 text-ink-2">
    <p class="font-bold text-ink">{{ title }}</p>
    <div class="mt-1 text-sm"><slot /></div>
  </div>
</template>
