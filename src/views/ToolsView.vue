<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import BudgetTag from '@/components/catalog/BudgetTag.vue'
import BulletGroup from '@/components/catalog/BulletGroup.vue'
import CatalogLayout from '@/components/catalog/CatalogLayout.vue'
import CatalogPhoto from '@/components/catalog/CatalogPhoto.vue'
import StageLinks from '@/components/catalog/StageLinks.vue'
import ToolBudgetNote from '@/components/catalog/ToolBudgetNote.vue'
import ToolIcon from '@/components/catalog/ToolIcon.vue'
import ToolOffers from '@/components/catalog/ToolOffers.vue'
import { TOOLS, TOOL_BUDGET, TOOL_PHOTOS, TOOL_TYPES, getTool, type ToolId } from '@/catalog'
import type { Tool } from '@/domain/catalog'
import { matchesSearch } from '@/services/search'
import { photoUrl } from '@/services/catalogPhotos'
import { toolStages } from '@/services/toolStages'

const route = useRoute()
const search = ref('')
const type = ref<Tool['type'] | ''>('')
const id = computed(() => (route.params.id as string) || null)
const tool = computed(() => (id.value ? getTool(id.value) : TOOLS[0]))
const photo = computed(() => (tool.value ? TOOL_PHOTOS[tool.value.id as ToolId] : undefined))

const groups = computed(() => {
  const found = TOOLS.filter(
    (item) =>
      (!type.value || item.type === type.value) &&
      matchesSearch(search.value, item.name.ru, item.name.en, item.purpose),
  )
  return (Object.entries(TOOL_TYPES) as [Tool['type'], string][])
    .map(([key, title]) => ({ key, title, items: found.filter((item) => item.type === key) }))
    .filter((group) => group.items.length)
})
/** Which lessons use a tool is written in the lessons themselves, so they are read in the background. */
const stages = ref<Map<string, string[]>>(new Map())
void toolStages().then((map) => (stages.value = map))
</script>

<template>
  <CatalogLayout back="/tools" back-label="Все инструменты" :opened="id">
    <template #filters>
      <h1 class="text-lg font-bold">
        Инструменты и техника <span class="font-normal text-ink-3">{{ TOOLS.length }}</span>
      </h1>
      <div class="mt-2 grid grid-cols-2 gap-2">
        <input
          v-model="search"
          type="search"
          class="field"
          placeholder="Нивелир, drill…"
          aria-label="Поиск инструмента"
          data-testid="tool-search"
        />
        <select v-model="type" class="field" aria-label="Вид инструмента">
          <option value="">Все виды</option>
          <option v-for="(label, key) in TOOL_TYPES" :key="key" :value="key">{{ label }}</option>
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
          :to="`/tools/${item.id}`"
          class="flex items-center gap-3 border-b border-rule px-4 py-1.5 hover:bg-well"
          :class="{ 'bg-white font-bold': item.id === tool?.id }"
          :aria-current="item.id === tool?.id ? 'page' : undefined"
        >
          <img
            v-if="TOOL_PHOTOS[item.id as ToolId]"
            :src="photoUrl(TOOL_PHOTOS[item.id as ToolId]!, 'small')"
            alt=""
            width="48"
            height="48"
            loading="lazy"
            class="size-12 flex-none border border-rule object-cover"
          />
          <span v-else class="grid size-12 flex-none place-items-center text-ink-2">
            <ToolIcon :name="item.icon" />
          </span>
          <span class="min-w-0 leading-[17px]">
            {{ item.name.ru }} <span class="label block truncate">{{ item.name.en }}</span>
          </span>
        </RouterLink>
      </section>
      <p v-if="!groups.length" class="px-4 py-6 text-ink-2">Ничего не нашлось. Измените запрос или вид.</p>
    </template>
    <template #card>
      <article v-if="tool" :key="tool.id" class="grid gap-6" data-testid="tool-card">
        <header class="flex flex-wrap gap-5">
          <CatalogPhoto v-if="photo" :photo="photo" class="w-full sm:w-[400px]" />
          <span v-else class="grid size-24 flex-none place-items-center border border-rule-2 bg-panel">
            <ToolIcon :name="tool.icon" :size="52" />
          </span>
          <div class="min-w-0 flex-1 basis-60">
            <p class="label">{{ TOOL_TYPES[tool.type] }}</p>
            <h1 class="text-xl font-bold">{{ tool.name.ru }}</h1>
            <p class="text-ink-3">{{ tool.name.en }}</p>
            <p class="text-md mt-3">{{ tool.purpose }}</p>
          </div>
        </header>
        <ToolOffers :tool-id="tool.id" />
        <section data-testid="tool-budget">
          <h2 class="section-title mb-1">
            Если бюджет тесный
            <BudgetTag :verdict="TOOL_BUDGET[tool.id as ToolId].verdict" class="ml-1" />
          </h2>
          <ToolBudgetNote :tool-id="tool.id" />
        </section>
        <div class="grid gap-6 sm:grid-cols-2">
          <section>
            <h2 class="section-title">Как выглядит</h2>
            <p>{{ tool.appearance }}</p>
          </section>
          <section>
            <h2 class="section-title">Как работает</h2>
            <p>{{ tool.principle }}</p>
          </section>
          <BulletGroup title="Разновидности" :items="tool.varieties" />
          <BulletGroup title="Риски" :items="tool.risks" />
        </div>
        <p
          class="border px-3 py-2"
          :class="tool.needsTrainedOperator ? 'border-warn bg-warn-soft' : 'border-rule-2'"
        >
          <b>{{
            tool.needsTrainedOperator ? 'Нужен подготовленный специалист.' : 'Можно работать самому.'
          }}</b>
          {{ tool.operatorNote }}
        </p>
        <StageLinks title="На каких этапах применяют" :ids="stages.get(tool.id) ?? []" />
      </article>
      <p v-else>Такого инструмента в каталоге нет.</p>
    </template>
  </CatalogLayout>
</template>
