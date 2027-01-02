<script setup lang="ts">
import { CloudOff, Layers, Menu, RotateCcw, Save, SlidersHorizontal, Mountain } from '@lucide/vue'
import { computed, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { MODES } from '@/app/router'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import Popover from '@/components/ui/Popover.vue'
import DisplaySettings from './DisplaySettings.vue'
import LayerList from './LayerList.vue'
import SaveMenu from './SaveMenu.vue'
import { SCENARIOS } from '@/environment'
import { formatMoney } from '@/services/format'
import { usePersistenceStore } from '@/stores/persistence'
import { useProjectStore } from '@/stores/project'
import { useUiStore } from '@/stores/ui'

const route = useRoute()
const router = useRouter()
const project = useProjectStore()
const persistence = usePersistenceStore()
const ui = useUiStore()

const conditions = computed(() => {
  const { climate, soil } = project.context.environment
  return `${climate.name.ru} · ${soil.name.ru.toLowerCase()}`
})
const saveLabel = computed(
  () =>
    ({
      loading: 'Загрузка',
      saving: 'Сохранение…',
      saved: 'Сохранено в этом браузере',
      unavailable: 'Не сохраняется: браузер закрыл доступ к хранилищу',
    })[persistence.state],
)
const inWorkspace = computed(() => Boolean(route.meta.workspace))
const hasNavigation = computed(() => inWorkspace.value && route.meta.workspace !== 'compare')

const resetDialog = useTemplateRef<InstanceType<typeof ConfirmDialog>>('resetDialog')
async function resetEverything() {
  await persistence.resetEverything()
  await router.push('/learn')
}
/** Screens without a mode of their own: the test belongs to the lessons, the properties to the materials. */
const PARENT_MODES: Record<string, string> = { test: 'learn', properties: 'materials' }
const openMode = computed(() => {
  const name = String(route.name ?? 'learn')
  return PARENT_MODES[name] ?? name
})
const mobileMode = ref('')
watch(
  () => route.name,
  () => {
    mobileMode.value = openMode.value
    ui.navigationOpen = false
  },
  { immediate: true },
)
</script>

<template>
  <header class="relative z-40 flex h-12 flex-none items-stretch border-b-2 border-ink bg-panel">
    <button
      v-if="hasNavigation"
      type="button"
      class="grid w-11 flex-none place-items-center border-r border-rule desk:hidden"
      :aria-expanded="ui.navigationOpen"
      aria-label="Этапы и параметры"
      @click="ui.navigationOpen = !ui.navigationOpen"
    >
      <Menu :size="19" />
    </button>
    <RouterLink
      to="/learn"
      class="hidden items-center gap-2 border-r border-rule px-3 leading-[15px] font-bold desk:flex"
    >
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor">
        <path d="M4 20V10l8-6 8 6v10" stroke-width="2" />
        <path d="M1 20h22M4 23v-2m16 2v-2M4 22h16" stroke="var(--color-accent)" stroke-width="1.4" />
      </svg>
      <span class="hidden wide:block">Construction<br />Playground</span>
    </RouterLink>

    <nav class="hidden items-stretch desk:flex" aria-label="Режимы">
      <RouterLink
        v-for="mode in MODES"
        :key="mode.name"
        :to="mode.path"
        :data-testid="`mode-${mode.name}`"
        class="mode-link"
        :aria-current="openMode === mode.name ? 'page' : undefined"
      >
        {{ mode.label }}
      </RouterLink>
    </nav>
    <select
      v-model="mobileMode"
      class="min-w-0 flex-1 bg-transparent px-1.5 font-bold max-sm:font-narrow desk:hidden"
      aria-label="Режим"
      @change="router.push(MODES.find((mode) => mode.name === mobileMode)!.path)"
    >
      <option v-for="mode in MODES" :key="mode.name" :value="mode.name">{{ mode.label }}</option>
    </select>

    <div class="ml-auto flex min-w-0 items-stretch">
      <div class="hidden min-w-0 items-center gap-1 border-l border-rule pr-1 pl-3 desk:flex">
        <label class="min-w-0">
          <span class="label block">Условия участка</span>
          <select
            class="-ml-1 w-[172px] cursor-pointer truncate bg-transparent text-sm font-bold"
            data-testid="scenario-select"
            :value="project.scenario?.id ?? 'custom'"
            :title="conditions"
            @change="project.selectScenario(($event.target as HTMLSelectElement).value)"
          >
            <option v-if="!project.scenario" value="custom" disabled>Свои условия</option>
            <option v-for="item in SCENARIOS" :key="item.id" :value="item.id">{{ item.name.ru }}</option>
          </select>
        </label>
      </div>
      <button
        type="button"
        class="grid w-10 flex-none place-items-center border-l border-rule text-ink-2 hover:bg-well desk:border-l-0"
        data-testid="env-open"
        :aria-expanded="ui.environmentOpen"
        aria-label="Климат, грунт и параметры участка"
        title="Климат, грунт и параметры участка"
        @click="ui.environmentOpen = !ui.environmentOpen"
      >
        <Mountain :size="18" />
      </button>
      <RouterLink
        to="/budget"
        class="flex flex-col justify-center border-l border-rule px-2 hover:bg-well sm:px-3"
        title="Открыть смету. Цены демонстрационные"
      >
        <span class="label"><span class="max-sm:hidden">Смета, </span>демо-цены</span>
        <span class="text-sm font-bold whitespace-nowrap max-sm:font-narrow" data-testid="budget-total">{{
          formatMoney(project.estimate.total)
        }}</span>
      </RouterLink>
      <div class="flex items-center gap-0.5 border-l border-rule px-1.5">
        <template v-if="inWorkspace">
          <Popover label="Слои" align="right" width="500px" data-testid="layers-toggle">
            <template #button><Layers :size="18" /></template>
            <LayerList />
          </Popover>
          <Popover label="Настройки отображения" align="right" data-testid="display-toggle">
            <template #button><SlidersHorizontal :size="18" /></template>
            <DisplaySettings />
          </Popover>
        </template>
        <Popover :label="saveLabel" align="right" width="300px" data-testid="save-menu">
          <template #button>
            <CloudOff v-if="persistence.state === 'unavailable'" :size="18" class="text-bad" />
            <Save v-else :size="18" :class="{ 'opacity-50': persistence.state === 'saving' }" />
          </template>
          <template #default="{ close }">
            <SaveMenu :status="saveLabel" @done="close" />
            <button
              type="button"
              class="btn mt-3 w-full"
              data-testid="reset-all"
              @click="(close(), resetDialog?.open())"
            >
              <RotateCcw :size="14" /> Сбросить всё
            </button>
          </template>
        </Popover>
      </div>
    </div>
    <ConfirmDialog
      ref="resetDialog"
      title="Сбросить всё?"
      confirm-label="Сбросить"
      @confirm="resetEverything"
    >
      Прогресс, ответы, параметры дома, условия участка и сохранённые варианты будут удалены из этого
      браузера. Вернуть их нельзя.
    </ConfirmDialog>
  </header>
</template>

<style scoped>
.mode-link {
  display: flex;
  align-items: center;
  padding: 2px 10px 0;
  border-bottom: 3px solid transparent;
  font-size: 13px;
  color: var(--color-ink-2);
}
.mode-link:hover {
  background: var(--color-well);
  color: var(--color-ink);
}
.mode-link[aria-current] {
  border-color: var(--color-accent);
  font-weight: 700;
  color: var(--color-ink);
}
@media (min-width: 960px) and (max-width: 1359px) {
  .mode-link {
    padding-inline: 6px;
    font-family: var(--font-narrow);
    font-size: 14px;
  }
}
</style>
