import type { LoadedStage } from '@/domain/education'
import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { openDB } from 'idb'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  BACKUP_KEY,
  DATABASE,
  KEY,
  SCHEMA_VERSION,
  STORE,
  StateStorage,
  migrate,
} from '@/services/persistence'
import { cloneJson } from '@/services/json'
import { useDraftsStore } from '@/stores/drafts'
import { useLearningStore } from '@/stores/learning'
import { usePersistenceStore } from '@/stores/persistence'
import { useProjectStore } from '@/stores/project'
import { useUiStore } from '@/stores/ui'
import { freshPinia, lessonStub, partBank } from './helpers'

async function putRaw(value: unknown) {
  const database = await openDB(DATABASE, 1, { upgrade: (db) => void db.createObjectStore(STORE) })
  await database.put(STORE, value, KEY)
  database.close()
}

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  localStorage.clear()
  freshPinia()
})
afterEach(() => vi.unstubAllGlobals())

/** Opens a step and ticks it, as the learner does. */
function tick(learning: ReturnType<typeof useLearningStore>, stage: LoadedStage, step: string) {
  learning.visit(stage, step)
  learning.tickStep(stage.manifest.id, step, true)
}

describe('migrate', () => {
  it('runs the chain step by step', () => {
    const migrations = {
      1: (document: Record<string, unknown>) => ({ ...document, sections: { a: document.old } }),
      2: (document: Record<string, unknown>) => ({
        ...document,
        sections: { ...(document.sections as object), b: 2 },
      }),
    }
    expect(migrate({ version: 1, old: 7 }, 3, migrations)).toEqual({
      version: 3,
      revision: 0,
      savedAt: '',
      sections: { a: 7, b: 2 },
    })
  })

  it('refuses what it cannot read', () => {
    expect(() => migrate('text')).toThrow()
    expect(() => migrate({ sections: {} })).toThrow()
    expect(() => migrate({ version: SCHEMA_VERSION + 1, sections: {} })).toThrow(/новой версией/)
    expect(() => migrate({ version: 0, sections: {} })).toThrow(/Нет перехода/)
    expect(() => migrate({ version: SCHEMA_VERSION })).toThrow(/нет данных/)
  })

  it('forgets the steps that version 1 marked by itself and keeps the answers', () => {
    const quiz = { answers: [1], right: 1, total: 1, passed: true }
    const record = { steps: ['overview', 'one'], tasks: { order: true }, quiz, parts: 5, skipped: false }
    const sections = {
      project: { params: { length: 17 } },
      learning: { records: { '17-foundation': record, broken: 5 }, lastPlace: null },
      ui: { leftOpen: false, tab: 'quiz' },
    }
    expect(migrate({ version: 1, sections }).sections).toEqual({
      project: { params: { length: 17 } },
      learning: { records: { '17-foundation': { ...record, steps: [] }, broken: 5 }, lastPlace: null },
      ui: { leftOpen: false },
    })
    expect(() => migrate({ version: 1, sections: { learning: null, ui: 'x' } })).not.toThrow()
  })
})

describe('StateStorage', () => {
  it('gives back what was saved', async () => {
    const storage = new StateStorage()
    expect(await storage.load()).toEqual({ status: 'empty' })
    await storage.save({ project: { x: 1 } }, { revision: 'empty', merge: (theirs) => theirs })
    const result = await storage.load()
    expect(result).toMatchObject({ status: 'loaded', document: { sections: { project: { x: 1 } } } })
    await storage.close()
  })

  it('keeps a copy of unreadable data', async () => {
    await putRaw({ version: 99, sections: {} })
    const storage = new StateStorage()
    expect((await storage.load()).status).toBe('corrupted')
    await storage.close()
    const database = await openDB(DATABASE, 1)
    expect(await database.get(STORE, BACKUP_KEY)).toEqual({ version: 99, sections: {} })
    database.close()
  })

  it('reports a blocked database instead of failing', async () => {
    vi.stubGlobal('indexedDB', {
      open: () => {
        throw new DOMException('denied', 'SecurityError')
      },
    })
    expect((await new StateStorage().load()).status).toBe('unavailable')
  })
})

