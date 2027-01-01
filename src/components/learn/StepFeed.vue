<script setup lang="ts">
/** Everything about one step in the order of reading: theory, the work itself, mistakes, cost. */
import { computed } from 'vue'
import { EQUIPMENT } from '@/catalog'
import { useLessonStore } from '@/stores/lesson'
import CaseCard from './CaseCard.vue'
import FeedSection from './FeedSection.vue'
import MaterialList from './MaterialList.vue'
import MistakeCard from './MistakeCard.vue'
import StepBudget from './StepBudget.vue'
import StepCost from './StepCost.vue'
import StepElements from './StepElements.vue'
import TheoryText from './TheoryText.vue'
import ToolList from './ToolList.vue'

const lesson = useLessonStore()
const step = computed(() => lesson.substage!)
const theory = computed(() => lesson.theory.get(step.value.id))
const equipment = computed(() =>
  step.value.equipment.map((id) => EQUIPMENT.find((item) => item.id === id)?.name.ru ?? id),
)
const cases = computed(() =>
  lesson.stage!.cases.filter((item) => item.steps.includes(`${lesson.stageId}/${step.value.id}`)),
)
</script>

<template>
  <div data-testid="step-panel">
    <h2 class="text-lg font-bold" data-testid="step-title">{{ lesson.stepIndex }}. {{ step.title }}</h2>
    <p class="mt-1">{{ step.purpose }}</p>

    <FeedSection v-if="theory" title="Теория">
      <TheoryText :text="theory" />
    </FeedSection>

    <FeedSection title="Как это делают" short="Работа">
      <div class="grid grid-cols-1 gap-3.5">
        <p v-if="step.visualChange"><b>На сцене.</b> {{ step.visualChange }}</p>
        <section v-if="step.inputs.length">
          <h3 class="section-title">До начала должно быть готово</h3>
          <ul class="bullets">
            <li v-for="item in step.inputs" :key="item">{{ item }}</li>
          </ul>
        </section>
        <StepElements :step="step" />
        <section v-if="step.materials.length" data-testid="step-materials">
          <h3 class="section-title">Материалы</h3>
          <MaterialList :step="step" />
        </section>
        <section v-if="step.tools.length">
          <h3 class="section-title">Инструменты</h3>
          <ToolList :step="step" />
        </section>
        <StepBudget :step="`${lesson.stageId}/${step.id}`" />
        <p v-if="equipment.length"><b>Техника.</b> {{ equipment.join(', ') }}</p>
        <p v-if="step.people.length"><b>Кто делает.</b> {{ step.people.join(', ') }}</p>
        <section v-if="step.doneWhen.length">
          <h3 class="section-title">Готово, когда</h3>
          <ul class="bullets">
            <li v-for="item in step.doneWhen" :key="item">{{ item }}</li>
          </ul>
        </section>
      </div>
    </FeedSection>

    <FeedSection v-if="step.commonMistakes.length || cases.length" title="Кто здесь ошибается" short="Ошибки">
      <ul v-if="step.commonMistakes.length" class="rows -mt-2" data-testid="step-mistakes">
        <li v-for="(item, index) in step.commonMistakes" :key="item.mistake">
          <MistakeCard :mistake="item" :note="lesson.stage!.mistakes[step.id]?.[index]" />
        </li>
      </ul>
      <section v-if="cases.length" class="mt-3">
        <h3 class="section-title">Реальные случаи</h3>
        <ul class="rows">
          <li v-for="item in cases" :key="item.id"><CaseCard :item="item" /></li>
        </ul>
      </section>
    </FeedSection>

    <StepCost :step="step" />
  </div>
</template>
