<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import SourceList from '@/components/learn/SourceList.vue'
import {
  MATERIAL_CATEGORIES,
  MATERIAL_PHOTOS,
  PRODUCTS,
  SHOP,
  SUPPLIERS,
  explainProperty,
  getMaterial,
  getPrice,
  propertiesOf,
  shopPricesOf,
  type MaterialId,
} from '@/catalog'
import { getOperation } from '@/construction/operations'
import type { Material } from '@/domain/catalog'
import { REFERENCES } from '@/education'
import { formatMoney, formatNumber, formatQuantity } from '@/services/format'
import { useProjectStore } from '@/stores/project'
import BulletGroup from './BulletGroup.vue'
import CatalogPhoto from './CatalogPhoto.vue'
import MaterialSwatch from './MaterialSwatch.vue'
import StageLinks from './StageLinks.vue'

const props = defineProps<{ material: Material }>()
const project = useProjectStore()

const properties = computed(() =>
  propertiesOf(props.material).map((property) => ({
    ...property,
    explanation: explainProperty(props.material.id, property),
  })),
)
const photos = computed(() => MATERIAL_PHOTOS[props.material.id as MaterialId])
const price = computed(() => getPrice(props.material.id))
const shopPrices = computed(() => shopPricesOf(props.material.id))
const line = computed(() =>
  project.estimate.lines.find((item) => item.itemType === 'material' && item.itemId === props.material.id),
)
const stageIds = computed(() =>
  project.context.model.elements
    .filter(
      (element) =>
        element.materialId === props.material.id ||
        element.takeoff.some((item) => item.itemType === 'material' && item.itemId === props.material.id),
    )
    .map((element) => getOperation(element.addedBy).stageId),
)
const alternatives = computed(() => props.material.alternatives.flatMap((id) => getMaterial(id) ?? []))
const references = computed(() => props.material.references.flatMap((id) => REFERENCES.get(id) ?? []))
const products = computed(() =>
  PRODUCTS.filter((item) => item.materialId === props.material.id).map((product) => ({
    ...product,
    suppliers: SUPPLIERS.filter((supplier) => product.supplierIds.includes(supplier.id)).map(
      ({ name }) => name,
    ),
  })),
)
const sourceName = (id: string) =>
  id === 'typical' ? 'типичный диапазон' : (REFERENCES.get(id)?.publisher ?? id)
</script>

