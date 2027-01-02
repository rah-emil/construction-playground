<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import CatalogLayout from '@/components/catalog/CatalogLayout.vue'
import SourceList from '@/components/learn/SourceList.vue'
import { MATERIALS, PROPERTY_GUIDES, explainProperty, getPropertyGuide, propertiesOf } from '@/catalog'
import { REFERENCES } from '@/education'

const route = useRoute()
const id = computed(() => (route.params.id as string) || null)
const guide = computed(() => (id.value ? getPropertyGuide(id.value) : PROPERTY_GUIDES[0]))
const references = computed(() => guide.value?.references.flatMap((key) => REFERENCES.get(key) ?? []) ?? [])

/** The values of this property in the catalogue. Ones without a number cannot stand in an order: they go apart. */
const valueGroups = computed(() => {
  const found = MATERIALS.flatMap((material) =>
    propertiesOf(material).flatMap((property) => {
      const explanation = explainProperty(material.id, property)
      return explanation && explanation.guideId === guide.value?.id
        ? [{ material, property, meaning: explanation.meaning }]
        : []
    }),
  )
  if (!guide.value?.sortable) return [{ title: 'У материалов каталога', items: found }]
  return [
    {
      title: 'У материалов каталога, от меньшего к большему',
      items: found
        .filter(({ property }) => property.numeric !== undefined)
        .sort((a, b) => a.property.numeric! - b.property.numeric!),
    },
    { title: 'Другие сведения', items: found.filter(({ property }) => property.numeric === undefined) },
  ].filter(({ items }) => items.length)
})
</script>

<template>
  <CatalogLayout back="/properties" back-label="Все свойства" :opened="id">
    <template #filters>
      <RouterLink to="/materials" class="link text-sm">К материалам</RouterLink>
      <h1 class="text-lg font-bold">
        Свойства материалов <span class="font-normal text-ink-3">{{ PROPERTY_GUIDES.length }}</span>
      </h1>
      <p class="text-sm text-ink-2">Что значат числа и классы в карточках материалов.</p>
    </template>
    <template #list>
      <RouterLink
        v-for="item in PROPERTY_GUIDES"
        :key="item.id"
        :to="`/properties/${item.id}`"
        class="block border-b border-rule px-4 py-2 leading-[18px] hover:bg-well"
        :class="{ 'bg-white': item.id === guide?.id }"
        :aria-current="item.id === guide?.id ? 'page' : undefined"
        :data-testid="`property-${item.id}`"
      >
        <b>{{ item.name.ru }}</b>
        <span class="block text-sm text-ink-2">{{ item.question }}</span>
      </RouterLink>
    </template>
    <template #card>
      <article v-if="guide" :key="guide.id" class="grid gap-6" data-testid="property-card">
        <header>
          <h1 class="text-xl font-bold">{{ guide.name.ru }}</h1>
          <p class="text-ink-3">
            {{ guide.name.en }}<template v-if="guide.unit"> · {{ guide.unit }}</template>
          </p>
          <p class="mt-2 max-w-[68ch] text-md">{{ guide.question }}</p>
        </header>
        <section class="max-w-[68ch]">
          <h2 class="section-title">Как это понимать</h2>
          <p v-for="text in guide.explanation" :key="text" class="mt-1">{{ text }}</p>
        </section>
        <section class="max-w-[68ch]">
          <h2 class="section-title">Больше или меньше — что лучше</h2>
          <p class="mt-1">{{ guide.better }}</p>
        </section>
        <section v-for="scale in guide.scales" :key="scale.title">
          <h2 class="section-title">{{ scale.title }}</h2>
          <table class="data-table mt-1">
            <tbody>
              <tr v-for="row in scale.rows" :key="row.value">
                <th scope="row" class="w-28 border-rule! align-top! text-sm! font-bold! text-ink!">
                  {{ row.value }}
                </th>
                <td>{{ row.text }}</td>
              </tr>
            </tbody>
          </table>
          <p v-if="scale.note" class="mt-1 max-w-[80ch] text-sm text-ink-2">{{ scale.note }}</p>
        </section>
        <section v-if="guide.limits.length" class="max-w-[68ch]">
          <h2 class="section-title">Чего это число не говорит</h2>
          <ul class="bullets mt-0.5">
            <li v-for="item in guide.limits" :key="item">{{ item }}</li>
          </ul>
        </section>
        <section v-for="group in valueGroups" :key="group.title" data-testid="property-materials">
          <h2 class="section-title">{{ group.title }}</h2>
          <ul class="rows mt-1 border-y border-rule text-sm">
            <li
              v-for="{ material, property, meaning } in group.items"
              :key="material.id + property.label"
              class="py-2"
            >
              <RouterLink :to="`/materials/${material.id}`" class="link font-bold">{{
                material.name.ru
              }}</RouterLink>
              <p>
                <span class="text-ink-2">{{ property.label }}:</span> {{ property.value }}
              </p>
              <p class="text-ink-2">{{ meaning }}</p>
            </li>
          </ul>
        </section>
        <section v-if="references.length">
          <h2 class="section-title">Источники</h2>
          <SourceList :references="references" />
        </section>
        <p v-else class="text-sm text-ink-2">
          Это общее объяснение для новичка, по отдельному источнику его не сверяли.
        </p>
      </article>
      <p v-else>Такого свойства в справочнике нет.</p>
    </template>
  </CatalogLayout>
</template>
