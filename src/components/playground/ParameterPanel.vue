<script setup lang="ts">
import { useProjectStore } from '@/stores/project'
import HouseParamsForm from './HouseParamsForm.vue'

const project = useProjectStore()
</script>

<template>
  <div class="flex h-full flex-col">
    <header class="flex flex-none items-center justify-between border-b border-rule px-3 py-1.5">
      <h2 class="font-bold">Параметры дома</h2>
      <button type="button" class="btn" data-testid="params-reset" @click="project.resetParams()">
        Исходные
      </button>
    </header>
    <HouseParamsForm
      class="min-h-0 flex-1 overflow-y-auto pb-6"
      :params="project.params"
      @change="project.setParams"
    />
  </div>
</template>
