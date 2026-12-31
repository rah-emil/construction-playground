<script setup lang="ts">
/** What changed -> which stages -> why -> what to reconsider -> data needed -> specialists. */
import { computed } from 'vue'
import { useProjectStore } from '@/stores/project'
import RuleCard from './RuleCard.vue'

const project = useProjectStore()
const diff = computed(() => project.environmentDiff)
</script>

<template>
  <section v-if="diff" class="border border-ink-2 bg-white" data-testid="env-changes" aria-live="polite">
    <header class="flex items-center justify-between gap-2 border-b border-rule px-3 py-1.5">
      <h3 class="section-title">Что изменилось</h3>
      <button type="button" class="link text-sm" @click="project.acknowledgeChanges()">Понятно</button>
    </header>
    <ul class="px-3 py-2 text-sm leading-[17px]">
      <li v-for="change in diff.changed" :key="change.parameter">
        {{ change.label }}: <span class="text-ink-3">{{ change.from }}</span> → <b>{{ change.to }}</b>
      </li>
    </ul>
    <div v-if="diff.rules.length" class="rows border-t border-rule">
      <RuleCard v-for="rule in diff.rules" :key="rule.id" :rule="rule" class="px-3 py-2" />
    </div>
    <p v-else class="border-t border-rule px-3 py-2 text-sm text-ink-2">
      Новых вопросов к проекту эти изменения не добавили.
    </p>
    <div v-if="diff.cleared.length" class="border-t border-rule px-3 py-2 text-sm">
      <b>Больше не требует внимания:</b>
      {{ diff.cleared.map((rule) => rule.title.toLowerCase()).join('; ') }}.
    </div>
  </section>
</template>
