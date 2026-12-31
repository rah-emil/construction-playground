<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { TOOL_BUDGET, type ToolId } from '@/catalog'
import { useUiStore } from '@/stores/ui'
import BudgetText from './BudgetText.vue'

const props = defineProps<{ toolId: string }>()

const ui = useUiStore()
const budget = computed(() => TOOL_BUDGET[props.toolId as ToolId])
</script>

<template>
  <div class="grid gap-2" data-testid="budget-note">
    <dl class="grid gap-2">
      <div>
        <dt class="font-bold">У кого это обычно есть</dt>
        <dd><BudgetText :value="budget.owner" /></dd>
      </div>
      <div>
        <dt class="font-bold text-good">
          {{ budget.verdict === 'never' ? 'На чём тут всё же можно сэкономить' : 'Как выйти дешевле' }}
        </dt>
        <dd>
          <ul class="bullets">
            <li v-for="(item, index) in budget.cheaper" :key="index"><BudgetText :value="item" /></li>
          </ul>
        </dd>
      </div>
      <div>
        <dt class="font-bold text-warn">Чем рискуете</dt>
        <dd><BudgetText :value="budget.risk" /></dd>
      </div>
      <div v-if="budget.limit">
        <dt class="font-bold text-bad">Где остановиться</dt>
        <dd><BudgetText :value="budget.limit" /></dd>
      </div>
      <div v-if="budget.mistakes">
        <dt class="text-ink-3">Разобрано в уроках, раздел «Кто здесь ошибается»</dt>
        <dd>
          <ul class="bullets">
            <li v-for="item in budget.mistakes" :key="item.step + item.mistake">
              <RouterLink :to="`/learn/${item.step}`" class="link" @click="ui.openTab('step')">{{
                item.mistake
              }}</RouterLink>
            </li>
          </ul>
        </dd>
      </div>
    </dl>
    <p class="text-xs text-ink-2">
      Ссылка в скобках подтверждает факт, рядом с которым стоит. Всё остальное — обычная практика стройки, без
      ссылки на документ.
    </p>
  </div>
</template>
