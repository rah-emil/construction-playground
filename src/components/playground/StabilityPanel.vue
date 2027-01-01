<script setup lang="ts">
/** Rigid-body demonstration with its own small scene. Physics is downloaded only when this panel opens. */
import { onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef } from 'vue'
import RangeField from '@/components/ui/RangeField.vue'
import ZoomControl from '@/components/scene/ZoomControl.vue'
import { loadStabilityDemo, type StabilityDemo, type StabilityVariant } from '@/engine'
import { formatNumber } from '@/services/format'

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const demo = shallowRef<StabilityDemo | null>(null)
const error = ref<string | null>(null)
const variant = ref<StabilityVariant>('loose')
const strength = ref(40)
const result = ref<{ fallen: boolean; tiltDeg: number } | null>(null)
let alive = true

const VARIANTS: { id: StabilityVariant; label: string; text: string }[] = [
  {
    id: 'loose',
    label: 'Отдельная стена',
    text: 'Высокая тонкая стена стоит только на своей ширине. Толчок быстро выводит её вес за край опоры.',
  },
  {
    id: 'tied',
    label: 'С поперечными стенами',
    text: 'Поперечные стены держат её с двух концов: чтобы упасть, надо сдвинуть всю коробку.',
  },
  {
    id: 'low-wide',
    label: 'Низкая и широкая',
    text: 'Центр тяжести ниже, опора шире. Чтобы опрокинуть такую стену, нужен намного больший наклон.',
  },
]

async function start() {
  error.value = null
  try {
    const Demo = await loadStabilityDemo()
    const created = await Demo.create(canvas.value!)
    if (!alive) return created.dispose()
    created.onSettled((settled) => (result.value = settled))
    demo.value = created
    created.setVariant(variant.value)
  } catch (reason) {
    console.error(reason)
    error.value = 'Физическая модель не запустилась. Для неё нужны WebGL и WebAssembly.'
  }
}
function choose(id: StabilityVariant) {
  variant.value = id
  result.value = null
  demo.value?.setVariant(id)
}
function push() {
  result.value = null
  demo.value?.push(strength.value)
}
function reset() {
  result.value = null
  demo.value?.reset()
}
onMounted(start)
onBeforeUnmount(() => {
  alive = false
  demo.value?.dispose()
})
</script>

<template>
  <article class="grid gap-3" data-testid="stability">
    <div>
      <h2 class="text-lg font-bold">Почему стену нужно связывать</h2>
      <p class="mt-0.5">Толкните стену и сравните, что её удерживает.</p>
    </div>
    <div class="flex flex-wrap gap-1">
      <button
        v-for="item in VARIANTS"
        :key="item.id"
        type="button"
        class="btn"
        :class="{ 'border-ink! bg-ink! text-white!': item.id === variant }"
        :aria-pressed="item.id === variant"
        @click="choose(item.id)"
      >
        {{ item.label }}
      </button>
    </div>
    <div class="relative h-60 border border-rule-2 bg-sheet">
      <canvas ref="canvas" class="block size-full touch-none" aria-label="Физическая модель стены" />
      <p
        v-if="error"
        class="absolute inset-0 grid place-content-center justify-items-center gap-2 p-4 text-center"
      >
        {{ error }} <button type="button" class="btn" @click="start">Повторить</button>
      </p>
      <p v-else-if="!demo" class="absolute inset-0 grid place-items-center text-ink-2" role="status">
        Загружается физика…
      </p>
      <ZoomControl v-else @zoom="demo.zoom($event)" />
    </div>
    <RangeField v-model="strength" label="Сила толчка" unit="%" :min="5" :max="100" :step="5" />
    <div class="flex gap-2">
      <button type="button" class="btn btn-main" data-testid="stability-push" :disabled="!demo" @click="push">
        Толкнуть
      </button>
      <button type="button" class="btn" :disabled="!demo" @click="reset">Поставить заново</button>
    </div>
    <p v-if="result" role="status" data-testid="stability-result" class="font-bold">
      {{ result.fallen ? 'Стена упала' : `Устояла, наклон ${formatNumber(result.tiltDeg, 1)}°` }}
    </p>
    <p>{{ VARIANTS.find((item) => item.id === variant)!.text }}</p>
    <p class="border-t border-rule pt-2 text-sm text-ink-2">
      <b>Границы примера.</b> Жёсткие тела без трещин и раствора. Модель показывает принцип, но не говорит,
      устоит ли настоящая стена: это рассчитывает инженер.
    </p>
  </article>
</template>
