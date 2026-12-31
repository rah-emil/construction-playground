<script setup lang="ts">
import { computed } from 'vue'
import { TOOL_OFFERS, TOOL_OFFERS_DATE, TOOL_OFFERS_REGION, type ToolId } from '@/catalog'
import type { ToolOffer } from '@/domain/catalog'

const props = defineProps<{ toolId: string }>()

const KINDS: Record<ToolOffer['kind'], string> = { buy: 'Купить новый', rent: 'Взять в аренду' }
const VAT: Record<ToolOffer['vat'], string> = {
  included: 'с НДС',
  excluded: 'без НДС',
  'not-stated': 'про НДС не сказано',
}
const SIGNS: Record<ToolOffer['currency'], string> = { EUR: '€', GBP: '£', USD: '$' }

/** 228.8 is money, so it reads 228,80; a whole amount stays short. */
const money = (amount: number) =>
  new Intl.NumberFormat('ru-RU', { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2 }).format(amount)

const offers = computed(() => TOOL_OFFERS[props.toolId as ToolId])
const groups = computed(() =>
  (Object.keys(KINDS) as ToolOffer['kind'][])
    .map((kind) => ({ kind, items: offers.value.filter((offer) => offer.kind === kind) }))
    .filter((group) => group.items.length),
)
const local = computed(() => offers.value.some((offer) => offer.region === TOOL_OFFERS_REGION))
</script>

<template>
  <section data-testid="tool-offers">
    <h2 class="section-title">Сколько стоит на Кипре</h2>
    <p v-if="!local" class="mt-1">
      Открытой цены на Кипре не нашли: её нужно запросить у продавца или проката.
      <template v-if="offers.length">Для порядка величины ниже цена из другой страны.</template>
    </p>
    <div v-for="group in groups" :key="group.kind" class="mt-2">
      <h3 class="label">{{ KINDS[group.kind] }}</h3>
      <ul class="rows mt-1 border-y border-rule text-sm">
        <li
          v-for="offer in group.items"
          :key="offer.url + offer.product + offer.per"
          class="flex flex-wrap justify-between gap-x-4 py-1.5"
        >
          <div class="min-w-0 flex-1 basis-64">
            <a
              :href="offer.url"
              target="_blank"
              rel="noopener noreferrer"
              class="underline hover:text-accent"
              >{{ offer.product }}</a
            >
            <span class="block text-xs text-ink-2">
              {{ offer.seller }},
              <b v-if="offer.region !== TOOL_OFFERS_REGION" class="text-warn">{{ offer.region }}, не Кипр</b>
              <template v-else>{{ offer.region }}</template>
              <template v-if="offer.note">. {{ offer.note }}</template>
            </span>
          </div>
          <p class="text-ink-2 sm:text-right">
            <b class="text-ink"
              >{{ money(offer.amount)
              }}<template v-if="offer.amountTo">–{{ money(offer.amountTo) }}</template>
              {{ SIGNS[offer.currency] }}</b
            >
            / {{ offer.per }}
            <span class="block text-xs">{{ VAT[offer.vat] }}</span>
          </p>
        </li>
      </ul>
    </div>
    <p v-if="offers.length" class="mt-1 text-xs text-ink-2">
      Цены со страниц продавцов, {{ TOOL_OFFERS_DATE }}. Это примеры, а не средняя цена по рынку. В смету они
      не входят.
    </p>
  </section>
</template>
