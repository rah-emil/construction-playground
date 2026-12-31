<script setup lang="ts">
import {
  Expand,
  Footprints,
  Maximize2,
  Minimize2,
  PanelLeft,
  PanelRight,
  RotateCcw,
  Ruler,
  ScanEye,
  Scissors,
} from '@lucide/vue'
import { computed } from 'vue'
import { formatNumber } from '@/services/format'
import { useSceneStore } from '@/stores/scene'
import { useUiStore } from '@/stores/ui'

const scene = useSceneStore()
const ui = useUiStore()

const VIEWS = [
  { preset: 'iso', label: 'Изометрия', short: 'Изо' },
  { preset: 'top', label: 'Вид сверху', short: 'Верх' },
  { preset: 'front', label: 'Вид спереди', short: 'Перед' },
  { preset: 'side', label: 'Вид сбоку', short: 'Бок' },
] as const

const sectionOn = computed(() => Boolean(scene.plan?.section))
const hint = computed(() => {
  if (scene.tool === 'measure') {
    return scene.measurement
      ? `Расстояние ${formatNumber(scene.measurement.distance, 2)} м`
      : 'Укажите две точки на модели'
  }
  if (scene.tool === 'walk') return 'Ходьба: W A S D или стрелки, поворот — перетаскиванием'
  return null
})

function toggleSection() {
  const { params } = scene.plan!.context.model
  scene.user.section = sectionOn.value ? null : { axis: 'z', position: params.width / 2 }
}
function toggleTool(tool: 'walk' | 'measure') {
  scene.measurement = null
  scene.tool = scene.tool === tool ? 'orbit' : tool
  // Walking leaves the camera inside the house.
  if (tool === 'walk' && scene.tool === 'orbit') scene.lookFrom('iso')
}
</script>

<template>
  <div
    data-chrome
    class="tools absolute top-2 left-2 flex flex-col border border-rule-2 bg-white"
    role="toolbar"
    aria-label="Виды и инструменты"
  >
    <button
      v-for="view in VIEWS"
      :key="view.preset"
      type="button"
      class="icon-btn view-btn"
      :aria-label="view.label"
      :title="view.label"
      @click="scene.lookFrom(view.preset)"
    >
      {{ view.short }}
    </button>
    <button
      type="button"
      class="icon-btn"
      aria-label="Вид урока"
      title="Вид урока"
      @click="scene.lookFrom(scene.request?.view.camera ?? 'iso')"
    >
      <RotateCcw :size="17" />
    </button>
    <hr class="mx-1.5 border-rule" />
    <button
      type="button"
      class="icon-btn"
      aria-label="Разрез"
      title="Разрез"
      data-testid="section-toggle"
      :aria-pressed="sectionOn"
      @click="toggleSection"
    >
      <Scissors :size="17" />
    </button>
    <button
      type="button"
      class="icon-btn max-desk:hidden"
      aria-label="Разнести элементы"
      title="Разнести элементы"
      :aria-pressed="(scene.plan?.explode ?? 0) > 0"
      @click="scene.user.explode = (scene.plan?.explode ?? 0) > 0 ? 0 : 0.6"
    >
      <Expand :size="17" />
    </button>
    <button
      type="button"
      class="icon-btn"
      aria-label="Коммуникации сквозь стены"
      title="Коммуникации сквозь стены"
      :aria-pressed="scene.xray"
      @click="scene.xray = !scene.xray"
    >
      <ScanEye :size="17" />
    </button>
    <button
      type="button"
      class="icon-btn"
      aria-label="Измерить расстояние"
      title="Измерить расстояние"
      :aria-pressed="scene.tool === 'measure'"
      @click="toggleTool('measure')"
    >
      <Ruler :size="17" />
    </button>
    <button
      type="button"
      class="icon-btn max-desk:hidden"
      aria-label="Пройти внутри"
      title="Пройти внутри"
      :aria-pressed="scene.tool === 'walk'"
      @click="toggleTool('walk')"
    >
      <Footprints :size="17" />
    </button>
  </div>

  <div data-chrome class="panel-toggles absolute top-2 right-2 flex border border-rule-2 bg-white">
    <button
      type="button"
      class="icon-btn max-desk:hidden"
      :aria-label="ui.leftOpen ? 'Скрыть левую панель' : 'Показать левую панель'"
      title="Левая панель"
      :aria-pressed="ui.leftOpen && !ui.maximised"
      @click="((ui.leftOpen = ui.maximised || !ui.leftOpen), (ui.maximised = false))"
    >
      <PanelLeft :size="17" />
    </button>
    <button
      type="button"
      class="icon-btn max-desk:hidden"
      :aria-label="ui.rightOpen ? 'Скрыть правую панель' : 'Показать правую панель'"
      title="Правая панель"
      :aria-pressed="ui.rightOpen && !ui.maximised"
      @click="((ui.rightOpen = ui.maximised || !ui.rightOpen), (ui.maximised = false))"
    >
      <PanelRight :size="17" />
    </button>
    <button
      type="button"
      class="icon-btn"
      :aria-label="ui.maximised ? 'Вернуть панели' : 'Сцена на весь экран'"
      :title="ui.maximised ? 'Вернуть панели' : 'Сцена на весь экран'"
      :aria-pressed="ui.maximised"
      @click="ui.maximised = !ui.maximised"
    >
      <Minimize2 v-if="ui.maximised" :size="17" />
      <Maximize2 v-else :size="17" />
    </button>
  </div>

  <p
    v-if="hint"
    data-chrome
    class="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 border border-ink bg-ink px-3 py-1 text-sm text-white"
    role="status"
  >
    {{ hint }}
  </p>
</template>

<style scoped>
.tools .icon-btn {
  width: 38px;
}
.view-btn {
  height: 24px;
  font-family: var(--font-narrow);
  font-size: 13px;
}
/* Open panels are the normal state: no need to shout about it. */
.panel-toggles .icon-btn[aria-pressed='true'] {
  background: transparent;
  color: var(--color-ink);
}
.panel-toggles .icon-btn[aria-pressed='false'] {
  color: var(--color-rule-2);
}
.panel-toggles .icon-btn:last-child {
  color: var(--color-ink);
}
</style>
