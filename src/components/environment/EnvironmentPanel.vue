<script setup lang="ts">
import { X } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import OriginTag from '@/components/ui/OriginTag.vue'
import type { EnvironmentParameter, SoilType } from '@/domain/environment'
import {
  CLIMATES,
  CLIMATE_PARAMETERS,
  SCENARIOS,
  SITE_PARAMETERS,
  SOILS,
  climateParameterOrigin,
  explainAdjustments,
  formatParameter,
  type ClimateParameter,
} from '@/environment'
import { formatNumber } from '@/services/format'
import { useProjectStore } from '@/stores/project'
import { useUiStore } from '@/stores/ui'
import EnvironmentChanges from './EnvironmentChanges.vue'
import ParameterFields from './ParameterFields.vue'
import MonthlyClimate from './MonthlyClimate.vue'
import SoilSection from './SoilSection.vue'

const project = useProjectStore()
const ui = useUiStore()
const heading = useTemplateRef('heading')
const panel = useTemplateRef('panel')

const environment = computed(() => project.context.environment)
const soil = computed(() => environment.value.soil)
const climate = computed(() => environment.value.climate)
const adjustments = computed(() => explainAdjustments(environment.value, project.params))
const cm = (metres: number) => `${formatNumber(metres * 100, 0)} см`
const climateFacts = computed(() =>
  (Object.keys(CLIMATE_PARAMETERS) as ClimateParameter[]).map((parameter) => ({
    parameter,
    label: CLIMATE_PARAMETERS[parameter].label,
    value: formatParameter(environment.value, parameter),
    origin: climateParameterOrigin(climate.value, parameter),
  })),
)
const soilNotes = computed(() => [
  { title: 'Важные свойства', items: soil.value.keyProperties },
  { title: 'Риски', items: soil.value.risks },
  { title: 'Какие исследования могут понадобиться', items: soil.value.investigations },
  { title: 'Какие решения обычно рассматривают', items: soil.value.usualOptions },
])

const setSite = (parameter: EnvironmentParameter, value: number | string) =>
  project.setSite(parameter as never, value as never)
const setClimateValue = (parameter: EnvironmentParameter, value: number | string) =>
  project.setClimateValue({ [parameter]: value })

const close = () => (ui.environmentOpen = false)
const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close()
onMounted(() => {
  heading.value?.focus()
  document.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKey)
  // Whatever closed the panel: the focus must not fall to the start of the page.
  if (panel.value?.contains(document.activeElement))
    document.querySelector<HTMLElement>('[data-testid="env-open"]')?.focus()
})
</script>

