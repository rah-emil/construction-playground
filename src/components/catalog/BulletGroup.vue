<script setup lang="ts">
defineProps<{ title: string; items: string[] }>()
</script>

<template>
  <section v-if="items.length">
    <h2 class="section-title">{{ title }}</h2>
    <ul class="bullets mt-0.5">
      <li v-for="item in items" :key="item">{{ item }}</li>
    </ul>
  </section>
</template>
