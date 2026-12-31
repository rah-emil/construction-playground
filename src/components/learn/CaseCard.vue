<script setup lang="ts">
import type { LoadedCase } from '@/domain/education'
import { ROLES } from '@/education/roles'
import SourceList from './SourceList.vue'

defineProps<{ item: LoadedCase }>()
</script>

<template>
  <details class="group py-2 text-sm" data-testid="real-case">
    <summary class="cursor-pointer">
      <b>{{ item.title }}</b>
      <span class="mt-0.5 block text-ink-2">{{ item.place }}, {{ item.year }}</span>
      <span class="mt-1 flex flex-wrap items-center gap-1.5">
        <span v-for="role in item.who" :key="role" class="tag">{{ ROLES[role] }}</span>
        <span class="link ml-auto group-open:hidden">Прочитать</span>
      </span>
    </summary>
    <dl class="mt-2 grid gap-2 border-l-2 border-rule-2 pl-3">
      <div>
        <dt class="font-bold">Что произошло</dt>
        <dd>{{ item.happened }}</dd>
      </div>
      <div>
        <dt class="font-bold text-bad">Причина</dt>
        <dd>{{ item.cause }}</dd>
      </div>
      <div>
        <dt class="font-bold text-good">Что взять себе</dt>
        <dd>{{ item.lesson }}</dd>
      </div>
      <div>
        <dt class="font-bold text-warn">Чего этот случай не доказывает</dt>
        <dd>{{ item.limits }}</dd>
      </div>
      <div>
        <dt class="text-ink-3">Источники случая</dt>
        <dd><SourceList :references="item.references" /></dd>
      </div>
    </dl>
  </details>
</template>