describe('stores and storage together', () => {
  it('restores the project and the progress after a restart', async () => {
    const persistence = usePersistenceStore()
    await persistence.start()
    useProjectStore().setParams({ length: 16 })
    useProjectStore().setSoil('sand')
    useProjectStore().saveVariant('Большой дом')
    tick(useLearningStore(), lessonStub(), 'one')
    await nextTick()
    await persistence.flush()
    await persistence.close()

    freshPinia()
    const next = usePersistenceStore()
    await next.start()
    expect(useProjectStore().params.length).toBe(16)
    expect(useProjectStore().environment.soilId).toBe('sand')
    expect(useProjectStore().saved.map((variant) => variant.name)).toEqual(['Большой дом'])
    expect(useLearningStore().lastPlace).toEqual({ stageId: '17-foundation', substageId: 'one' })
    expect(useLearningStore().fraction('17-foundation')).toBeCloseTo(1 / 4)
    await next.close()
  })

  it('saves by itself after a change', async () => {
    const persistence = usePersistenceStore()
    await persistence.start()
    useProjectStore().setParams({ pvPanels: 4 })
    await nextTick()
    expect(persistence.state).toBe('saving')
    await vi.waitFor(() => expect(persistence.state).toBe('saved'), { timeout: 2000 })
    const result = await new StateStorage().load()
    expect(result).toMatchObject({ document: { sections: { project: { params: { pvPanels: 4 } } } } })
    await persistence.close()
  })

  it('starts clean and says so when the save is corrupted', async () => {
    await putRaw({ version: SCHEMA_VERSION })
    const persistence = usePersistenceStore()
    await persistence.start()
    expect(useUiStore().notice).toMatch(/не прочитано/)
    expect(useLearningStore().overall).toBe(0)
    await persistence.close()
  })

  it('repairs damaged parts and keeps the rest', async () => {
    await putRaw({
      version: SCHEMA_VERSION,
      sections: {
        project: {
          params: { length: 'wide', width: 10 },
          environment: { climateId: 'mars', soilId: 'sand', site: null },
        },
        learning: { records: { '17-foundation': { steps: 'x', skipped: true }, broken: 5 }, lastPlace: 4 },
        ui: { leftOpen: 'yes', rightOpen: false },
      },
    })
    const persistence = usePersistenceStore()
    await persistence.start()
    const project = useProjectStore()
    expect(project.params).toMatchObject({ length: 15, width: 10 })
    expect(project.environment.soilId).toBe('sand')
    expect(project.context.environment.climate.id).toBe(project.environment.climateId)
    expect(useLearningStore().stateOf('17-foundation')).toBe('skipped')
    expect(useUiStore()).toMatchObject({ leftOpen: true, rightOpen: false })
    await persistence.close()
  })
})

/** An IndexedDB whose databases open only after `release()`. */
function slowIndexedDB(factory: IDBFactory) {
  let release = () => {}
  const gate = new Promise<void>((resolve) => (release = resolve))
  vi.stubGlobal('indexedDB', {
    open: (...args: Parameters<IDBFactory['open']>) => {
      const request = factory.open(...args)
      const add = request.addEventListener.bind(request) as (...rest: unknown[]) => void
      const delayed = (type: string, listener: (event: unknown) => void, options: unknown) =>
        add(
          type,
          type === 'success' ? (event: unknown) => void gate.then(() => listener(event)) : listener,
          options,
        )
      request.addEventListener = delayed as never
      return request
    },
  })
  return release
}

async function getRaw() {
  const database = await openDB(DATABASE, 1)
  const value = (await database.get(STORE, KEY)) as { sections: Record<string, Record<string, unknown>> }
  database.close()
  return value
}

/** Stores of one browser tab. */
async function openTab() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const persistence = usePersistenceStore()
  const tab = { persistence, project: useProjectStore(), learning: useLearningStore(), ui: useUiStore() }
  await persistence.start()
  return tab
}

