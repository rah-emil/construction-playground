import { getActivePinia } from 'pinia'
import { createApp, nextTick, type App } from 'vue'
import { afterEach, beforeEach, expect, it } from 'vitest'
import TaskList from '@/components/learn/TaskList.vue'
import type { StageTask } from '@/domain/education'
import { useLessonStore } from '@/stores/lesson'
import { freshPinia, lessonStub } from './helpers'

const option = (id: string, verdict: string) => ({ id, label: id, verdict, explanation: '' })
const TASK = {
  type: 'choice',
  id: 'choice',
  title: '',
  intro: '',
  options: [option('fine', 'acceptable'), option('wrong', 'bad')],
} as unknown as StageTask

let app: App
let host: HTMLElement
beforeEach(() => {
  freshPinia()
  const stub = lessonStub()
  const lesson = useLessonStore()
  lesson.stage = { ...stub, module: { ...stub.module, tasks: [TASK] } }
  lesson.stageId = stub.manifest.id
  host = document.body.appendChild(document.createElement('div'))
  app = createApp(TaskList).use(getActivePinia()!)
  app.mount(host)
})
afterEach(() => {
  app.unmount()
  host.remove()
})

const get = (testId: string) => host.querySelector<HTMLElement>(`[data-testid="${testId}"]`)
async function click(testId: string) {
  get(testId)!.click()
  await nextTick()
}
async function answer(id: string) {
  await click(`task-option-${id}`)
  await click('task-check')
}

it('a failed attempt does not argue with the tick "solved"', async () => {
  await click('task-open-0')
  await answer('wrong')
  expect(get('task-result')!.dataset.tone).toBe('bad')
  expect(get('task-solved-before')).toBeNull()

  await answer('fine')
  expect(get('task-open-0')!.textContent).toContain('решено')
  expect(get('task-solved-before')).toBeNull()

  await answer('wrong')
  expect(get('task-open-0')!.textContent).toContain('решено')
  expect(get('task-solved-before')).not.toBeNull()
})