<template>
  <aside
    ref="panel"
    class="fixed top-12 bottom-0 left-0 z-30 flex w-[min(460px,100vw)] flex-col border-r border-ink-2 bg-panel shadow-[6px_0_18px_rgb(22_29_33/0.14)]"
    aria-label="Условия участка"
    data-testid="env-panel"
  >
    <header class="flex flex-none items-center justify-between border-b border-rule py-2 pr-2 pl-4">
      <h2 ref="heading" tabindex="-1" class="text-lg font-bold outline-none">Условия участка</h2>
      <button type="button" class="icon-btn" aria-label="Закрыть" @click="close"><X :size="18" /></button>
    </header>
    <div class="min-h-0 flex-1 overflow-y-auto px-4 pb-8">
      <label class="mt-3 block">
        <span class="label">Готовый сценарий</span>
        <select
          class="field"
          :value="project.scenario?.id ?? 'custom'"
          @change="project.selectScenario(($event.target as HTMLSelectElement).value)"
        >
          <option v-if="!project.scenario" value="custom" disabled>Свои условия</option>
          <option v-for="item in SCENARIOS" :key="item.id" :value="item.id">{{ item.name.ru }}</option>
        </select>
      </label>
      <p v-if="project.scenario" class="mt-1.5 text-sm text-ink-2">
        {{ project.scenario.description }} <OriginTag :origin="project.scenario.origin" />
      </p>

      <EnvironmentChanges class="mt-4" />

      <section class="mt-5">
        <h3 class="section-title">Климат</h3>
        <select
          class="field mt-1"
          data-testid="climate-select"
          aria-label="Климат"
          :value="climate.id"
          @change="project.setClimate(($event.target as HTMLSelectElement).value)"
        >
          <option v-for="item in CLIMATES" :key="item.id" :value="item.id">{{ item.name.ru }}</option>
        </select>
        <p class="mt-1.5 text-sm text-ink-2">
          {{ climate.description }} <OriginTag :origin="climate.origin" />
        </p>
        <MonthlyClimate class="mt-2" :climate="climate" />
        <dl class="rows mt-2 text-sm">
          <div v-for="fact in climateFacts" :key="fact.parameter" class="flex justify-between gap-2 py-0.5">
            <dt class="text-ink-2">{{ fact.label }}</dt>
            <dd>
              {{ fact.value }}
              <span
                class="ml-1 inline-block w-3 text-center"
                :class="fact.origin.kind === 'verified' ? 'text-good' : 'text-warn'"
                :title="fact.origin.note"
                >{{ fact.origin.kind === 'verified' ? '✓' : '≈' }}</span
              >
            </dd>
          </div>
        </dl>
        <details class="mt-2 border-y border-rule py-1.5">
          <summary class="text-sm font-bold">Изменить отдельные параметры климата</summary>
          <ParameterFields
            class="mt-2"
            :definitions="CLIMATE_PARAMETERS"
            :environment="environment"
            @change="setClimateValue"
          />
        </details>
        <p class="mt-1 text-xs text-ink-3">
          <span class="text-good">✓</span> из проверенного источника, <span class="text-warn">≈</span> учебное
          значение. {{ climate.origin.note }}
        </p>
      </section>

      <section class="mt-6">
        <h3 class="section-title">Грунт</h3>
        <select
          class="field mt-1"
          data-testid="soil-select"
          aria-label="Грунт"
          :value="soil.id"
          @change="project.setSoil(($event.target as HTMLSelectElement).value as SoilType)"
        >
          <option v-for="item in SOILS" :key="item.id" :value="item.id">{{ item.name.ru }}</option>
        </select>
        <p class="mt-1.5 text-sm">{{ soil.what }} <OriginTag :origin="soil.origin" /></p>
        <SoilSection class="mt-2" :soil="soil" :site="environment.site" :frost-depth="climate.frostDepth" />
        <details class="mt-2 border-y border-rule py-1.5">
          <summary class="text-sm font-bold">Подробнее о грунте</summary>
          <p class="mt-2 text-sm"><b>Как выглядит.</b> {{ soil.appearance }}</p>
          <p class="mt-1.5 text-sm"><b>Как образуется.</b> {{ soil.formation }}</p>
          <p class="mt-1.5 text-sm"><b>Вода.</b> {{ soil.waterInteraction }}</p>
          <div v-for="note in soilNotes" :key="note.title" class="mt-2">
            <h4 class="text-sm font-bold">{{ note.title }}</h4>
            <ul class="bullets text-sm!">
              <li v-for="item in note.items" :key="item">{{ item }}</li>
            </ul>
          </div>
        </details>
        <p class="mt-2 text-sm text-ink-2">{{ soil.whyNotFinal }}</p>
      </section>

      <section class="mt-6">
        <h3 class="section-title">Участок</h3>
        <ParameterFields
          class="mt-2"
          :definitions="SITE_PARAMETERS"
          :environment="environment"
          @change="setSite"
        />
      </section>

      <section v-if="adjustments.changes.length" class="mt-6" data-testid="env-model-changes">
        <h3 class="section-title">Что условия меняют в учебной модели</h3>
        <ul class="rows mt-1 text-sm">
          <li v-for="note in adjustments.changes" :key="note.effect" class="py-1.5">
            <b>{{ note.effect }}.</b> {{ note.reason }}
          </li>
        </ul>
      </section>

      <section class="mt-6" data-testid="env-insulation">
        <h3 class="section-title">Хватает ли утеплителя</h3>
        <ul class="rows mt-1 text-sm">
          <li v-for="item in adjustments.insulation" :key="item.part" class="py-1.5">
            <b>{{ item.part === 'wall' ? 'Стены' : 'Крыша' }}: сейчас {{ cm(item.current) }}.</b>
            Для этого климата учебный ориентир — от {{ cm(item.recommended) }}:
            <span :class="item.enough ? 'text-good' : 'text-bad'">{{
              item.enough ? 'достаточно' : `не хватает ${cm(item.recommended - item.current)}`
            }}</span>.
          </li>
          <li v-for="note in adjustments.insulationReasons" :key="note.effect" class="py-1.5 text-ink-2">
            {{ note.reason }}
          </li>
        </ul>
        <p class="mt-1 text-xs text-ink-3">
          Климат сам не меняет толщину утеплителя: её задаёте вы в параметрах дома в «Экспериментах».
        </p>
      </section>
    </div>
  </aside>
</template>