describe('a database that opens late', () => {
  it('is never overwritten with defaults and joins what was done meanwhile', async () => {
    const factory = new IDBFactory()
    vi.stubGlobal('indexedDB', factory)
    await putRaw({
      version: SCHEMA_VERSION,
      sections: {
        project: { params: { length: 17 } },
        learning: { records: { '19-concrete-frame': { steps: ['overview'], tasks: { t: true }, parts: 4 } } },
        ui: { leftOpen: false },
      },
    })
    const release = slowIndexedDB(factory)
    const { persistence, project, learning, ui } = await openTab()
    expect(persistence.state).toBe('unavailable')
    expect(ui.notice).toMatch(/только в этой вкладке/)

    project.setParams({ width: 11 })
    tick(learning, lessonStub(), 'one')
    await nextTick()
    void persistence.flush()
    release()
    await vi.waitFor(() => expect(persistence.state).toBe('saved'), { timeout: 3000 })

    expect(project.params).toMatchObject({ length: 17, width: 11 })
    expect(learning.records['19-concrete-frame']!.tasks).toEqual({ t: true })
    expect(learning.records['17-foundation']!.steps).toEqual(['one'])
    expect(ui.leftOpen).toBe(false)
    expect(ui.notice).toBeNull()
    await vi.waitFor(async () => {
      vi.stubGlobal('indexedDB', factory)
      const { project: stored, learning: progress } = (await getRaw()).sections
      expect(stored!.params).toMatchObject({ length: 17, width: 11 })
      expect(Object.keys(progress!.records as object).sort()).toEqual(['17-foundation', '19-concrete-frame'])
    })
    await persistence.close()
  }, 15_000)

  it('does not bring back data that was reset before it arrived', async () => {
    const factory = new IDBFactory()
    vi.stubGlobal('indexedDB', factory)
    await putRaw({ version: SCHEMA_VERSION, sections: { project: { params: { length: 17 } } } })
    const release = slowIndexedDB(factory)
    const { persistence, project } = await openTab()
    const reset = persistence.resetEverything()
    release()
    await reset
    expect(project.params.length).toBe(15)
    vi.stubGlobal('indexedDB', factory)
    expect((await getRaw()).sections.project!.params).toMatchObject({ length: 15 })
    await persistence.close()
  }, 15_000)
})

describe('two tabs', () => {
  const quiz = (right: number) => ({ answers: [right], right, total: 3, passed: right >= 2 })

  it('keep the progress of both, whoever saves last', async () => {
    const [a, b] = [await openTab(), await openTab()]
    tick(a.learning, lessonStub(), 'one')
    a.learning.recordTask('17-foundation', 'order', true)
    a.learning.recordQuiz('17-foundation', quiz(3))
    a.project.setParams({ length: 16 })
    a.project.saveVariant('А')
    tick(b.learning, lessonStub(), 'two')
    b.learning.recordTask('17-foundation', 'order', false)
    b.learning.recordQuiz('17-foundation', quiz(1))
    b.learning.toggleSkipped('05-survey-relief')
    b.project.setParams({ width: 11 })
    await a.persistence.flush()
    await b.persistence.flush()

    const { project, learning } = (await getRaw()).sections as never as {
      project: ReturnType<typeof a.project.serialize>
      learning: ReturnType<typeof a.learning.serialize>
    }
    expect(project.params).toMatchObject({ length: 16, width: 11 })
    expect(project.saved.map((variant) => variant.name)).toEqual(['А'])
    expect(learning.records['17-foundation']).toMatchObject({
      steps: ['one', 'two'],
      tasks: { order: true },
      quiz: { right: 3, passed: true },
    })
    expect(learning.records['05-survey-relief']!.skipped).toBe(true)
    await a.persistence.close()
    await b.persistence.close()
  })

  it('show the changes of each other, but keep their own panels', async () => {
    const [a, b] = [await openTab(), await openTab()]
    b.ui.leftOpen = false
    a.ui.rightOpen = false
    a.project.setParams({ length: 16 })
    tick(a.learning, lessonStub(), 'one')
    await a.persistence.flush()
    await vi.waitFor(() => expect(b.project.params.length).toBe(16))
    expect(b.learning.records['17-foundation']!.steps).toEqual(['one'])
    expect(b.ui).toMatchObject({ leftOpen: false, rightOpen: true })
    await a.persistence.close()
    await b.persistence.close()
  })

  it('take a tick off in both', async () => {
    const a = await openTab()
    tick(a.learning, lessonStub(), 'one')
    tick(a.learning, lessonStub(), 'two')
    await a.persistence.flush()
    const b = await openTab()
    const drafts = useDraftsStore() // the active pinia is the one of tab B
    drafts.open('17-foundation/quiz', () => ({ answers: [1] }))
    a.learning.tickStep('17-foundation', 'one', false)
    await a.persistence.flush()
    await vi.waitFor(() => expect(b.learning.records['17-foundation']!.steps).toEqual(['two']))
    // It is not a reset: unfinished answers stay.
    expect(drafts.open('17-foundation/quiz', () => ({ answers: [] as number[] })).answers).toEqual([1])
    await a.persistence.close()
    await b.persistence.close()
  })

  it('do not undo a reset', async () => {
    const first = await openTab()
    tick(first.learning, lessonStub(), 'one')
    first.project.setParams({ length: 16 })
    await first.persistence.flush()
    const [a, b] = [first, await openTab()]
    expect(b.learning.records['17-foundation']).toBeDefined()
    await a.persistence.resetEverything()
    b.project.setParams({ width: 11 })
    await b.persistence.flush()
    const { project, learning } = (await getRaw()).sections
    expect(learning!.records).toMatchObject({
      '17-foundation': { steps: [], tasks: {}, quiz: null, skipped: false, resets: 1 },
    })
    expect(project!.params).toMatchObject({ length: 15, width: 11 })
    await a.persistence.close()
    await b.persistence.close()
  })
})

