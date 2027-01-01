import { createApp, h, nextTick, type App } from 'vue'
import { getActivePinia } from 'pinia'
import { RouterView } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { router } from '@/app/router'
import StepTimeline from '@/components/learn/StepTimeline.vue'
import { readingPlaces } from '@/components/learn/readingPlaces'
import type * as Education from '@/education'
import { loadPartQuestions } from '@/education'
import { useLearningStore } from '@/stores/learning'
import { useLessonStore } from '@/stores/lesson'
import { useUiStore } from '@/stores/ui'
import { freshPinia, lessonStub, partBank } from './helpers'

vi.mock('@/education', async (original) => ({
  ...(await original<typeof Education>()),
  loadPartQuestions: vi.fn(),
}))

const bank = partBank({ '01-house-overview': 24, '02-building-physics': 24, '03-drawings': 24 })
const load = vi.mocked(loadPartQuestions)

let app: App
let host: HTMLElement
function mount() {
  host = document.body.appendChild(document.createElement('div'))
  app = createApp({ render: () => [h(RouterView, { name: 'left' }), h(RouterView, { name: 'right' })] })
  app.use(getActivePinia()!).use(router)
  app.mount(host)
}
function unmount() {
  app.unmount()
  host.remove()
}
beforeEach(async () => {
  freshPinia()
  readingPlaces.clear()
  load.mockReset().mockResolvedValue(bank)
  await router.push('/test/A')
  mount()
  await vi.waitFor(() => expect(get('test-start')).not.toBeNull())
})
afterEach(unmount)

const get = <T extends HTMLElement>(testId: string) => host.querySelector<T>(`[data-testid="${testId}"]`)!
const path = () => router.currentRoute.value.path
const settle = async () => {
  // Vue ignores an event of the same millisecond in which its listener was attached.
  await new Promise((resolve) => setTimeout(resolve, 3))
  await nextTick()
}
async function click(testId: string) {
  get(testId).click()
  await settle()
}
const asked = () => useLearningStore().testOf('A').attempt!.questions
const correctOf = (key: string) => bank.find((question) => question.key === key)!.correct
/** Chooses the right option of a question, or a wrong one. */
async function answer(index: number, right: boolean) {
  const { key } = asked()[index]!
  const option = right ? correctOf(key) : (correctOf(key) + 1) % 4
  const input = [...host.querySelectorAll<HTMLInputElement>(`[data-testid="test-option-${index}"] input`)]
  input.find(({ value }) => value === String(option))!.click()
  await nextTick()
}
async function take(right: number) {
  for (let index = 0; index < 12; index++) await answer(index, index < right)
  await click('test-check')
}

