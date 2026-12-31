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
import { useLearningStore } from '@/stores/learning'
import { usePersistenceStore } from '@/stores/persistence'
import { useProjectStore } from '@/stores/project'
import { useUiStore } from '@/stores/ui'
import { freshPinia, lessonStub } from './helpers'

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
    expect(() => migrate({ version: SCHEMA_VERSION - 1, sections: {} })).toThrow(/Нет перехода/)
    expect(() => migrate({ version: SCHEMA_VERSION })).toThrow(/нет данных/)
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
    useLearningStore().visit(lessonStub(), 'one')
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
    expect(useLearningStore().fraction('17-foundation')).toBeCloseTo(1 / 5)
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
        ui: { tab: 'unknown' },
      },
    })
    const persistence = usePersistenceStore()
    await persistence.start()
    const project = useProjectStore()
    expect(project.params).toMatchObject({ length: 15, width: 10 })
    expect(project.environment.soilId).toBe('sand')
    expect(project.context.environment.climate.id).toBe(project.environment.climateId)
    expect(useLearningStore().stateOf('17-foundation')).toBe('skipped')
    expect(useUiStore().tab).toBe('theory')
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
        ui: { tab: 'quiz' },
      },
    })
    const release = slowIndexedDB(factory)
    const { persistence, project, learning, ui } = await openTab()
    expect(persistence.state).toBe('unavailable')
    expect(ui.notice).toMatch(/только в этой вкладке/)

    project.setParams({ width: 11 })
    learning.visit(lessonStub(), 'one')
    await nextTick()
    void persistence.flush()
    release()
    await vi.waitFor(() => expect(persistence.state).toBe('saved'), { timeout: 3000 })

    expect(project.params).toMatchObject({ length: 17, width: 11 })
    expect(learning.records['19-concrete-frame']!.tasks).toEqual({ t: true })
    expect(learning.records['17-foundation']!.steps).toEqual(['one'])
    expect(ui.tab).toBe('quiz')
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
    a.learning.visit(lessonStub(), 'one')
    a.learning.recordTask('17-foundation', 'order', true)
    a.learning.recordQuiz('17-foundation', quiz(3))
    a.project.setParams({ length: 16 })
    a.project.saveVariant('А')
    b.learning.visit(lessonStub(), 'two')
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

  it('show the changes of each other, but keep their own open tab', async () => {
    const [a, b] = [await openTab(), await openTab()]
    b.ui.tab = 'estimate'
    a.ui.tab = 'quiz'
    a.project.setParams({ length: 16 })
    a.learning.visit(lessonStub(), 'one')
    await a.persistence.flush()
    await vi.waitFor(() => expect(b.project.params.length).toBe(16))
    expect(b.learning.records['17-foundation']!.steps).toEqual(['one'])
    expect(b.ui.tab).toBe('estimate')
    await a.persistence.close()
    await b.persistence.close()
  })

  it('do not undo a reset', async () => {
    const first = await openTab()
    first.learning.visit(lessonStub(), 'one')
    first.project.setParams({ length: 16 })
    await first.persistence.flush()
    const [a, b] = [first, await openTab()]
    expect(b.learning.records['17-foundation']).toBeDefined()
    await a.persistence.resetEverything()
    b.project.setParams({ width: 11 })
    await b.persistence.flush()
    const { project, learning } = (await getRaw()).sections
    expect(learning!.records).toEqual({})
    expect(project!.params).toMatchObject({ length: 15, width: 11 })
    await a.persistence.close()
    await b.persistence.close()
  })
})

it('picks up changes of a page that was closed before the write', async () => {
  const closed = await openTab()
  await closed.persistence.close() // from here on nothing can reach the database
  vi.stubGlobal('indexedDB', { open: () => new Promise(() => {}) })
  closed.learning.visit(lessonStub(), 'one')
  window.dispatchEvent(new Event('pagehide'))
  vi.stubGlobal('indexedDB', new IDBFactory())
  const next = await openTab()
  expect(next.learning.records['17-foundation']!.steps).toEqual(['one'])
  await next.persistence.flush()
  expect((await getRaw()).sections.learning!.records).toHaveProperty('17-foundation')
  expect(localStorage.length).toBe(0)
  await next.persistence.close()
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
