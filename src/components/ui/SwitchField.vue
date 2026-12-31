<script setup lang="ts">
defineProps<{ label: string }>()
const model = defineModel<boolean>({ required: true })
</script>

<template>
  <label class="flex min-h-7 cursor-pointer items-center justify-between gap-3 text-sm">
    <span>{{ label }}</span>
    <input v-model="model" type="checkbox" class="size-4 accent-accent" />
  </label>
</template>
