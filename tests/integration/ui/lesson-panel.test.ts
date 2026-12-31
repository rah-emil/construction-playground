import { createApp, nextTick, type App } from 'vue'
import { getActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { router } from '@/app/router'
import LessonPanel from '@/components/learn/LessonPanel.vue'
import type {
  CalculationTask,
  ChoiceTask,
  MistakeNote,
  RoleId,
  SortTask,
  StageTask,
} from '@/domain/education'
import { useLessonStore } from '@/stores/lesson'
import { usePersistenceStore } from '@/stores/persistence'
import { LESSON_TABS, useUiStore, type LessonTab } from '@/stores/ui'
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

describe('mistakes', () => {
  const note = (who: RoleId, unless?: string): MistakeNote => ({
    mistake: `Ошибка ${who}`,
    who: [who],
    says: 'Довод собеседника',
    why: 'Почему неверно',
    right: 'Как верно',
    check: 'Как проверить',
    unless,
  })

  beforeEach(() => {
    const lesson = useLessonStore()
    const stage = lesson.stage!
    lesson.substageId = 'one'
    const notes = [note('concrete', 'Исключение из правила'), note('owner')]
    lesson.stage = {
      ...stage,
      module: {
        ...stage.module,
        substages: stage.module.substages.map((step, index) => ({
          ...step,
          commonMistakes: notes.slice(index, index + 1).map(({ mistake }) => ({ mistake, consequence: '' })),
        })),
      },
      mistakes: { one: notes.slice(0, 1), two: notes.slice(1) },
    }
  })
  const cards = () => [...host.querySelectorAll('[data-testid="mistake"]')].map((card) => card.textContent)

  it('show the argument, the answer and the exception', async () => {
    await show('mistakes')
    expect(cards()).toHaveLength(2)
    for (const text of [
      'Бетон',
      'Довод собеседника',
      'Почему неверно',
      'Как верно',
      'Как проверить',
      'Исключение',
    ])
      expect(cards()[0]).toContain(text)
    expect(cards()[1]).not.toContain('Когда собеседник может быть прав')
  })

  it('are filtered by the role', async () => {
    await show('mistakes')
    const role = get<HTMLSelectElement>('mistakes-role')
    role.value = 'owner'
    role.dispatchEvent(new Event('change'))
    await nextTick()
    expect(cards()).toHaveLength(1)
    expect(cards()[0]).toContain('Ошибка owner')
  })

  it('of the current step stand in its tab', async () => {
    await show('step')
    expect(cards()).toHaveLength(1)
    expect(cards()[0]).toContain('Ошибка concrete')
  })
})

it('moves between the two rows of tabs with the vertical arrows', async () => {
  const ui = useUiStore()
  await show('theory')
  const press = async (key: string) => {
    get(`tab-${ui.tab}`).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
    await nextTick()
  }
  await press('ArrowDown')
  expect(ui.tab).toBe(LESSON_TABS[6]!.id)
  await press('ArrowUp')
  expect(ui.tab).toBe('theory')
})
