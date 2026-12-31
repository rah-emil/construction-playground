/**
 * Saved state: one versioned plain-JSON document in IndexedDB. Nothing here knows about Vue or Babylon.
 * To change the shape: raise SCHEMA_VERSION and add MIGRATIONS[oldVersion].
 */
import { openDB, type IDBPDatabase } from 'idb'
import { cloneJson, isRecord } from './json'

export const SCHEMA_VERSION = 1
export const DATABASE = 'construction-playground'
export const STORE = 'state'
export const KEY = 'app'
export const BACKUP_KEY = 'app-unreadable'

const OPEN_TIMEOUT = 3000

export type Sections = Record<string, unknown>
export interface SavedDocument {
  version: number
  savedAt: string
  sections: Sections
}

/** Turns the document of version N into version N + 1. */
export type Migration = (document: Record<string, unknown>) => Record<string, unknown>
export const MIGRATIONS: Readonly<Record<number, Migration>> = {}

export function migrate(raw: unknown, target = SCHEMA_VERSION, migrations = MIGRATIONS): SavedDocument {
  if (!isRecord(raw) || !Number.isInteger(raw.version)) throw new Error('В сохранении нет номера версии')
  const from = raw.version as number
  if (from > target) throw new Error('Сохранение сделано более новой версией приложения')
  let document: Record<string, unknown> = cloneJson(raw)
  for (let version = from; version < target; version++) {
    const step = migrations[version]
    if (!step) throw new Error(`Нет перехода с версии ${version}`)
    document = { ...step(document), version: version + 1 }
  }
  if (!isRecord(document.sections)) throw new Error('В сохранении нет данных')
  return {
    version: target,
    savedAt: typeof document.savedAt === 'string' ? document.savedAt : '',
    sections: document.sections,
  }
}

export type LoadResult =
  | { status: 'empty' }
  | { status: 'loaded'; document: SavedDocument }
  | { status: 'corrupted'; reason: string }
  | { status: 'unavailable'; reason: string }

export class StateStorage {
  private database: Promise<IDBPDatabase> | null = null

  async load(): Promise<LoadResult> {
    let raw: unknown
    try {
      // A blocked database may neither open nor fail: the app must start anyway.
      raw = await Promise.race([
        this.open().then((database) => database.get(STORE, KEY)),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), OPEN_TIMEOUT)),
      ])
    } catch (error) {
      return { status: 'unavailable', reason: String(error) }
    }
    if (raw === undefined) return { status: 'empty' }
    try {
      return { status: 'loaded', document: migrate(raw) }
    } catch (error) {
      // Keep the original: the next save would overwrite it.
      await this.write(BACKUP_KEY, raw).catch(() => undefined)
      return { status: 'corrupted', reason: error instanceof Error ? error.message : String(error) }
    }
  }

  async save(sections: Sections): Promise<void> {
    const document: SavedDocument = {
      version: SCHEMA_VERSION,
      savedAt: new Date().toISOString(),
      sections: cloneJson(sections),
    }
    await this.write(KEY, document)
  }

  async close(): Promise<void> {
    const database = await this.database?.catch(() => null)
    database?.close()
    this.database = null
  }

  private open(): Promise<IDBPDatabase> {
    this.database ??= openDB(DATABASE, 1, { upgrade: (db) => void db.createObjectStore(STORE) })
    // A failed attempt must not be remembered: the next save tries again.
    this.database.catch(() => (this.database = null))
    return this.database
  }

  private async write(key: string, value: unknown): Promise<void> {
    await (await this.open()).put(STORE, value, key)
  }
}
