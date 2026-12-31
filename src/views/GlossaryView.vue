<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import CatalogLayout from '@/components/catalog/CatalogLayout.vue'
import StageLinks from '@/components/catalog/StageLinks.vue'
import { GLOSSARY } from '@/education'
import { matchesSearch } from '@/services/search'

const route = useRoute()
const search = ref('')
const id = computed(() => (route.params.term as string) || null)
const term = computed(() => (id.value ? GLOSSARY.find((item) => item.id === id.value) : GLOSSARY[0]))
const related = computed(
  () => term.value?.related.flatMap((key) => GLOSSARY.find((item) => item.id === key) ?? []) ?? [],
)

const groups = computed(() => {
  const result = new Map<string, typeof GLOSSARY>()
  for (const item of GLOSSARY) {
    if (!matchesSearch(search.value, item.ru, item.en)) continue
    const letter = item.ru[0]!.toUpperCase()
    result.set(letter, [...(result.get(letter) ?? []), item])
  }
  return [...result]
})
</script>

<template>
  <CatalogLayout back="/glossary" back-label="Все термины" :opened="id">
    <template #filters>
      <h1 class="text-lg font-bold">
        Словарь <span class="font-normal text-ink-3">{{ GLOSSARY.length }}</span>
      </h1>
      <input
        v-model="search"
        type="search"
        class="field mt-2"
        placeholder="Арматура или rebar"
        aria-label="Поиск термина"
        data-testid="glossary-search"
      />
    </template>
    <template #list>
      <section v-for="[letter, items] in groups" :key="letter">
        <h2 class="sticky top-0 border-b border-rule bg-well px-4 py-0.5 text-sm font-bold">{{ letter }}</h2>
        <RouterLink
          v-for="item in items"
          :key="item.id"
          :to="`/glossary/${item.id}`"
          class="block border-b border-rule px-4 py-1.5 leading-[18px] hover:bg-well"
          :class="{ 'bg-white font-bold': item.id === term?.id }"
          :aria-current="item.id === term?.id ? 'page' : undefined"
        >
          {{ item.ru }} <span class="font-normal text-ink-3">{{ item.en }}</span>
        </RouterLink>
      </section>
      <p v-if="!groups.length" class="px-4 py-6 text-ink-2">
        {{
          GLOSSARY.length
            ? 'Такого термина нет. Попробуйте другое слово или английское название.'
            : 'Термины ещё не добавлены.'
        }}
      </p>
    </template>
    <template #card>
      <article v-if="term" class="grid gap-5" data-testid="term-card">
        <header>
          <h1 class="text-xl font-bold">{{ term.ru }}</h1>
          <p class="text-ink-3">{{ term.en }}</p>
        </header>
        <p class="max-w-[68ch] text-md">{{ term.definition }}</p>
        <section v-if="related.length">
          <h2 class="section-title">Связанные термины</h2>
          <p class="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            <RouterLink v-for="item in related" :key="item.id" :to="`/glossary/${item.id}`" class="link">{{
              item.ru
            }}</RouterLink>
          </p>
        </section>
        <StageLinks title="Где встречается" :ids="term.stageIds" />
      </article>
      <p v-else-if="GLOSSARY.length">Такого термина в словаре нет.</p>
    </template>
  </CatalogLayout>
</template>
