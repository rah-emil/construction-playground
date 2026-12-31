<script setup lang="ts">
import type { CatalogPhoto } from '@/domain/catalog'
import { photoUrl } from '@/services/catalogPhotos'

defineProps<{ photo: CatalogPhoto; heading?: string }>()
</script>

<template>
  <figure data-testid="catalog-photo">
    <a
      :href="photoUrl(photo)"
      target="_blank"
      rel="noopener"
      class="block border border-rule-2 bg-panel"
      title="Открыть фото крупно"
    >
      <img
        :src="photoUrl(photo)"
        :alt="photo.shows"
        :width="photo.width"
        :height="photo.height"
        class="mx-auto max-h-[340px] w-full object-contain"
      />
    </a>
    <figcaption class="mt-1 text-xs text-ink-2">
      <b v-if="heading">{{ heading }}. </b>{{ photo.shows }}
      <span class="mt-0.5 block text-ink-3">
        Фото:
        <a
          :href="photo.source"
          target="_blank"
          rel="noopener noreferrer"
          class="underline"
          :title="photo.title"
          >{{ photo.author }}</a>,
        <a :href="photo.licenseUrl" target="_blank" rel="noopener noreferrer" class="underline">{{
          photo.license
        }}</a>; {{ photo.edit ?? 'уменьшено' }}
      </span>
    </figcaption>
  </figure>
</template>
