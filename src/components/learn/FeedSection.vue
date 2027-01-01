<script lang="ts">
import type { InjectionKey } from 'vue'

export interface FeedPart {
  title: string
  element: HTMLElement
}
/** The lesson panel builds its contents line from the sections that are on the page. */
export const FEED: InjectionKey<{ add: (part: FeedPart) => void; remove: (part: FeedPart) => void }> =
  Symbol('feed')
</script>

<script setup lang="ts">
/** One numbered part of a lesson page. */
import { inject, onBeforeUnmount, onMounted, useTemplateRef } from 'vue'

/** `short` is for the contents line, where the full title does not fit. */
const props = defineProps<{ title: string; short?: string }>()

const feed = inject(FEED, null)
const section = useTemplateRef('section')
let part: FeedPart | null = null

onMounted(() => {
  part = { title: props.short ?? props.title, element: section.value! }
  feed?.add(part)
})
onBeforeUnmount(() => part && feed?.remove(part))
</script>

<template>
  <section ref="section" class="feed-section" data-feed-section>
    <h2 class="feed-title" tabindex="-1">{{ title }}</h2>
    <slot />
  </section>
</template>

<style scoped>
.feed-section {
  counter-increment: feed;
  margin-top: 22px;
}
.feed-title {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 8px;
  padding-top: 7px;
  border-top: 2px solid var(--color-ink);
  font-size: 16px;
  line-height: 22px;
  font-weight: 700;
}
.feed-title::before {
  content: counter(feed);
  font-family: var(--font-narrow);
  color: var(--color-accent);
}
</style>
