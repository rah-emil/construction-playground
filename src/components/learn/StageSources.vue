<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { STAGE_STATUS_LABELS } from '@/services/format'
import { useLearningStore } from '@/stores/learning'
import { useLessonStore } from '@/stores/lesson'
import SourceList from './SourceList.vue'

const lesson = useLessonStore()
const learning = useLearningStore()
const dialog = useTemplateRef<InstanceType<typeof ConfirmDialog>>('dialog')

const manifest = computed(() => lesson.stage!.manifest)
const progress = computed(() => [
  { title: 'Уже сделано', items: manifest.value.progress.done },
  { title: 'Что упрощено', items: manifest.value.progress.simplifications },
  { title: 'Требует исследования', items: manifest.value.progress.needsResearch },
  { title: 'Что дальше', items: manifest.value.progress.next },
])
const skipped = computed(() => learning.stateOf(manifest.value.id) === 'skipped')
</script>

<template>
  <div class="grid gap-5">
    <section>
      <SourceList v-if="lesson.stage!.references.length" :references="lesson.stage!.references" numbered />
      <p v-else class="mt-1 text-sm text-ink-2">Для этого этапа источники ещё не добавлены.</p>
    </section>
    <section>
      <h3 class="section-title">
        Проработка этапа: {{ STAGE_STATUS_LABELS[manifest.status].toLowerCase() }}
      </h3>
      <template v-for="group in progress" :key="group.title">
        <template v-if="group.items.length">
          <h4 class="mt-2 text-sm font-bold">{{ group.title }}</h4>
          <ul class="bullets text-sm!">
            <li v-for="item in group.items" :key="item">{{ item }}</li>
          </ul>
        </template>
      </template>
      <p
        v-for="review in manifest.progress.reviews"
        :key="review.date + review.by"
        class="mt-2 text-sm text-ink-2"
      >
        Проверка {{ review.date }}, {{ review.by }}: {{ review.scope }}
      </p>
      <p v-if="!manifest.progress.reviews.length" class="mt-2 text-sm text-ink-2">
        Независимой проверки этого этапа ещё не было.
      </p>
    </section>
    <section class="flex flex-wrap gap-2 border-t border-rule pt-3">
      <button type="button" class="btn" @click="learning.toggleSkipped(manifest.id)">
        {{ skipped ? 'Вернуть в программу' : 'Пропустить этап' }}
      </button>
      <button type="button" class="btn" data-testid="reset-stage" @click="dialog?.open()">
        Сбросить этап
      </button>
    </section>
    <ConfirmDialog
      ref="dialog"
      title="Сбросить этот этап?"
      confirm-label="Сбросить"
      @confirm="lesson.resetStage()"
    >
      Отметки о пройденных шагах, решения заданий и ответы на вопросы этого этапа будут стёрты.
    </ConfirmDialog>
  </div>
</template>
