<script setup lang="ts">
import type { DataOrigin } from '@/domain/environment'
defineProps<{ origin: DataOrigin }>()
</script>

<template>
  <span class="tag" :class="origin.kind === 'verified' ? 'tag-verified' : 'tag-demo'" :title="origin.note">
    {{ origin.kind === 'verified' ? 'проверенные данные' : 'демо-данные' }}
  </span>
</template>
