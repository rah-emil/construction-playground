import { createApp, nextTick, type App } from 'vue'
import { getActivePinia } from 'pinia'
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { router } from '@/app/router'
import LessonPanel from '@/components/learn/LessonPanel.vue'
import type { Reference } from '@/domain/common'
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
import { useLearningStore } from '@/stores/learning'
import { useUiStore } from '@/stores/ui'
import { readingPlaces } from '@/components/learn/readingPlaces'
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

const SOURCE = {
  id: 'src-1',
  title: 'Название источника',
  publisher: 'Издатель',
  url: 'https://example.com',
  region: 'CY',
  access: 'open',
  checkedAt: '2026-01-01',
  supports: [],
} as unknown as Reference
const THEORY = `Введение про арматуру.

<!-- step: one -->

Теория первого шага. [[ref:src-1]]

<!-- step: summary -->

Итог этапа.`

let app: App
let host: HTMLElement

// The first app that uses the router starts at its address. Done here, or it opens a real lesson in the middle of a test.
beforeAll(async () => {
  freshPinia()
  await router.push('/learn/17-foundation')
})
beforeEach(async () => {
  freshPinia()
  readingPlaces.clear()
  const stub = lessonStub()
  const lesson = useLessonStore()
  lesson.stage = {
    ...stub,
    theory: THEORY,
    references: [SOURCE],
    quiz: [question('p'), question('q')],
    module: { ...stub.module, tasks: TASKS },
  }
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
const click = async (testId: string) => {
  get(testId).click()
  await nextTick()
  await nextTick()
}
/** Opens a page of the lesson; null is the overview. */
async function show(step: string | null) {
  useLessonStore().substageId = step
  await nextTick()
  await nextTick()
}
const titles = () => [...host.querySelectorAll('[data-feed-section] > h2')].map((title) => title.textContent)
const contents = () =>
  [...host.querySelectorAll('.contents-line button')].map((part) => part.textContent!.trim())

describe('pages of a lesson', () => {
  it('show only the theory of their step, in the order of reading', async () => {
    expect(get('theory').textContent).toContain('Введение')
    expect(get('theory').textContent).not.toContain('Теория первого')
    await show('one')
    expect(get('theory').textContent).toContain('Теория первого шага')
    expect(titles()).toEqual(['Теория', 'Как это делают'])
    await show('two')
    expect(get('theory')).toBeNull()
    expect(titles()).toEqual(['Как это делают'])
    await show('summary')
    expect(get('theory').textContent).toContain('Итог этапа')
    expect(titles()).toEqual([
      'Главное',
      'Контроль качества',
      'Задания',
      'Вопросы',
      'Смета этапа',
      'Справка по всем шагам',
      'Источники',
    ])
    expect(contents()).toHaveLength(titles().length)
  })

  it('keep their reading places', async () => {
    const body = host.querySelector('#lesson-body')!
    await show('one')
    body.scrollTop = 120
    await show('two')
    expect(body.scrollTop).toBe(0)
    body.scrollTop = 40
    await show('one')
    expect(body.scrollTop).toBe(120)
  })

  it('keep their places while the panel is hidden', async () => {
    const ui = useUiStore()
    const body = host.querySelector('#lesson-body')!
    await show('one')
    body.scrollTop = 120
    ui.maximised = true
    await nextTick()
    body.scrollTop = 0 // what a hidden element says
    await show('two')
    await show('one')
    ui.maximised = false
    await nextTick()
    expect(body.scrollTop).toBe(120)
  })

  it('can be ticked after a reset in another tab', async () => {
    const learning = useLearningStore()
    await show('one')
    learning.reset()
    await click('step-done')
    expect(learning.fraction('17-foundation')).toBeCloseTo(1 / 4)
  })

  it('are ticked only by hand', async () => {
    const steps = () => useLearningStore().recordOf('17-foundation').steps
    await show('one')
    expect(steps()).toEqual([])
    await click('step-done')
    expect(steps()).toEqual(['one'])
    await show('two')
    expect(get<HTMLInputElement>('step-done').checked).toBe(false)
    await show('one')
    await click('step-done')
    expect(steps()).toEqual([])
  })

  it('lead to the next page and from the last one to the next stage', async () => {
    const next = () => get('page-next').getAttribute('href')
    expect(next()).toContain('/learn/17-foundation/one')
    await show('two')
    expect(next()).toContain('/learn/17-foundation/summary')
    await show('summary')
    expect(next()).toMatch(/\/learn\/18-[a-z-]+$/)
  })

  it('lead from the last stage of a part to its test', async () => {
    const lesson = useLessonStore()
    lesson.stage = { ...lesson.stage!, ...lessonStub('18-underground-services') }
    lesson.stageId = '18-underground-services'
    await show('two')
    expect(get('page-next').getAttribute('href')).toContain('/learn/18-underground-services/summary')
    await show('summary')
    expect(get('page-next').getAttribute('href')).toMatch(/\/test\/E$/)
    expect(get('page-next').textContent).toContain('тест части E')
  })
})

describe('explanations', () => {
  it('of a term stand under the text, the glossary opens in a new tab', async () => {
    host.querySelector<HTMLElement>('[data-term="rebar"]')!.click()
    await nextTick()
    expect(get('lesson-note').textContent).toContain('рматура')
    expect(get('theory')).not.toBeNull()
    expect(get('term-open').getAttribute('target')).toBe('_blank')
    expect(get('term-open').getAttribute('href')).toContain('/glossary/rebar')
    await show('one')
    expect(get('lesson-note')).toBeNull()
  })

  it('of a source and of an element do not replace the page', async () => {
    const ui = useUiStore()
    await show('one')
    host.querySelector<HTMLElement>('[data-ref="src-1"]')!.click()
    await nextTick()
    expect(get('lesson-note').textContent).toContain('Название источника')
    ui.openElement()
    await nextTick()
    expect(get('element-card')).not.toBeNull()
    expect(get('step-panel')).not.toBeNull()
    await click('element-close')
    expect(get('element-card')).toBeNull()
    expect(ui.note).not.toBeNull()
  })
})

it('does not come back under an element card', async () => {
  useUiStore().openElement()
  app.unmount()
  expect(useUiStore().elementOpen).toBe(false)
  app = createApp(LessonPanel).use(getActivePinia()!).use(router)
  app.mount(host)
})

describe('unfinished answers', () => {
  it('of a quiz survive a change of the page', async () => {
    await show('summary')
    await click('quiz-option-0-0')
    await show(null)
    await show('summary')
    expect(get('quiz-option-0-0').dataset.state).toBe('wrong')
    expect(get('quiz-option-1-0').dataset.state).toBe('open')
  })

  it('of tasks survive a change of the page and of the task', async () => {
    await show('summary')
    expect(get('task')).toBeNull()
    await click('task-open-0')
    const order = () => get('task').querySelector('ol, ul')!.textContent
    host.querySelector<HTMLElement>('[data-move="down"]:not(:disabled)')!.click()
    await nextTick()
    const moved = order()
    await click('task-open-1')
    const input = () => get('task').querySelector('input')!
    input().value = '4,2'
    input().dispatchEvent(new Event('input'))
    await click('task-open-2')
    await click('task-option-a')
    await click('task-check')

    await show(null)
    await show('summary')
    // The open task is still open, the page keeps its length.
    expect(get('task-result')).not.toBeNull()
    await click('task-open-1')
    expect(input().value).toBe('4,2')
    await click('task-open-0')
    expect(order()).toBe(moved)
    await click('task-open-0')
    expect(get('task')).toBeNull()
  })

  it('disappear with a reset, also from an open page', async () => {
    await show('summary')
    await click('quiz-option-0-0')
    await usePersistenceStore().resetEverything()
    await nextTick()
    expect(get('quiz-option-0-0').dataset.state).toBe('open')
  })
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
    await show('summary')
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
    await show('summary')
    const role = get<HTMLSelectElement>('mistakes-role')
    role.value = 'owner'
    role.dispatchEvent(new Event('change'))
    await nextTick()
    expect(cards()).toHaveLength(1)
    expect(cards()[0]).toContain('Ошибка owner')
  })

  it('of a step stand on its page', async () => {
    await show('one')
    expect(cards()).toHaveLength(1)
    expect(cards()[0]).toContain('Ошибка concrete')
  })
})
