/** Timer behind the play button: calls `next` until it answers false. */
import { onBeforeUnmount, watch, type Ref } from 'vue'

export function usePlayback(playing: Ref<boolean>, next: () => boolean, delay: number) {
  let timer: ReturnType<typeof setInterval> | undefined
  watch(
    playing,
    (on) => {
      clearInterval(timer)
      if (!on) return
      timer = setInterval(() => {
        if (!next()) playing.value = false
      }, delay)
    },
    { immediate: true },
  )
  onBeforeUnmount(() => {
    clearInterval(timer)
    playing.value = false
  })
}
