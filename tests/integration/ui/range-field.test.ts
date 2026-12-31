import { createApp, h, nextTick, ref } from 'vue'
import { expect, it, vi } from 'vitest'
import RangeField from '@/components/ui/RangeField.vue'

it('shows every move at once, but sends one value per frame and the last one on release', async () => {
  const frames: FrameRequestCallback[] = []
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback))
  vi.stubGlobal('cancelAnimationFrame', () => {})
  const value = ref(1)
  const sent: number[] = []
  const host = document.createElement('div')
  const app = createApp(() =>
    h(RangeField, {
      label: 'x',
      unit: '',
      min: 0,
      max: 10,
      step: 1,
      modelValue: value.value,
      'onUpdate:modelValue': (next: number) => {
        sent.push(next)
        value.value = next
      },
    }),
  )
  app.mount(host)
  const input = host.querySelector('input')!
  const move = (to: number, type = 'input') => {
    input.value = String(to)
    input.dispatchEvent(new Event(type))
  }
  move(2)
  move(3)
  move(4)
  await nextTick()
  expect(host.querySelector('output')!.textContent).toBe('4')
  expect(sent).toEqual([])
  expect(frames).toHaveLength(1)
  frames[0]!(0)
  expect(sent).toEqual([4])
  move(5)
  move(5, 'change')
  expect(sent).toEqual([4, 5])
  app.unmount()
  vi.unstubAllGlobals()
})
