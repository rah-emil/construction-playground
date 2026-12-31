<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { EnvironmentRule } from '@/domain/environment'
import { REFERENCES, getStage } from '@/education'
import { RULE_REFERENCES } from '@/environment'
import { plural, stageNumber } from '@/services/format'

const props = defineProps<{ rule: EnvironmentRule; hideStages?: boolean }>()
const SEVERITY = {
  info: { label: 'учесть', style: 'text-blue' },
  attention: { label: 'внимание', style: 'text-warn' },
  critical: { label: 'важно', style: 'text-bad' },
}
const stages = computed(() => props.rule.stageIds.flatMap((id) => getStage(id) ?? []))
const sources = computed(() =>
  (RULE_REFERENCES[props.rule.id] ?? []).flatMap((id) => REFERENCES.get(id) ?? []),
)
</script>

<template>
  <details>
    <summary class="flex list-none items-start gap-2 text-sm">
      <span class="flex-1">
        <b>{{ rule.title }}</b>
        <span v-if="!hideStages && stages.length" class="label block"
          >{{ plural(stages.length, 'этап', 'этапы', 'этапы') }}
          {{ stages.map((stage) => stageNumber(stage.id)).join(', ') }}</span
        >
      </span>
      <span class="tag" :class="SEVERITY[rule.severity].style">{{ SEVERITY[rule.severity].label }}</span>
    </summary>
    <div class="mt-1.5 grid gap-1.5 text-sm">
      <p>{{ rule.why }}</p>
      <div>
        <h4 class="label">Что пересмотреть</h4>
        <ul class="bullets text-sm!">
          <li v-for="item in rule.reconsider" :key="item">{{ item }}</li>
        </ul>
      </div>
      <p><span class="label">Нужны данные:</span> {{ rule.dataNeeded.join('; ') }}</p>
      <p><span class="label">Специалисты:</span> {{ rule.specialists.join(', ') }}</p>
      <p v-if="!hideStages && stages.length" class="flex flex-wrap gap-x-3 gap-y-0.5">
        <span class="label self-center">Этапы:</span>
        <RouterLink v-for="stage in stages" :key="stage.id" :to="`/learn/${stage.id}`" class="link">
          {{ stageNumber(stage.id) }} {{ stage.title }}
        </RouterLink>
      </p>
      <p v-if="sources.length" class="flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
        <span class="label self-center">Источники:</span>
        <a
          v-for="source in sources"
          :key="source.id"
          :href="source.url"
          target="_blank"
          rel="noopener noreferrer"
          class="link"
          >{{ source.title }}</a
        >
      </p>
    </div>
  </details>
</template>
