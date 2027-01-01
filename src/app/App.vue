<script setup lang="ts">
import { computed, defineAsyncComponent, onErrorCaptured, ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import TopBar from '@/components/layout/TopBar.vue'
import SceneViewport from '@/components/scene/SceneViewport.vue'
import { useUiStore } from '@/stores/ui'

const EnvironmentPanel = defineAsyncComponent(() => import('@/components/environment/EnvironmentPanel.vue'))

const route = useRoute()
const ui = useUiStore()
const mode = computed(() => route.meta.workspace)
const compare = computed(() => mode.value === 'compare')
/** The scene is created on the first visit of a workspace and then lives until the page is closed. */
const sceneStarted = ref(false)
const showLeft = computed(() => !compare.value && !ui.maximised && ui.leftOpen)
const showRight = computed(() => !compare.value && !ui.maximised && ui.rightOpen)
watch(mode, (value) => value && (sceneStarted.value = true), { immediate: true })

onErrorCaptured((error) => {
  console.error(error)
  ui.notice = 'Часть экрана не открылась. Обновите страницу, прогресс сохранён.'
})
</script>

<template>
  <div class="flex h-dvh flex-col" data-testid="app-ready">
    <TopBar />
    <p
      v-if="ui.notice"
      role="alert"
      class="flex items-center justify-between gap-4 border-b border-warn bg-warn-soft px-4 py-2 text-sm"
    >
      {{ ui.notice }}
      <button type="button" class="link" @click="ui.notice = null">Закрыть</button>
    </p>

    <main
      v-if="sceneStarted"
      v-show="mode"
      class="workspace min-h-0 flex-1"
      :class="{ compare, maximised: ui.maximised }"
      :data-left="showLeft"
      :data-right="showRight"
    >
      <aside
        v-if="!compare"
        v-show="showLeft || ui.navigationOpen"
        class="area-left"
        :class="{ 'as-sheet': ui.navigationOpen }"
        aria-label="Навигация и параметры"
      >
        <RouterView name="left" />
      </aside>
      <SceneViewport class="area-scene" />
      <RouterView v-slot="{ Component }" name="second">
        <component :is="Component" v-if="Component" class="area-second" />
      </RouterView>
      <RouterView v-slot="{ Component }" name="bottom">
        <section v-if="Component" class="area-bottom" aria-label="Последовательность и показатели">
          <component :is="Component" />
        </section>
      </RouterView>
      <aside v-if="!compare" v-show="showRight" class="area-right" aria-label="Содержание">
        <RouterView name="right" />
      </aside>
    </main>

    <main v-if="!mode" class="min-h-0 flex-1 overflow-y-auto bg-panel">
      <RouterView />
    </main>
    <EnvironmentPanel v-if="ui.environmentOpen" />
  </div>
</template>

<style scoped>
.workspace {
  display: grid;
  grid-template: 'left scene right' minmax(0, 1fr) 'left bottom right' auto / 0 minmax(0, 1fr) 0;
  background: var(--color-sheet);
}
.workspace[data-left='true'] {
  grid-template-columns: 268px minmax(0, 1fr) 0;
}
.workspace[data-right='true'] {
  grid-template-columns: 0 minmax(0, 1fr) 412px;
}
.workspace[data-left='true'][data-right='true'] {
  grid-template-columns: 268px minmax(0, 1fr) 412px;
}
.area-left {
  grid-area: left;
  min-height: 0;
  overflow: hidden;
  border-right: 1px solid var(--color-rule-2);
  background: var(--color-panel);
}
.area-scene {
  grid-area: scene;
  min-height: 0;
  min-width: 0;
}
.area-bottom {
  grid-area: bottom;
  min-width: 0;
  min-height: 0;
  border-top: 1px solid var(--color-rule-2);
  background: var(--color-panel);
}
.area-right {
  grid-area: right;
  min-height: 0;
  overflow: hidden;
  border-left: 1px solid var(--color-rule-2);
  background: var(--color-panel);
}
.workspace.compare {
  grid-template: 'scene second' minmax(0, 46fr) 'bottom bottom' minmax(0, 54fr) / minmax(0, 1fr) minmax(
      0,
      1fr
    );
}
.compare .area-second {
  grid-area: second;
  border-left: 1px solid var(--color-rule-2);
}
.compare .area-bottom {
  overflow: auto;
}

@media (max-width: 959px) {
  .workspace,
  .workspace[data-left],
  .workspace[data-left][data-right] {
    grid-template: 'scene' 38dvh 'bottom' auto 'right' minmax(0, 1fr) / minmax(0, 1fr);
  }
  .workspace.maximised[data-left][data-right] {
    grid-template: 'scene' minmax(0, 1fr) 'bottom' auto / minmax(0, 1fr);
  }
  .workspace.compare[data-left][data-right] {
    grid-template: 'scene second' 32dvh 'bottom bottom' minmax(0, 1fr) / minmax(0, 1fr) minmax(0, 1fr);
  }
  .area-right {
    border-left: 0;
    border-top: 1px solid var(--color-rule-2);
  }
  .area-left {
    display: none;
  }
  .area-left.as-sheet {
    display: block !important;
    position: fixed;
    inset: 48px 0 0;
    z-index: 30;
    border-right: 0;
  }
}
</style>