describe('the test of a part', () => {
  it('goes from the start page to a result and to other questions', async () => {
    expect(get('test-title').textContent).toContain('Тест части A')
    expect(get('test-start').textContent).toMatch(/12 вопросов.*не меньше\s+10/s)
    expect(get('test-unread').textContent).toMatch(/01, 02, 03/)
    expect(get('test-history')).toBeNull()

    await click('test-begin')
    expect(path()).toBe('/test/A/questions')
    expect(host.querySelectorAll('fieldset')).toHaveLength(12)
    expect(document.activeElement?.tagName).toBe('H2')
    const first = asked().map(({ key }) => key)
    await answer(0, false)
    expect(get('test-answered').textContent).toContain('1 из 12')
    // No hint, and another answer may still be chosen.
    expect(get('test-questions').textContent).not.toMatch(/верно|why/i)
    await take(9)

    expect(path()).toBe('/test/A/result')
    expect(get('test-result').querySelector('h2')!.textContent).toMatch(/пока не пройден: 9 из 12/)
    expect(document.activeElement).toBe(get('test-result').querySelector('h2'))
    expect(host.querySelector('.sr-only[role="status"]')!.textContent).toContain('Верно 9 из 12')
    expect(get('test-wrong').querySelectorAll('ol > li')).toHaveLength(3)
    expect(get('test-right').querySelectorAll('ol > li')).toHaveLength(9)
    const mistake = get('test-wrong').querySelector('li')!
    expect(
      [...mistake.querySelectorAll('.answer')].map((item) => (item as HTMLElement).dataset.state),
    ).toEqual(['wrong', 'right'])
    expect(get('test-lesson').getAttribute('href')).toMatch(/\/learn\/0[123]-[a-z-]+$/)
    expect(get('test-lesson').textContent).toContain('Обзор этапа')
    expect(get('test-next').getAttribute('href')).toContain('/learn/04-land-selection')

    await click('test-restart')
    expect(path()).toBe('/test/A/questions')
    expect(asked().filter(({ key }) => first.includes(key))).toEqual([])
    await take(12)
    expect(get('test-result').textContent).toContain('Тест пройден: 12 из 12')
    expect(get('test-wrong')).toBeNull()

    await router.push('/test/A')
    await settle()
    expect(get('test-history').textContent).toMatch(/пройден 1 раз\..*Попыток: 2.*12 из 12/s)
    await click('test-review')
    expect(get('test-result')).not.toBeNull()
  })

  it('names the questions without an answer and goes to the first one', async () => {
    await click('test-begin')
    for (let index = 0; index < 12; index++) if (index !== 4 && index !== 7) await answer(index, true)
    await click('test-check')
    expect(path()).toBe('/test/A/questions')
    expect(get('test-answered').textContent).toContain('Без ответа: 5, 8')
    expect(host.querySelectorAll('fieldset')[4]!.contains(document.activeElement)).toBe(true)
  })

  it('goes on from the same answers after a restart of the page', async () => {
    await click('test-begin')
    await answer(2, true)
    unmount()
    mount()
    await vi.waitFor(() => expect(get('test-questions')).not.toBeNull())
    expect(get('test-answered').textContent).toContain('1 из 12')
    expect(host.querySelectorAll(':checked')).toHaveLength(1)
    await router.push('/test/A')
    await settle()
    expect(get('test-begin')).toBeNull()
    await click('test-resume')
    expect(get('test-questions')).not.toBeNull()
  })

  it('goes on without the questions that the bank has lost, or offers a new start', async () => {
    await click('test-begin')
    const keys = asked().map(({ key }) => key)
    const reopen = async (lost: number) => {
      unmount()
      load.mockResolvedValue(bank.filter(({ key }) => !keys.slice(0, lost).includes(key)))
      mount()
      await vi.waitFor(() => expect(get('test-start') ?? get('test-questions')).not.toBeNull())
    }
    await reopen(2)
    expect(host.querySelectorAll('fieldset')).toHaveLength(10)
    await reopen(8)
    expect(get('test-questions')).toBeNull()
    await click('test-begin')
    expect(host.querySelectorAll('fieldset')).toHaveLength(12)
  })

  it('shows a failed load and tries again', async () => {
    vi.spyOn(console, 'warn').mockImplementationOnce(() => {})
    load.mockRejectedValueOnce(new Error('offline'))
    await router.push('/test/B')
    await vi.waitFor(() => expect(get('test-error')).not.toBeNull())
    load.mockRejectedValueOnce(new Error('offline'))
    vi.spyOn(console, 'warn').mockImplementationOnce(() => {})
    get('test-reload').focus()
    await click('test-reload')
    expect(document.activeElement).toBe(get('test-reload'))
    await click('test-reload')
    expect(document.activeElement).toBe(get('test-start').querySelector('h2'))
  })

  it('says so when there are no questions yet', async () => {
    load.mockResolvedValue([])
    await router.push('/test/L')
    await vi.waitFor(() => expect(get('test-start').textContent).toContain('пока нет'))
    expect(get('test-begin')).toBeNull()
    expect(get('test-next')).toBeNull()
  })

  it('ignores the second half of a double click that has opened another page', async () => {
    /** One click of a series at the same point, on what is there now. */
    const press = async (target: HTMLElement, detail: number, x = 50, pointerType = 'mouse') => {
      const event = new MouseEvent('click', {
        detail,
        clientX: x,
        clientY: 50,
        bubbles: true,
        cancelable: true,
      })
      target.dispatchEvent(Object.defineProperty(event, 'pointerType', { value: pointerType }))
      await settle()
    }
    const option = (index: number) =>
      host.querySelectorAll<HTMLInputElement>('[data-testid="test-option-0"] input')[index]!
    const given = () => asked().filter(({ answer }) => answer !== null).length

    await press(get('test-begin'), 1)
    const { id } = useLearningStore().testOf('A').attempt!
    await press(option(0), 2)
    await press(option(0), 1, 50, 'touch') // not every touch screen counts the taps
    expect(given()).toBe(0)
    // Another place is a real answer, however soon; so is a double click on the options themselves.
    await press(option(1), 1, 200)
    expect(given()).toBe(1)
    await press(option(2), 2, 200)
    expect(asked()[0]!.answer).toBe(Number(option(2).value))
    // The keyboard and screen readers.
    await press(option(3), 0)
    expect(asked()[0]!.answer).toBe(Number(option(3).value))

    for (let index = 0; index < 12; index++) await answer(index, false)
    await press(get('test-check'), 1)
    await press(get('test-restart'), 2)
    expect(path()).toBe('/test/A/result')
    await press(get('test-restart'), 1, 200)
    await press(option(0), 2, 200)
    expect(useLearningStore().testOf('A').attempt!.id).not.toBe(id)
    expect(given()).toBe(0)
  })

  it('does not read out the result of another part', async () => {
    await click('test-begin')
    await take(12)
    const spoken = () => host.querySelector('.sr-only[role="status"]')!.textContent
    expect(spoken()).toContain('Верно 12')
    await router.push('/test/B')
    await settle()
    expect(spoken()).toBe('')
  })

  it('disappears with a reset while it is open', async () => {
    await click('test-begin')
    useLearningStore().reset()
    await settle()
    expect(get('test-begin')).not.toBeNull()
  })
})

