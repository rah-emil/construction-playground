<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import type { BlockId } from '@/domain/education'
import { BLOCKS, STAGES } from '@/education'
import { formatNumber, stageNumber } from '@/services/format'
import { OVERVIEW, SUMMARY } from '@/services/lessonText'
import { useLearningStore, type StageState } from '@/stores/learning'
import { useLessonStore } from '@/stores/lesson'
import { useProjectStore } from '@/stores/project'
import { useUiStore } from '@/stores/ui'

const lesson = useLessonStore()
const learning = useLearningStore()
const project = useProjectStore()
const ui = useUiStore()
const list = useTemplateRef('list')

const STATE_LABELS: Record<StageState, string> = {
  new: 'не начат',
  started: 'в работе',
  done: 'пройден',
  skipped: 'пропущен',
}
const closed = ref(new Set<BlockId>())
const blocks = computed(() =>
  BLOCKS.map((block) => {
    const stages = STAGES.filter((stage) => stage.block === block.id)
    const done = stages.filter((stage) => ['done', 'skipped'].includes(learning.stateOf(stage.id))).length
    return { ...block, stages, done }
  }).filter((block) => block.stages.length > 0),
)
const percent = computed(() => learning.overall * 100)
const ticked = computed(() => new Set(lesson.stageId ? learning.recordOf(lesson.stageId).steps : []))

function toggle(id: BlockId) {
  const next = new Set(closed.value)
  if (!next.delete(id)) next.add(id)
  closed.value = next
}
async function revealCurrent() {
  await nextTick()
  // The steps with their ticks first, then the open one: a long stage may not fit as a whole.
  list.value?.querySelector('[data-current-stage]')?.scrollIntoView({ block: 'nearest' })
  list.value?.querySelector('[data-current-step]')?.scrollIntoView({ block: 'nearest' })
}
watch(() => lesson.stepKey, revealCurrent)
watch(
  () => [lesson.stageId, lesson.status],
  () => {
    const block = lesson.manifest?.block
    if (block && closed.value.has(block)) toggle(block)
    void revealCurrent()
  },
)
onMounted(revealCurrent)
</script>

<template>
  <div class="flex h-full flex-col">
    <header class="flex-none border-b border-rule px-3 py-2">
      <div class="flex items-baseline justify-between gap-2">
        <span class="font-bold">Дом под Лимасолом</span>
        <span class="label whitespace-nowrap">
          {{ formatNumber(project.params.length, 1) }} × {{ formatNumber(project.params.width, 1) }} м
        </span>
      </div>
      <div class="mt-1.5 flex items-center gap-2 text-xs text-ink-2">
        <div
          class="h-1.5 flex-1 border border-ink-3 bg-white"
          role="progressbar"
          aria-label="Пройдено"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="Math.round(percent)"
        >
          <div class="h-full bg-good" :style="{ width: `${percent}%` }" />
        </div>
        <span data-testid="progress-value">{{ formatNumber(percent, percent < 10 ? 1 : 0) }} %</span>
        <span>{{ learning.doneCount }} из {{ STAGES.length }}</span>
      </div>
    </header>

    <nav ref="list" class="min-h-0 flex-1 overflow-y-auto pb-6" aria-label="Этапы">
      <section v-for="block in blocks" :key="block.id">
        <button
          type="button"
          class="sticky top-0 z-10 flex w-full items-center gap-2 border-b border-rule bg-well px-3 py-1 text-left"
          :aria-expanded="!closed.has(block.id)"
          @click="toggle(block.id)"
        >
          <span class="w-4 text-center font-bold text-ink-3">{{ block.id }}</span>
          <span class="flex-1 text-sm font-bold">{{ block.title }}</span>
          <span class="label">{{ block.done }}/{{ block.stages.length }}</span>
          <ChevronDown :size="14" class="text-ink-3" :class="{ '-rotate-90': closed.has(block.id) }" />
        </button>
        <ol v-if="!closed.has(block.id)">
          <li
            v-for="stage in block.stages"
            :key="stage.id"
            class="scroll-mt-8"
            :data-current-stage="stage.id === lesson.stageId || undefined"
          >
            <RouterLink
              :to="`/learn/${stage.id}`"
              class="flex items-center gap-2 py-1 pr-2 pl-2.5 text-sm leading-[17px] hover:bg-well"
              :class="{ 'bg-white font-bold': stage.id === lesson.stageId }"
              :data-testid="`stage-link-${stage.id}`"
              :aria-current="stage.id === lesson.stageId ? 'page' : undefined"
              @click="ui.navigationOpen = false"
            >
              <span
                class="bubble"
                :data-state="learning.stateOf(stage.id)"
                :data-current="stage.id === lesson.stageId"
                >{{ stageNumber(stage.id) }}</span
              >
              <span class="min-w-0 flex-1">{{ stage.title }}</span>
              <span class="sr-only">, {{ STATE_LABELS[learning.stateOf(stage.id)] }}</span>
            </RouterLink>
            <ol
              v-if="stage.id === lesson.stageId && lesson.steps.length > 1"
              class="ml-[21px] border-l border-rule-2 bg-white pb-1"
            >
              <li
                v-for="(step, index) in lesson.steps"
                :key="step.id ?? OVERVIEW"
                class="flex scroll-mt-8 items-start"
                :data-current-step="index === lesson.stepIndex || undefined"
              >
                <RouterLink
                  :to="`/learn/${stage.id}${step.id ? `/${step.id}` : ''}`"
                  class="flex min-w-0 flex-1 items-baseline gap-2 py-1 pl-3 text-xs hover:text-accent"
                  :class="index === lesson.stepIndex ? 'font-bold text-accent' : 'text-ink-2'"
                  :aria-current="index === lesson.stepIndex ? 'step' : undefined"
                  @click="ui.navigationOpen = false"
                >
                  <span class="w-3 flex-none text-right text-ink-3">{{
                    step.id && step.id !== SUMMARY ? index : ''
                  }}</span>
                  <span class="flex-1">{{ step.title }}</span>
                </RouterLink>
                <label class="flex-none cursor-pointer py-[5px] pr-3 pl-2" title="Отметить пройденным">
                  <input
                    type="checkbox"
                    class="block size-3.5 cursor-pointer accent-good"
                    :checked="ticked.has(step.id ?? OVERVIEW)"
                    :aria-label="`Пройдено: ${step.title}`"
                    :data-testid="`tick-${step.id ?? OVERVIEW}`"
                    @change="
                      learning.tickStep(
                        stage.id,
                        step.id ?? OVERVIEW,
                        ($event.target as HTMLInputElement).checked,
                      )
                    "
                  />
                </label>
              </li>
            </ol>
          </li>
        </ol>
      </section>
    </nav>
  </div>
</template>
