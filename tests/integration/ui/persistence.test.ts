import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { openDB } from 'idb'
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
    await storage.save({ project: { x: 1 } })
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
