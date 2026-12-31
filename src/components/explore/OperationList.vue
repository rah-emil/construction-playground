<script setup lang="ts">
import { computed, nextTick, onMounted, useTemplateRef, watch } from 'vue'
import { OPERATIONS } from '@/construction/operations'
import { getStage } from '@/education'
import { stageNumber } from '@/services/format'
import { LAST_POSITION, useExploreStore } from '@/stores/explore'
import { useUiStore } from '@/stores/ui'

const explore = useExploreStore()
const ui = useUiStore()
const list = useTemplateRef('list')

/** Works of different stages alternate on a real site: a stage may appear in several groups. */
const groups = computed(() => {
  const result: { key: number; stageId: string; items: { title: string; position: number }[] }[] = []
  OPERATIONS.forEach((operation, index) => {
    let group = result.at(-1)
    if (group?.stageId !== operation.stageId) {
      group = { key: index, stageId: operation.stageId, items: [] }
      result.push(group)
    }
    group!.items.push({ title: operation.title, position: index + 1 })
  })
  return result
})
function go(position: number) {
  explore.playing = false
  explore.position = position
  ui.navigationOpen = false
}
async function reveal() {
  await nextTick()
  list.value?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
}
watch(() => explore.position, reveal)
onMounted(reveal)
</script>

<template>
  <div class="flex h-full flex-col">
    <header class="flex-none border-b border-rule px-3 py-2">
      <h2 class="font-bold">Ход строительства</h2>
      <p class="text-xs text-ink-2">{{ OPERATIONS.length }} операций в порядке работ на площадке</p>
    </header>
    <div ref="list" class="min-h-0 flex-1 overflow-y-auto pb-6">
      <button
        type="button"
        class="operation"
        :aria-current="explore.position === 0 || undefined"
        @click="go(0)"
      >
        Пустой участок
      </button>
      <section v-for="group in groups" :key="group.key">
        <h3 class="flex items-center gap-2 border-y border-rule bg-well px-2.5 py-1 text-sm font-bold">
          <span class="bubble size-5! text-xs!">{{ stageNumber(group.stageId) }}</span>
          {{ getStage(group.stageId)?.title }}
        </h3>
        <button
          v-for="item in group.items"
          :key="item.position"
          type="button"
          class="operation"
          :class="{ 'text-ink-3!': item.position > explore.position }"
          :aria-current="item.position === explore.position || undefined"
          @click="go(item.position)"
        >
          {{ item.title }}
        </button>
      </section>
      <button
        type="button"
        class="operation border-t border-rule"
        :aria-current="explore.position === LAST_POSITION || undefined"
        @click="go(LAST_POSITION)"
      >
        Готовый дом
      </button>
    </div>
  </div>
</template>

<style scoped>
.operation {
  display: block;
  width: 100%;
  padding: 3px 10px 3px 38px;
  font-size: 13px;
  line-height: 17px;
  text-align: left;
  color: var(--color-ink);
}
.operation:hover {
  background: var(--color-well);
}
.operation[aria-current] {
  background: var(--color-white);
  box-shadow: inset 4px 0 0 var(--color-accent);
  font-weight: 700;
}
</style>
