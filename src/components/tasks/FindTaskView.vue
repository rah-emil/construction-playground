<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useDraft } from '@/composables/useDraft'
import type { FindTask } from '@/domain/education'
import { matchesTarget } from '@/services/tasks'
import { useLessonStore } from '@/stores/lesson'
import { useSceneStore } from '@/stores/scene'
import TaskResult from './TaskResult.vue'

const props = defineProps<{ task: FindTask }>()
const emit = defineEmits<{ solved: [solved: boolean] }>()
const lesson = useLessonStore()
const scene = useSceneStore()

const { current, found, wrong } = useDraft(`task/${props.task.id}`, () => ({
  current: 0,
  found: false,
  wrong: null as string | null,
}))
const target = computed(() => props.task.targets[current.value]!)
const last = computed(() => current.value === props.task.targets.length - 1)

onMounted(() => {
  scene.pick(null)
  lesson.showTaskView(props.task.id, props.task.view)
})
watch(
  () => scene.lastPick,
  () => {
    const element = scene.selected
    if (!element || found.value) return
    found.value = matchesTarget(element, target.value.match)
    wrong.value = found.value ? null : element.name.ru
    if (found.value && last.value) emit('solved', true)
    if (!found.value) emit('solved', false)
  },
)
function next() {
  current.value++
  found.value = false
  wrong.value = null
  scene.pick(null)
}
function retry() {
  current.value = -1
  next()
}
/** For keyboards and screen readers: the same answer without the canvas. */
const choices = computed(() => {
  const names = new Map<string, string>()
  const { plan } = scene
  for (const element of plan?.elements ?? []) {
    if (!plan!.hiddenLayers.includes(element.layer) && !names.has(element.name.ru)) {
      names.set(element.name.ru, element.id)
    }
  }
  return [...names].sort(([a], [b]) => a.localeCompare(b, 'ru'))
})
</script>

<template>
  <div>
    <p class="border border-ink bg-white px-3 py-2.5">
      <span v-if="task.targets.length > 1" class="label block"
        >{{ current + 1 }} из {{ task.targets.length }}</span
      >
      <b>{{ target.prompt }}</b>
      <span class="mt-0.5 block text-sm text-ink-2">Щёлкните по нужному элементу на модели.</span>
    </p>
    <details v-if="!found" class="mt-2 text-sm">
      <summary class="link">Ответить без мыши</summary>
      <select
        class="field mt-1.5"
        aria-label="Элемент модели"
        @change="scene.pick(($event.target as HTMLSelectElement).value)"
      >
        <option value="">Выберите элемент</option>
        <option v-for="[name, id] in choices" :key="id" :value="id">{{ name }}</option>
      </select>
    </details>
    <TaskResult v-if="found" tone="good" title="Верно" :retry="last" @retry="retry">
      {{ target.explanation }}
      <button v-if="!last" type="button" class="btn btn-main mt-2 flex" data-testid="task-next" @click="next">
        Дальше
      </button>
    </TaskResult>
    <TaskResult v-else-if="wrong" tone="bad" :title="`Это «${wrong}»`">
      Ищем другой элемент. Поверните модель или включите разрез и попробуйте ещё раз.
    </TaskResult>
  </div>
</template>