<template>
  <article class="grid gap-6" data-testid="material-card">
    <header class="flex flex-wrap gap-5">
      <MaterialSwatch
        :look="material.look"
        :label="`Схематичный вид: ${material.name.ru}`"
        class="flex-none"
        :class="photos ? 'h-20 w-30' : 'h-36 w-54 max-sm:w-full'"
      />
      <div class="min-w-0 flex-1 basis-72">
        <p class="label">{{ MATERIAL_CATEGORIES[material.category] }}</p>
        <h1 class="text-xl font-bold">{{ material.name.ru }}</h1>
        <p class="text-ink-3">{{ material.name.en }}</p>
        <p class="mt-2">{{ material.description }}</p>
      </div>
    </header>
    <div v-if="photos" class="grid items-start gap-5 sm:grid-cols-2">
      <CatalogPhoto v-if="photos.item" :photo="photos.item" heading="Сам материал" />
      <CatalogPhoto v-if="photos.use" :photo="photos.use" heading="В деле" />
    </div>
    <div class="grid gap-6 sm:grid-cols-2">
      <BulletGroup title="Для чего" :items="material.purpose" />
      <section>
        <h2 class="section-title">Из чего состоит</h2>
        <p>{{ material.composition }}</p>
        <p v-if="material.moisture" class="mt-2"><b>Вода.</b> {{ material.moisture }}</p>
      </section>
    </div>
    <section v-if="properties.length">
      <div class="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 class="section-title">Свойства</h2>
        <RouterLink to="/properties" class="link text-sm">Что значат все свойства</RouterLink>
      </div>
      <!-- On a phone each property is a block: three columns do not fit there. -->
      <table role="table" class="data-table mt-1 max-sm:block" data-testid="material-properties">
        <thead class="max-sm:hidden">
          <tr>
            <th class="w-[22%]">Показатель</th>
            <th class="w-[32%]">Значение</th>
            <th>Что это значит</th>
          </tr>
        </thead>
        <tbody role="rowgroup" class="max-sm:block">
          <tr
            v-for="property in properties"
            :key="property.label"
            role="row"
            class="max-sm:block max-sm:border-b max-sm:border-rule max-sm:py-2 max-sm:[&>td]:block max-sm:[&>td]:border-0 max-sm:[&>td]:p-0"
          >
            <td role="cell">
              <RouterLink
                v-if="property.explanation"
                :to="`/properties/${property.explanation.guideId}`"
                class="link"
                >{{ property.label }}</RouterLink
              >
              <template v-else>{{ property.label }}</template>
            </td>
            <td role="cell">
              <b>{{ property.value }}</b>
              <span class="block text-xs text-ink-3">{{ sourceName(property.source) }}</span>
            </td>
            <td role="cell" class="max-sm:mt-1">{{ property.explanation?.meaning }}</td>
          </tr>
        </tbody>
      </table>
    </section>
    <section
      class="grid gap-px border border-rule-2 bg-rule sm:grid-cols-3 [&>*]:bg-white [&>*]:px-3 [&>*]:py-2"
    >
      <div>
        <p class="label">Продаётся</p>
        <p>{{ material.packLabel }}</p>
        <p class="text-xs text-ink-2">запас на отходы {{ formatNumber(material.wasteFactor * 100, 0) }} %</p>
      </div>
      <div>
        <p class="label">Цена</p>
        <p v-if="price">
          <b>{{ formatMoney(price.amount, 2) }}</b> за упаковку
          <span v-if="price.demo" class="tag tag-demo" :title="price.source">демо</span>
        </p>
        <p v-else>нет данных</p>
        <p v-if="price" class="text-xs text-ink-2">{{ price.region }}, {{ price.date }}</p>
      </div>
      <div>
        <p class="label">В вашем доме</p>
        <template v-if="line">
          <p>
            <b>{{ formatQuantity(line.purchasedQuantity, line.unit) }}</b>, {{ formatMoney(line.cost) }}
          </p>
          <p class="text-xs text-ink-2">по расчёту {{ formatQuantity(line.netQuantity, line.unit) }}</p>
        </template>
        <p v-else>не используется</p>
      </div>
    </section>
    <section v-if="shopPrices.length" data-testid="shop-prices">
      <h2 class="section-title">Цена в магазине на Кипре</h2>
      <ul class="rows mt-1 border-y border-rule text-sm">
        <li v-for="item in shopPrices" :key="item.url" class="flex flex-wrap justify-between gap-x-4 py-1.5">
          <a :href="item.url" target="_blank" rel="noopener noreferrer" class="underline hover:text-accent">{{
            item.product
          }}</a>
          <span class="text-ink-2"
            ><b class="text-ink">{{ formatMoney(item.amount, 2) }}</b> за {{ item.packLabel }}</span
          >
        </li>
      </ul>
      <p class="mt-1 text-xs text-ink-2">
        {{ SHOP.name }}, {{ SHOP.date }}. Это примеры похожих товаров. Смета считает по учебной цене: у
        подрядчика своя закупка, а цены меняются.
      </p>
    </section>
    <div class="grid gap-6 sm:grid-cols-2">
      <BulletGroup title="Как применять" :items="material.useConditions" />
      <BulletGroup title="Типичные ошибки" :items="material.typicalMistakes" />
      <BulletGroup title="Ограничения" :items="material.limitations" />
      <BulletGroup title="С чем сочетается" :items="material.compatibility" />
      <BulletGroup title="Хранение" :items="material.storage" />
      <section v-if="alternatives.length">
        <h2 class="section-title">Чем можно заменить</h2>
        <ul class="mt-1 grid gap-1.5">
          <li v-for="item in alternatives" :key="item.id">
            <RouterLink :to="`/materials/${item.id}`" class="flex items-center gap-2 hover:text-accent">
              <MaterialSwatch :look="item.look" class="h-6 w-9 flex-none" /> {{ item.name.ru }}
            </RouterLink>
          </li>
        </ul>
      </section>
    </div>
    <section v-if="products.length">
      <h2 class="section-title">Товары и поставщики</h2>
      <ul class="rows mt-1 border-y border-rule text-sm">
        <li v-for="product in products" :key="product.id" class="py-1.5">
          {{ product.name }}: {{ product.suppliers.join(', ') }}
          <span v-if="product.demo" class="tag tag-demo">демо</span>
        </li>
      </ul>
    </section>
    <StageLinks title="Где используется" :ids="stageIds" />
    <section v-if="references.length">
      <h2 class="section-title">Источники</h2>
      <SourceList :references="references" />
    </section>
  </article>
</template>
