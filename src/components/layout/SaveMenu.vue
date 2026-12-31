<script setup lang="ts">
import { Trash2 } from '@lucide/vue'
import { ref } from 'vue'
import { formatNumber } from '@/services/format'
import { useProjectStore } from '@/stores/project'

defineProps<{ status: string }>()
const emit = defineEmits<{ done: [] }>()
const project = useProjectStore()
const name = ref('')

function save() {
  project.saveVariant(name.value)
  name.value = ''
}
function open(id: string) {
  project.openVariant(id)
  emit('done')
}
</script>

<template>
  <div>
    <p class="text-sm text-ink-2" data-testid="save-state">{{ status }}</p>
    <h3 class="section-title mt-3">Варианты проекта</h3>
    <form class="mt-1.5 flex gap-1.5" @submit.prevent="save">
      <input
        v-model="name"
        class="field"
        maxlength="60"
        placeholder="Название варианта"
        aria-label="Название варианта"
      />
      <button type="submit" class="btn">Сохранить</button>
    </form>
    <ul v-if="project.saved.length" class="rows mt-2">
      <li v-for="variant in project.saved" :key="variant.id" class="flex items-center gap-2 py-1">
        <button type="button" class="min-w-0 flex-1 text-left hover:text-accent" @click="open(variant.id)">
          <span class="block truncate text-sm font-bold">{{ variant.name }}</span>
          <span class="label">
            {{ formatNumber(variant.params.length, 1) }} × {{ formatNumber(variant.params.width, 1) }} м
          </span>
        </button>
        <button
          type="button"
          class="icon-btn"
          :aria-label="`Удалить «${variant.name}»`"
          title="Удалить"
          @click="project.deleteVariant(variant.id)"
        >
          <Trash2 :size="15" />
        </button>
      </li>
    </ul>
    <p v-else class="mt-1.5 text-xs text-ink-3">
      Сохраните параметры дома и условия участка, чтобы вернуться к ним или сравнить.
    </p>
  </div>
</template>