describe('changes of a page that was closed before the write', () => {
  const copies = () => Object.keys(localStorage)
  type Tab = Awaited<ReturnType<typeof openTab>>
  /** The page closes, its last write does not reach the database. */
  async function closeUnsaved(...tabs: Tab[]) {
    const blocked = vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(() => {
      throw new DOMException('closing', 'InvalidStateError')
    })
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    window.dispatchEvent(new Event('pagehide'))
    for (const tab of tabs) await tab.persistence.flush()
    blocked.mockRestore()
    warning.mockRestore()
    for (const tab of tabs) await tab.persistence.close()
  }
  it('are picked up and removed only after they are saved', async () => {
    const closed = await openTab()
    tick(closed.learning, lessonStub(), 'one')
    await closeUnsaved(closed)
    expect(copies()).toHaveLength(1)
    const next = await openTab()
    expect(next.learning.records['17-foundation']!.steps).toEqual(['one'])
    expect(copies()).toHaveLength(1)
    await next.persistence.flush()
    expect((await getRaw()).sections.learning!.records).toHaveProperty('17-foundation')
    expect(copies()).toEqual([])
    await next.persistence.close()
  })

  it('outlive a save of another tab', async () => {
    const [a, b] = [await openTab(), await openTab()]
    tick(a.learning, lessonStub('21-masonry-walls'), 'one')
    await closeUnsaved(a)
    b.project.setParams({ width: 11 })
    await b.persistence.flush()
    await b.persistence.close()
    const next = await openTab()
    expect(next.learning.records['21-masonry-walls']!.steps).toEqual(['one'])
    expect(next.project.params.width).toBe(11)
    await next.persistence.close()
  })

  it('are kept for every one of several tabs', async () => {
    const [a, b] = [await openTab(), await openTab()]
    tick(a.learning, lessonStub('21-masonry-walls'), 'one')
    tick(b.learning, lessonStub('19-concrete-frame'), 'two')
    await closeUnsaved(a, b)
    expect(copies()).toHaveLength(2)
    const next = await openTab()
    expect(Object.keys(next.learning.records).sort()).toEqual(['19-concrete-frame', '21-masonry-walls'])
    await next.persistence.close()
  })

  it('do not replace what was saved later', async () => {
    const [a, b] = [await openTab(), await openTab()]
    a.project.setParams({ length: 16 })
    await closeUnsaved(a)
    b.project.setParams({ length: 17 })
    await b.persistence.flush()
    await b.persistence.close()
    const next = await openTab()
    expect(next.project.params.length).toBe(17)
    await next.persistence.close()
  })

  it('are complete even if the database they were based on is lost', async () => {
    const tab = await openTab()
    tick(tab.learning, lessonStub(), 'one')
    await tab.persistence.flush()
    tick(tab.learning, lessonStub(), 'two')
    await closeUnsaved(tab)
    vi.stubGlobal('indexedDB', new IDBFactory())
    const next = await openTab()
    expect(next.learning.records['17-foundation']!.steps).toEqual(['one', 'two'])
    await next.persistence.close()
  })

  it('are ignored when damaged, incomplete or of a newer version', async () => {
    const key = (name: string) => `${DATABASE}:unsaved:${name}`
    const full = (length: number) => ({ project: { params: { length } }, learning: {}, ui: {} })
    const copy = { version: SCHEMA_VERSION, revision: 0, savedAt: '', base: full(15), mine: full(16) }
    localStorage.setItem(key('text'), '{')
    localStorage.setItem(key('incomplete'), JSON.stringify({ ...copy, base: { project: {} } }))
    localStorage.setItem(key('no-version'), JSON.stringify({ ...copy, version: undefined }))
    localStorage.setItem(key('no-revision'), JSON.stringify({ ...copy, revision: undefined }))
    localStorage.setItem(key('newer'), JSON.stringify({ ...copy, version: SCHEMA_VERSION + 1 }))
    const tab = await openTab()
    expect(tab.project.params.length).toBe(15)
    await tab.persistence.flush()
    // The newer app will read its own copy.
    expect(copies()).toEqual([key('newer')])
    await tab.persistence.close()

    localStorage.setItem(key('good'), JSON.stringify(copy))
    const next = await openTab()
    expect(next.project.params.length).toBe(16)
    await next.persistence.close()
  })
})

