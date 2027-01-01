/**
 * Saved state: one versioned plain-JSON document in IndexedDB. Nothing here knows about Vue or Babylon.
 * To change the shape: raise SCHEMA_VERSION and add MIGRATIONS[oldVersion].
 *
 * Several tabs share the document. Each write reads it in the same transaction: if its revision is not the one this tab
 * knows, the two states are merged instead of overwritten. Other tabs are told about every write.
 */
import { openDB, type IDBPDatabase } from 'idb'
import { cloneJson, isRecord } from './json'

export const SCHEMA_VERSION = 2
export const DATABASE = 'construction-playground'
export const STORE = 'state'
export const KEY = 'app'
export const BACKUP_KEY = 'app-unreadable'

const OPEN_TIMEOUT = 3000

export type Sections = Record<string, unknown>
export interface SavedDocument {
  version: number
  /** Grows with every write. Saves made before revisions existed have none and count as 0. */
  revision: number
  savedAt: string
  sections: Sections
}
/** What a tab knows about the stored document: its revision, nothing stored, or unreadable data (already backed up). */
export type KnownRevision = number | 'empty' | 'unreadable'
export interface SaveBase {
  revision: KnownRevision
  /** Called when another tab has written since: combines its state with the one being saved. Must be synchronous. */
  merge: (theirs: Sections) => Sections
}

/** Turns the document of version N into version N + 1. */
export type Migration = (document: Record<string, unknown>) => Record<string, unknown>
export const MIGRATIONS: Readonly<Record<number, Migration>> = {
  // Steps used to be marked by opening them, now the learner ticks them: the old marks mean nothing.
  1: (document) => {
    const sections = isRecord(document.sections) ? document.sections : null
    const learning = isRecord(sections?.learning) ? sections.learning : null
    if (isRecord(learning?.records))
      for (const record of Object.values(learning.records)) if (isRecord(record)) record.steps = []
    // The lesson has no tabs any more.
    if (isRecord(sections?.ui)) delete sections.ui.tab
    return document
  },
}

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
    revision: Number.isInteger(document.revision) ? (document.revision as number) : 0,
    savedAt: typeof document.savedAt === 'string' ? document.savedAt : '',
    sections: document.sections,
  }
}

export type LoadResult =
  | { status: 'empty' }
  | { status: 'loaded'; document: SavedDocument }
  | { status: 'corrupted'; reason: string }
  /** `later` settles when a database that is only slow opens after all. */
  | { status: 'unavailable'; reason: string; later?: Promise<LoadResult> }

const reasonOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

export class StateStorage {
  private database: Promise<IDBPDatabase> | null = null
  private readonly channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(DATABASE)

  async load(): Promise<LoadResult> {
    const reading = this.read()
    let timer: ReturnType<typeof setTimeout> | undefined
    // A blocked database may neither open nor fail: the app must start anyway.
    const timeout = new Promise<LoadResult>((resolve) => {
      timer = setTimeout(
        () => resolve({ status: 'unavailable', reason: 'timeout', later: reading }),
        OPEN_TIMEOUT,
      )
    })
    const result = await Promise.race([reading, timeout])
    clearTimeout(timer)
    return result
  }

  /** Returns what is stored now: `sections`, or the merged state if another tab has written meanwhile. */
  async save(sections: Sections, base: SaveBase): Promise<SavedDocument> {
    const database = await this.open()
    const transaction = database.transaction(STORE, 'readwrite')
    const finished = transaction.done
    // Failures are reported by the awaits below.
    finished.catch(() => undefined)
    let document: SavedDocument
    try {
      const raw: unknown = await transaction.store.get(KEY)
      let current: SavedDocument | null = null
      // Unreadable data is replaced only if this tab has already put a copy aside.
      if (raw !== undefined && !(base.revision === 'unreadable' && !isReadable(raw))) current = migrate(raw)
      document = {
        version: SCHEMA_VERSION,
        revision: (current?.revision ?? 0) + 1,
        savedAt: new Date().toISOString(),
        sections: cloneJson(
          current && current.revision !== base.revision ? base.merge(current.sections) : sections,
        ),
      }
      await transaction.store.put(document, KEY)
    } catch (error) {
      try {
        transaction.abort()
      } catch {
        // It has already ended by itself.
      }
      throw error
    }
    await finished
    this.channel?.postMessage(document.revision)
    return document
  }

