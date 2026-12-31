<script setup lang="ts">
import { ArrowDown, ArrowUp, GripVertical } from '@lucide/vue'
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { useDraft } from '@/composables/useDraft'
import type { OrderTask } from '@/domain/education'
import { checkOrder, moveItem, shuffle } from '@/services/tasks'
import TaskResult from './TaskResult.vue'

const props = defineProps<{ task: OrderTask }>()
const emit = defineEmits<{ solved: [solved: boolean] }>()

const deal = (number: number) =>
  shuffle(
    props.task.items.map((item) => item.id),
    `${props.task.id}-${number}`,
  )
const { attempt, order, result } = useDraft(`task/${props.task.id}`, () => ({
  attempt: 0,
  order: deal(0),
  result: null as ReturnType<typeof checkOrder> | null,
}))
const dragged = ref<number | null>(null)
const list = useTemplateRef('list')
const items = computed(() => order.value.map((id) => props.task.items.find((item) => item.id === id)!))

async function move(from: number, to: number, focus?: 'up' | 'down') {
  if (to < 0 || to >= order.value.length) return
  order.value = moveItem(order.value, from, to)
  result.value = null
  if (!focus) return
  // Keep the focus on the moved row; at the edge its button is disabled, take the other one.
  await nextTick()
  const row = list.value?.children[to]
  const button = row?.querySelector<HTMLButtonElement>(`[data-move="${focus}"]:not(:disabled)`)
  ;(button ?? row?.querySelector<HTMLButtonElement>('button:not(:disabled)'))?.focus()
}
function onDragOver(index: number) {
  if (dragged.value === null || dragged.value === index) return
  void move(dragged.value, index)
  dragged.value = index
}
function check() {
  result.value = checkOrder(props.task, order.value)
  emit('solved', result.value.solved)
}
function retry() {
  order.value = deal(++attempt.value)
  result.value = null
}
</script>

<template>
  <div>
    <ol ref="list" class="grid gap-1">
      <li
        v-for="(item, index) in items"
        :key="item.id"
        draggable="true"
        class="border bg-white"
        :class="[
          result ? (result.correct[index] ? 'border-good' : 'border-bad') : 'border-rule-2',
          { 'opacity-50': dragged === index },
        ]"
        :data-testid="`order-item-${item.id}`"
        @dragstart="dragged = index"
        @dragover.prevent="onDragOver(index)"
        @drop.prevent
        @dragend="dragged = null"
      >
        <div class="flex items-center gap-2 pl-1">
          <GripVertical :size="15" class="flex-none cursor-grab text-ink-3" aria-hidden="true" />
          <span class="w-4 flex-none text-right text-sm text-ink-3">{{ index + 1 }}</span>
          <span class="flex-1 py-1.5 text-sm leading-[17px]">{{ item.label }}</span>
          <button
            type="button"
            class="icon-btn"
            data-move="up"
            :disabled="index === 0"
            :aria-label="`Выше: ${item.label}`"
            @click="move(index, index - 1, 'up')"
          >
            <ArrowUp :size="16" />
          </button>
          <button
            type="button"
            class="icon-btn"
            data-move="down"
            :disabled="index === items.length - 1"
            :aria-label="`Ниже: ${item.label}`"
            @click="move(index, index + 1, 'down')"
          >
            <ArrowDown :size="16" />
          </button>
        </div>
        <p v-if="result?.solved" class="border-t border-rule px-2.5 py-1.5 text-sm text-ink-2">
          {{ item.why }}
        </p>
      </li>
    </ol>
    <button v-if="!result" type="button" class="btn btn-main mt-3" data-testid="task-check" @click="check">
      Проверить порядок
    </button>
    <TaskResult v-else-if="result.solved" tone="good" title="Порядок верный" retry @retry="retry">
      Пояснения открыты под каждым пунктом.
    </TaskResult>
    <TaskResult
      v-else
      tone="bad"
      :title="`На своих местах ${result.correct.filter(Boolean).length} из ${task.items.length}`"
      retry
      @retry="retry"
    >
      <template v-for="(item, index) in items" :key="item.id">
        <p v-if="!result.correct[index]" class="mt-1">
          <b>{{ item.label }}.</b> {{ item.why }}
        </p>
      </template>
      <p class="mt-1.5">Переставьте отмеченные пункты и проверьте снова или начните заново.</p>
    </TaskResult>
  </div>
</template>