describe('a stage reset in one tab', () => {
  const quiz = (right: number, passed: boolean) => ({ answers: [right], right, total: 3, passed })
  async function twoTabs() {
    const a = await openTab()
    tick(a.learning, lessonStub(), 'one')
    a.learning.recordTask('17-foundation', 'order', true)
    a.learning.recordQuiz('17-foundation', quiz(3, true))
    await a.persistence.flush()
    return [a, await openTab()] as const
  }

  it.each(['reset first', 'extended first'])(
    'keeps only what the other tab added since: %s',
    async (order) => {
      const [a, b] = await twoTabs()
      a.learning.resetStage('17-foundation')
      tick(b.learning, lessonStub(), 'two')
      b.learning.recordQuiz('17-foundation', quiz(1, false))
      for (const tab of order === 'reset first' ? [a, b] : [b, a]) await tab.persistence.flush()
      expect((await getRaw()).sections.learning!.records).toEqual({
        '17-foundation': {
          steps: ['two'],
          tasks: {},
          quiz: quiz(1, false),
          parts: 4,
          skipped: false,
          resets: 1,
        },
      })
      await a.persistence.close()
      await b.persistence.close()
    },
  )

  it.each(['the stage', 'everything'])('clears unfinished answers after only ticks: %s', async (what) => {
    const a = await openTab()
    tick(a.learning, lessonStub(), 'one')
    await a.persistence.flush()
    const b = await openTab()
    const drafts = useDraftsStore()
    drafts.open('17-foundation/quiz', () => ({ answers: [1] }))
    if (what === 'everything') a.learning.reset()
    else a.learning.resetStage('17-foundation')
    a.learning.visit(lessonStub(), 'one')
    await a.persistence.flush()
    await vi.waitFor(() => expect(b.learning.records['17-foundation']!.steps).toEqual([]))
    expect(drafts.open('17-foundation/quiz', () => ({ answers: [] as number[] })).answers).toEqual([])
    await a.persistence.close()
    await b.persistence.close()
  })

  it('clears the unfinished answers of that stage in the other one', async () => {
    const [a, b] = await twoTabs()
    const drafts = useDraftsStore() // the active pinia is the one of tab B
    drafts.open('17-foundation/quiz', () => ({ answers: [1] }))
    drafts.open('19-concrete-frame/quiz', () => ({ answers: [1] }))
    // Like the button of the lesson: the open step is visited again at once.
    a.learning.resetStage('17-foundation')
    a.learning.visit(lessonStub(), 'one')
    await a.persistence.flush()
    await vi.waitFor(() => expect(b.learning.records['17-foundation']!.quiz).toBeNull())
    expect(drafts.open('17-foundation/quiz', () => ({ answers: [] as number[] })).answers).toEqual([])
    expect(drafts.open('19-concrete-frame/quiz', () => ({ answers: [] as number[] })).answers).toEqual([1])
    await a.persistence.close()
    await b.persistence.close()
  })
})

