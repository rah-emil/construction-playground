<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import CatalogLayout from '@/components/catalog/CatalogLayout.vue'
import MaterialCard from '@/components/catalog/MaterialCard.vue'
import MaterialSwatch from '@/components/catalog/MaterialSwatch.vue'
import { MATERIALS, MATERIAL_CATEGORIES, MATERIAL_PHOTOS, getMaterial, type MaterialId } from '@/catalog'
import type { MaterialCategory } from '@/domain/catalog'
import { photoUrl } from '@/services/catalogPhotos'
import { matchesSearch } from '@/services/search'

const route = useRoute()
const search = ref('')
const category = ref<MaterialCategory | ''>('')
const id = computed(() => (route.params.id as string) || null)
const material = computed(() => (id.value ? getMaterial(id.value) : MATERIALS[0]))

const thumbnail = (materialId: string) => {
  const photos = MATERIAL_PHOTOS[materialId as MaterialId]
  return photos?.item ?? photos?.use
}

const groups = computed(() => {
  const found = MATERIALS.filter(
    (item) =>
      (!category.value || item.category === category.value) &&
      matchesSearch(search.value, item.name.ru, item.name.en, ...item.purpose),
  )
  return (Object.entries(MATERIAL_CATEGORIES) as [MaterialCategory, string][])
    .map(([key, title]) => ({ key, title, items: found.filter((item) => item.category === key) }))
    .filter((group) => group.items.length)
})
</script>

<template>
  <CatalogLayout back="/materials" back-label="Все материалы" :opened="id">
    <template #filters>
      <div class="flex items-baseline justify-between gap-3">
        <h1 class="text-lg font-bold">
          Материалы <span class="font-normal text-ink-3">{{ MATERIALS.length }}</span>
        </h1>
        <RouterLink to="/properties" class="link text-sm" data-testid="open-properties"
          >Что значат свойства</RouterLink
        >
      </div>
      <div class="mt-2 grid grid-cols-2 gap-2">
        <input
          v-model="search"
          type="search"
          class="field"
          placeholder="Бетон, membrane…"
          aria-label="Поиск материала"
          data-testid="material-search"
        />
        <select v-model="category" class="field" aria-label="Категория">
          <option value="">Все категории</option>
          <option v-for="(label, key) in MATERIAL_CATEGORIES" :key="key" :value="key">{{ label }}</option>
        </select>
      </div>
    </template>
    <template #list>
      <section v-for="group in groups" :key="group.key">
        <h2 class="sticky top-0 border-b border-rule bg-well px-4 py-1 text-sm font-bold">
          {{ group.title }}
        </h2>
        <RouterLink
          v-for="item in group.items"
          :key="item.id"
          :to="`/materials/${item.id}`"
          class="flex items-center gap-3 border-b border-rule px-4 py-1.5 hover:bg-well"
          :class="{ 'bg-white font-bold': item.id === material?.id }"
          :aria-current="item.id === material?.id ? 'page' : undefined"
          :data-testid="`material-${item.id}`"
        >
          <img
            v-if="thumbnail(item.id)"
            :src="photoUrl(thumbnail(item.id)!, 'small')"
            alt=""
            width="48"
            height="48"
            loading="lazy"
            class="size-12 flex-none border border-rule object-cover"
          />
          <MaterialSwatch v-else :look="item.look" class="h-8 w-12 flex-none" />
          <span class="min-w-0 leading-[17px]">
            {{ item.name.ru }} <span class="label block truncate">{{ item.name.en }}</span>
          </span>
        </RouterLink>
      </section>
      <p v-if="!groups.length" class="px-4 py-6 text-ink-2">
        Ничего не нашлось. Измените запрос или категорию.
      </p>
    </template>
    <template #card>
      <MaterialCard v-if="material" :key="material.id" :material="material" />
      <p v-else>Такого материала в каталоге нет.</p>
    </template>
  </CatalogLayout>
</template>
