import { createApp, nextTick, type App } from 'vue'
import { getActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { router } from '@/app/router'
import LessonPanel from '@/components/learn/LessonPanel.vue'
import type { CalculationTask, ChoiceTask, SortTask, StageTask } from '@/domain/education'
import { useLessonStore } from '@/stores/lesson'
import { usePersistenceStore } from '@/stores/persistence'
import { useUiStore, type LessonTab } from '@/stores/ui'
import { freshPinia, lessonStub, ORDER_TASK } from './helpers'

const question = (id: string) => ({
  id,
  question: id,
  options: ['1', '2'],
  correct: 1,
  explanations: ['нет', 'да'],
})
const TASKS: StageTask[] = [
  ORDER_TASK,
  {
    type: 'calculation',
    id: 'calculation',
    title: '',
    intro: '',
    givens: () => [],
    answer: () => ({ value: 5, tolerance: 0.1, unit: 'м' }),
  } as unknown as CalculationTask,
  {
    type: 'choice',
    id: 'choice',
    title: '',
    intro: '',
    situation: '',
    options: [
      { id: 'a', label: 'a', verdict: 'good', consequence: 'Верно, потому что' },
      { id: 'b', label: 'b', verdict: 'bad', consequence: '' },
    ],
  } as unknown as ChoiceTask,
  {
    type: 'sort',
    id: 'sort',
    title: '',
    intro: '',
    buckets: [
      { id: '1', label: '1' },
      { id: '2', label: '2' },
    ],
    items: [
      { id: 'x', label: 'x', bucketId: '1', why: '' },
      { id: 'y', label: 'y', bucketId: '2', why: '' },
    ],
  } as SortTask,
]

let app: App
let host: HTMLElement

beforeEach(async () => {
  freshPinia()
  const stub = lessonStub()
  const lesson = useLessonStore()
  lesson.stage = { ...stub, quiz: [question('p'), question('q')], module: { ...stub.module, tasks: TASKS } }
  lesson.stageId = '17-foundation'
  host = document.body.appendChild(document.createElement('div'))
  app = createApp(LessonPanel).use(getActivePinia()!).use(router)
  app.mount(host)
})
afterEach(() => {
  app.unmount()
  host.remove()
})

const get = <T extends HTMLElement>(testId: string) => host.querySelector<T>(`[data-testid="${testId}"]`)!
async function show(tab: LessonTab) {
  useUiStore().tab = tab
  await nextTick()
}
async function showTask(position: number) {
  await show('task')
  host.querySelectorAll<HTMLElement>('[aria-label="Задания этапа"] button')[position]!.click()
  await nextTick()
}

describe('unfinished answers', () => {
  it('of a quiz survive a change of the tab', async () => {
    await show('quiz')
    get('quiz-option-0-0').click()
    await show('theory')
    await show('quiz')
    expect(get('quiz-option-0-0').dataset.state).toBe('wrong')
    expect(get('quiz-option-1-0').dataset.state).toBe('open')
  })

  it('of tasks survive a change of the tab and of the task', async () => {
    await showTask(0)
    const order = () => host.querySelector('ol, ul')!.textContent
    host.querySelector<HTMLElement>('[data-move="down"]:not(:disabled)')!.click()
    await nextTick()
    const moved = order()
    await showTask(1)
    const input = () => host.querySelector<HTMLInputElement>('#lesson-body input')!
    input().value = '4,2'
    input().dispatchEvent(new Event('input'))
    await showTask(2)
    get('task-option-a').click()
    await nextTick()
    get('task-check').click()

    await show('theory')
    await show('task')
    expect(get('task-result')).not.toBeNull()
    await showTask(1)
    expect(input().value).toBe('4,2')
    await showTask(0)
    expect(order()).toBe(moved)
  })

  it('disappear with a reset, also from an open tab', async () => {
    await show('quiz')
    get('quiz-option-0-0').click()
    await nextTick()
    await usePersistenceStore().resetEverything()
    await show('quiz')
    expect(get('quiz-option-0-0').dataset.state).toBe('open')
  })
})

it('moves between the tabs with Home and End', async () => {
  const ui = useUiStore()
  const press = async (key: string) => {
    get(`tab-${ui.tab}`).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
    await nextTick()
  }
  await press('End')
  expect(ui.tab).toBe('sources')
  await press('Home')
  expect(ui.tab).toBe('theory')
})