describe('the way to the test', () => {
  it('is in the list of stages with its state, and no stage is open beside it', async () => {
    const lesson = useLessonStore()
    lesson.stage = lessonStub('03-drawings')
    lesson.stageId = '03-drawings'
    await nextTick()
    const link = () => get('test-link-A')
    expect(host.querySelectorAll('[data-testid^="test-link-"]')).toHaveLength(12)
    expect(link().textContent).toContain('не пройден')
    expect([...host.querySelectorAll('[aria-current="page"]')]).toEqual([link()])
    expect(host.querySelector('[aria-current="step"]')).toBeNull()
    await click('test-begin')
    expect(link().textContent).toContain('не закончен')
    await take(12)
    expect(link().textContent).toContain('пройден 1 раз')
  })

  it('opens the panel that holds it', async () => {
    const ui = useUiStore()
    await router.push('/glossary')
    Object.assign(ui, { rightOpen: false, maximised: true })
    await router.push('/test/A')
    expect(ui).toMatchObject({ rightOpen: true, maximised: false })
    ui.rightOpen = false
    await router.push('/test/B')
    expect(ui.rightOpen).toBe(true)
  })

  it('takes the focus that was lost with the lesson, but not one that is elsewhere', async () => {
    const enter = async () => {
      unmount()
      mount()
      await vi.waitFor(() => expect(get('test-start')).not.toBeNull())
      await settle()
    }
    await enter()
    expect(document.activeElement).toBe(document.body) // a reload
    useLessonStore().stageId = '03-drawings'
    await enter()
    expect(document.activeElement).toBe(get('test-start').querySelector('h2'))
    get('test-link-B').focus()
    await click('test-link-B')
    expect(document.activeElement).toBe(get('test-link-B'))
  })

  it('says so when a screen cannot be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    const remove = router.addRoute({
      path: '/broken',
      meta: { title: '' },
      component: () => Promise.reject(new Error('offline')),
    })
    await router.push('/broken').catch(() => undefined)
    remove()
    expect(useUiStore().notice).toContain('не загрузился')
  })

  it('leads from an unknown part to the lessons', async () => {
    await router.push('/test/Z')
    expect(path()).toMatch(/^\/learn\//)
  })

  it('is the next button of the timeline on the last stage of a part', () => {
    const lesson = useLessonStore()
    const href = (id: '02-building-physics' | '03-drawings' | '35-operation') => {
      lesson.stage = lessonStub(id)
      lesson.stageId = id
      const box = document.createElement('div')
      const timeline = createApp(StepTimeline).use(getActivePinia()!).use(router)
      timeline.mount(box)
      const link = box.querySelector('[data-testid="stage-next"]')!.getAttribute('href')
      timeline.unmount()
      return link
    }
    expect(href('02-building-physics')).toContain('/learn/03-drawings')
    expect(href('03-drawings')).toMatch(/\/test\/A$/)
    expect(href('35-operation')).toMatch(/\/test\/L$/)
  })
})
