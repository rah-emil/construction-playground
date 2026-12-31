<script setup lang="ts">
import { computed } from 'vue'
import type { BudgetText } from '@/domain/catalog'
import { REFERENCES } from '@/education'

const props = defineProps<{ value: BudgetText }>()

const text = computed(() => (typeof props.value === 'string' ? props.value : props.value.text))
const sources = computed(() =>
  typeof props.value === 'string' ? [] : props.value.referenceIds.flatMap((id) => REFERENCES.get(id) ?? []),
)
</script>

<template>
  <span
    >{{ text
    }}<template v-for="source in sources" :key="source.id"
      >{{ ' '
      }}<a
        :href="source.url"
        :title="source.title"
        target="_blank"
        rel="noopener noreferrer"
        class="link text-xs"
        data-testid="budget-source"
        >[{{ source.publisher }}]</a
      ></template
    ></span
  >
</template>
