import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import { BLOCKS, STAGES } from '@/education'
import { useLearningStore } from '@/stores/learning'
import { useLessonStore } from '@/stores/lesson'
import { useUiStore } from '@/stores/ui'

export type WorkspaceMode = 'learn' | 'explore' | 'playground' | 'compare'
declare module 'vue-router' {
  interface RouteMeta {
    /** The route keeps the shared 3D scene on screen and fills the panels around it. */
    workspace?: WorkspaceMode
    title: string
  }
}

export const MODES = [
  { name: 'learn', label: 'Обучение', path: '/learn' },
  { name: 'explore', label: 'Готовый дом', path: '/explore' },
  { name: 'playground', label: 'Эксперименты', path: '/playground' },
  { name: 'compare', label: 'Сравнение', path: '/compare' },
  { name: 'materials', label: 'Материалы', path: '/materials' },
  { name: 'tools', label: 'Инструменты', path: '/tools' },
  { name: 'budget', label: 'Смета', path: '/budget' },
  { name: 'glossary', label: 'Словарь', path: '/glossary' },
] as const

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/learn' },
  {
    path: '/learn/:stageId?/:substageId?',
    name: 'learn',
    meta: { workspace: 'learn', title: 'Обучение' },
    components: {
      left: () => import('@/components/learn/StageNav.vue'),
      right: () => import('@/components/learn/LessonPanel.vue'),
      bottom: () => import('@/components/learn/StepTimeline.vue'),
    },
  },
  {
    path: '/test/:block/:page(questions|result)?',
    name: 'test',
    meta: { workspace: 'learn', title: 'Тест части' },
    components: {
      left: () => import('@/components/learn/StageNav.vue'),
      right: () => import('@/components/part-test/PartTestPanel.vue'),
    },
    props: {
      left: (route) => ({ test: route.params.block }),
      right: (route) => ({ block: route.params.block, page: route.params.page || null }),
    },
  },
  {
    path: '/explore',
    name: 'explore',
    meta: { workspace: 'explore', title: 'Готовый дом' },
    components: {
      left: () => import('@/components/explore/OperationList.vue'),
      right: () => import('@/components/explore/ExplorePanel.vue'),
      bottom: () => import('@/components/explore/ConstructionTimeline.vue'),
    },
  },
  {
    path: '/playground',
    name: 'playground',
    meta: { workspace: 'playground', title: 'Эксперименты' },
    components: {
      left: () => import('@/components/playground/ParameterPanel.vue'),
      right: () => import('@/components/playground/ExperimentPanel.vue'),
      bottom: () => import('@/components/playground/MetricStrip.vue'),
    },
  },
  {
    path: '/compare',
    name: 'compare',
    meta: { workspace: 'compare', title: 'Сравнение' },
    components: {
      second: () => import('@/components/compare/CompareViewport.vue'),
      bottom: () => import('@/components/compare/ComparePanel.vue'),
    },
  },
  {
    path: '/materials/:id?',
    name: 'materials',
    meta: { title: 'Материалы' },
    component: () => import('@/views/MaterialsView.vue'),
  },
  {
    path: '/properties/:id?',
    name: 'properties',
    meta: { title: 'Свойства материалов' },
    component: () => import('@/views/PropertiesView.vue'),
  },
  {
    path: '/tools/:id?',
    name: 'tools',
    meta: { title: 'Инструменты' },
    component: () => import('@/views/ToolsView.vue'),
  },
  {
    path: '/budget',
    name: 'budget',
    meta: { title: 'Смета' },
    component: () => import('@/views/BudgetView.vue'),
  },
  {
    path: '/glossary/:term?',
    name: 'glossary',
    meta: { title: 'Словарь' },
    component: () => import('@/views/GlossaryView.vue'),
  },
  { path: '/:rest(.*)*', redirect: '/learn' },
]

export const router = createRouter({ history: createWebHashHistory(), routes })

const NOT_LOADED =
  'Экран не загрузился. Проверьте связь и попробуйте ещё раз или обновите страницу, прогресс сохранён.'

router.beforeEach((to) => {
  if (to.name === 'test')
    return BLOCKS.some((block) => block.id === to.params.block) || { name: 'learn', replace: true }
  if (to.name !== 'learn') return true
  if (STAGES.some((stage) => stage.id === to.params.stageId)) return true
  // No stage or an unknown one: continue where the learner stopped.
  const last = useLearningStore().lastPlace
  const known = last && STAGES.some((stage) => stage.id === last.stageId) ? last : null
  const params = known
    ? { stageId: known.stageId, substageId: known.substageId ?? '' }
    : { stageId: STAGES[0]!.id, substageId: '' }
  return { name: 'learn', params, replace: true }
})

router.afterEach((to) => {
  const title = to.name === 'test' ? `${to.meta.title} ${String(to.params.block)}` : to.meta.title
  document.title = `${title} — Construction Playground`
  const lesson = useLessonStore()
  const ui = useUiStore()
  // Also for a link to the page that is already open: it lies under the card.
  ui.elementOpen = false
  if (ui.notice === NOT_LOADED) ui.notice = null
  // The test is only in this panel: a hidden one would leave nothing to answer.
  if (to.name === 'test') {
    ui.rightOpen = true
    ui.maximised = false
  }
  if (to.name === 'learn') {
    const stage = STAGES.find((item) => item.id === to.params.stageId)!
    const substageId = (to.params.substageId as string) || null
    void lesson.open(stage.id, substageId).then(() => {
      // The lesson has no such step: show the overview under its own address.
      const unknown = substageId && lesson.stage?.manifest.id === stage.id && !lesson.substageId
      if (unknown && router.currentRoute.value.fullPath === to.fullPath)
        void router.replace({ name: 'learn', params: { stageId: stage.id, substageId: '' } })
    })
  } else lesson.leave()
})

/** Screens are separate chunks: without this a click on a link does nothing when one of them cannot be loaded. */
router.onError((error) => {
  console.error(error)
  useUiStore().notice ??= NOT_LOADED
})