  /** Another tab has saved. The message carries only the revision: the data is read from the database. */
  onOtherTab(listener: (revision: number) => void) {
    this.channel?.addEventListener('message', (event) => listener(Number((event as MessageEvent).data)))
  }

  async close(): Promise<void> {
    this.channel?.close()
    const database = await this.database?.catch(() => null)
    database?.close()
    this.database = null
  }

  private async read(): Promise<LoadResult> {
    let raw: unknown
    try {
      raw = await (await this.open()).get(STORE, KEY)
    } catch (error) {
      return { status: 'unavailable', reason: reasonOf(error) }
    }
    if (raw === undefined) return { status: 'empty' }
    try {
      return { status: 'loaded', document: migrate(raw) }
    } catch (error) {
      try {
        // Keep the original: the next save overwrites it.
        await (await this.open()).put(STORE, raw, BACKUP_KEY)
      } catch (failure) {
        return { status: 'unavailable', reason: reasonOf(failure) }
      }
      return { status: 'corrupted', reason: reasonOf(error) }
    }
  }

  private open(): Promise<IDBPDatabase> {
    if (!this.database) {
      const opening = openDB(DATABASE, 1, {
        upgrade: (db) => void db.createObjectStore(STORE),
        terminated: () => (this.database = null),
      })
      this.database = opening
      // A failed attempt must not be remembered: the next save tries again.
      opening.catch(() => (this.database = null))
    }
    return this.database
  }
}

function isReadable(raw: unknown): boolean {
  try {
    migrate(raw)
    return true
  } catch {
    return false
  }
}

/**
 * A page that is being closed cannot wait for IndexedDB, but localStorage is written at once. The last unsaved changes
 * wait there, with the state they were made on, for the next start. Every tab has its own copy and removes only that one;
 * copies of closed tabs are removed after their changes have been saved.
 */
const UNSAVED_PREFIX = `${DATABASE}:unsaved`
export interface UnsavedChanges {
  /** Revision of the document that `base` was read from; 0 = nothing was stored. */
  revision: number
  base: Sections
  mine: Sections
}
export interface UnsavedCopy {
  key: string
  raw: string
  savedAt: string
  /** null = damaged, there is nothing to merge. */
  changes: UnsavedChanges | null
}

export class UnsavedChangesStorage {
  private readonly key = `${UNSAVED_PREFIX}:${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

  constructor(private readonly sectionNames: readonly string[]) {}

  write(changes: UnsavedChanges) {
    try {
      const copy = { ...changes, version: SCHEMA_VERSION, savedAt: new Date().toISOString() }
      localStorage.setItem(this.key, JSON.stringify(copy))
    } catch {
      // No access or no space: only the last moment before closing is lost.
    }
  }

  clearOwn() {
    try {
      localStorage.removeItem(this.key)
    } catch {
      // Nothing was written either.
    }
  }

  /** Copies of other tabs, the latest first. Those of a newer version of the app are left for it. */
  readOthers(): UnsavedCopy[] {
    try {
      return Object.keys(localStorage)
        .filter((key) => key.startsWith(UNSAVED_PREFIX) && key !== this.key)
        .flatMap((key) => this.parse(key, localStorage.getItem(key) ?? '') ?? [])
        .sort((a, b) => b.savedAt.localeCompare(a.savedAt))
    } catch {
      return []
    }
  }

  /** A tab that is still open may have written again since: such a copy stays. */
  remove(copies: readonly UnsavedCopy[]) {
    try {
      for (const { key, raw } of copies) if (localStorage.getItem(key) === raw) localStorage.removeItem(key)
    } catch {
      // They are merged again next time, which changes nothing.
    }
  }

  private parse(key: string, raw: string): UnsavedCopy | null {
    const copy = { key, raw, savedAt: '', changes: null }
    try {
      const value: unknown = JSON.parse(raw)
      if (!isRecord(value)) return copy
      if (Number(value.version) > SCHEMA_VERSION) return null
      const { version, revision } = value
      const [base, mine] = [value.base, value.mine].map((sections) => migrate({ version, sections }).sections)
      const complete = [base!, mine!].every((sections) =>
        this.sectionNames.every((name) => isRecord(sections[name])),
      )
      if (!complete || !Number.isInteger(revision)) return copy
      const savedAt = typeof value.savedAt === 'string' ? value.savedAt : ''
      return { ...copy, savedAt, changes: { revision: revision as number, base: base!, mine: mine! } }
    } catch {
      return copy
    }
  }
}
