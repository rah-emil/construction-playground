<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { RoleId } from '@/domain/education'
import { ROLES } from '@/education/roles'
import { useLessonStore } from '@/stores/lesson'
import CaseCard from './CaseCard.vue'
import MistakeCard from './MistakeCard.vue'

const lesson = useLessonStore()
const stage = computed(() => lesson.stage!)
const role = ref<RoleId | ''>('')

const all = computed(() =>
  stage.value.module.substages.map((step, position) => ({
    id: step.id,
    title: `${position + 1}. ${step.title}`,
    items: step.commonMistakes.map((mistake, index) => ({
      mistake,
      note: stage.value.mistakes[step.id]?.[index],
    })),
  })),
)
const roles = computed(() => {
  const notes = all.value.flatMap((step) => step.items.flatMap((item) => item.note ?? []))
  return (Object.keys(ROLES) as RoleId[]).flatMap((id) => {
    const count = notes.filter((note) => note.who.includes(id)).length
    return count || stage.value.cases.some((item) => item.who.includes(id)) ? [{ id, count }] : []
  })
})
const matches = (who: RoleId[] | undefined) => !role.value || who?.includes(role.value)
const steps = computed(() =>
  all.value
    .map((step) => ({ ...step, items: step.items.filter((item) => matches(item.note?.who)) }))
    .filter((step) => step.items.length),
)
const cases = computed(() => stage.value.cases.filter((item) => matches(item.who)))
</script>

<template>
  <div class="grid gap-4" data-testid="mistakes-panel">
    <p class="text-sm text-ink-2">
      Откройте ошибку: там довод, который вы можете услышать, ответ на него и способ проверить, кто прав.
      Доводы и примеры учебные. Реальные случаи стоят отдельно, у каждого есть источник.
    </p>
    <label class="grid gap-1 text-sm">
      <span class="text-ink-3">Кто ошибается</span>
      <select v-model="role" class="field" data-testid="mistakes-role">
        <option value="">Все роли</option>
        <option v-for="item in roles" :key="item.id" :value="item.id">
          {{ ROLES[item.id] }} ({{ item.count }})
        </option>
      </select>
    </label>
    <section v-for="step in steps" :key="step.id">
      <h3 class="section-title">
        <RouterLink :to="`/learn/${stage.manifest.id}/${step.id}`" class="link">{{ step.title }}</RouterLink>
      </h3>
      <ul class="rows">
        <li v-for="item in step.items" :key="item.mistake.mistake"><MistakeCard v-bind="item" /></li>
      </ul>
    </section>
    <section>
      <h3 class="section-title">Реальные случаи</h3>
      <ul v-if="cases.length" class="rows">
        <li v-for="item in cases" :key="item.id"><CaseCard :item="item" /></li>
      </ul>
      <p v-else class="mt-1 text-sm text-ink-2">
        {{
          stage.cases.length
            ? 'Для этой роли случая с открытым источником пока нет.'
            : 'Случая с открытым источником для этого этапа пока нет.'
        }}
      </p>
    </section>
  </div>
</template>