describe('part tests', () => {
  const bank = partBank({ '01-house-overview': 24, '02-building-physics': 24 })
  type Learning = ReturnType<typeof useLearningStore>
  function answerAll(learning: Learning) {
    for (const { key } of learning.testOf('A').attempt!.questions)
      learning.answerTest('A', key, bank.find((question) => question.key === key)!.correct)
  }
  function pass(learning: Learning) {
    learning.startTest('A', bank)
    answerAll(learning)
    learning.finishTest('A', bank)
  }

  it('leave the progress saved before them as it was', async () => {
    const record = {
      steps: ['overview', 'gravel'],
      tasks: { order: true },
      quiz: { answers: [1, null], right: 1, total: 2, passed: false },
      parts: 9,
      skipped: false,
      resets: 2,
    }
    const learning = {
      records: { '17-foundation': record },
      lastPlace: { stageId: '17-foundation', substageId: 'gravel' },
    }
    await putRaw({ version: 2, revision: 7, savedAt: '', sections: { project: {}, learning, ui: {} } })
    const tab = await openTab()
    expect(tab.learning.serialize()).toEqual({ ...learning, tests: {} })
    pass(tab.learning)
    await tab.persistence.flush()
    const saved = await getRaw()
    expect(saved).toMatchObject({ version: 2, sections: { learning } })
    expect(saved.sections.learning!.tests).toMatchObject({ A: { passed: 1 } })
    await tab.persistence.close()
  })

  it('go on after a reload in the middle', async () => {
    const tab = await openTab()
    tab.learning.startTest('A', bank)
    const { key } = tab.learning.testOf('A').attempt!.questions[3]!
    tab.learning.answerTest('A', key, 2)
    const before = cloneJson(tab.learning.testOf('A'))
    await tab.persistence.flush()
    await tab.persistence.close()
    const next = await openTab()
    expect(next.learning.testOf('A')).toEqual(before)
    await next.persistence.close()
  })

  it('add up the answers and results of two tabs', async () => {
    const a = await openTab()
    a.learning.startTest('A', bank)
    await a.persistence.flush()
    const b = await openTab()
    const [first, second] = a.learning.testOf('A').attempt!.questions
    a.learning.answerTest('A', first!.key, 1)
    b.learning.answerTest('A', second!.key, 3)
    await a.persistence.flush()
    await b.persistence.flush()
    await vi.waitFor(() =>
      expect(
        a.learning
          .testOf('A')
          .attempt!.questions.slice(0, 2)
          .map(({ answer }) => answer),
      ).toEqual([1, 3]),
    )
    await a.persistence.close()
    await b.persistence.close()
  })

  it('outlive a save of a tab with an app that does not know them', async () => {
    const tab = await openTab()
    pass(tab.learning)
    await tab.persistence.flush()
    const old = new StateStorage()
    const loaded = await old.load()
    if (loaded.status !== 'loaded') throw new Error(loaded.status)
    const { sections, revision } = loaded.document
    const { records, lastPlace } = sections.learning as { records: object; lastPlace: unknown }
    await old.save(
      {
        ...sections,
        learning: { records: { ...records, '05-survey-relief': { skipped: true } }, lastPlace },
      },
      { revision, merge: (theirs) => theirs },
    )
    await vi.waitFor(() => expect(tab.learning.stateOf('05-survey-relief')).toBe('skipped'))
    expect(tab.learning.testOf('A').passed).toBe(1)
    await vi.waitFor(
      async () => expect((await getRaw()).sections.learning!.tests).toMatchObject({ A: { passed: 1 } }),
      { timeout: 2000 },
    )
    await old.close()
    await tab.persistence.close()
  })

  it('are cleared by a full reset in both tabs', async () => {
    const a = await openTab()
    pass(a.learning)
    a.learning.startTest('A', bank)
    await a.persistence.flush()
    const b = await openTab()
    await a.persistence.resetEverything()
    await vi.waitFor(() => expect(b.learning.testStateOf('A')).toBe('new'))
    expect((await getRaw()).sections.learning!.tests).toEqual({
      A: { attempt: null, history: [], taken: 0, passed: 0, best: null, seen: {}, resets: 1 },
    })
    await a.persistence.close()
    await b.persistence.close()
  })
})

it('resets the compared variants together with everything else', async () => {
  const { persistence, project } = await openTab()
  const initial = cloneJson([project.compareA, project.compareB])
  project.compareA = { ...project.compareA, params: { ...project.compareA.params, length: 17 } }
  project.compareB = {
    ...project.compareB,
    params: { ...project.compareB.params, wallBlock: 'concrete-block' },
  }
  await persistence.resetEverything()
  expect([project.compareA, project.compareB]).toEqual(initial)
  await persistence.close()
})
