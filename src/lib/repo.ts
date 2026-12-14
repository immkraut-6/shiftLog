import { collection, doc, onSnapshot, writeBatch, setDoc, type Firestore } from 'firebase/firestore'
import { fromTrash, isExpired, toTrash, type Entry, type TrashItem } from './entries'

export interface Snapshot {
  entries: Map<string, Entry>
  trash: TrashItem[]
  loading: boolean
  pending: boolean // writes saved on this phone but not yet on the server
}

export interface Repo {
  subscribe(listener: (s: Snapshot) => void): () => void
  save(entry: Entry): void
  /** Move to the 7-day bin. Returns the bin item so the caller can offer Undo. */
  remove(entry: Entry): TrashItem
  /** Put a bin item back. Whatever currently occupies that date goes to the bin. */
  restore(item: TrashItem, current: Entry | undefined): void
}

export const emptySnapshot: Snapshot = { entries: new Map(), trash: [], loading: true, pending: false }

/**
 * Writes are deliberately not awaited: offline, Firestore's promises only resolve
 * once the server acknowledges, while the local cache (and UI) update instantly.
 */
export function createCloudRepo(db: Firestore, uid: string, onError: (message: string) => void): Repo {
  const entryRef = (date: string) => doc(db, 'users', uid, 'entries', date)
  const trashRef = (id: string) => doc(db, 'users', uid, 'trash', id)
  const fail = (error: unknown) => {
    console.error(error)
    onError('A change could not be saved to the cloud. Check the record and try again.')
  }
  const binDoc = ({ id: _id, ...data }: TrashItem) => data

  return {
    subscribe(listener) {
      let entries = new Map<string, Entry>()
      let trash: TrashItem[] = []
      const ready = { entries: false, trash: false }
      const pending = { entries: false, trash: false }
      const purged = new Set<string>()
      const emit = () =>
        listener({
          entries,
          trash,
          loading: !ready.entries || !ready.trash,
          pending: pending.entries || pending.trash,
        })
      const onFail = (error: unknown) => {
        console.error(error)
        onError('Could not load your records. Check that firestore.rules is published.')
        ready.entries = ready.trash = true
        emit()
      }

      const stopEntries = onSnapshot(
        collection(db, 'users', uid, 'entries'),
        { includeMetadataChanges: true },
        (snap) => {
          entries = new Map(snap.docs.map((d) => [d.id, d.data() as Entry]))
          ready.entries = true
          pending.entries = snap.metadata.hasPendingWrites
          emit()
        },
        onFail,
      )
      const stopTrash = onSnapshot(
        collection(db, 'users', uid, 'trash'),
        { includeMetadataChanges: true },
        (snap) => {
          const all = snap.docs.map((d) => ({ ...(d.data() as Omit<TrashItem, 'id'>), id: d.id }))
          trash = all.filter((t) => !isExpired(t)).sort((a, b) => b.deletedAt - a.deletedAt)
          // Purge expired items, only from fresh server data.
          const expired = all.filter((t) => isExpired(t) && !purged.has(t.id))
          if (!snap.metadata.fromCache && expired.length) {
            const batch = writeBatch(db)
            for (const t of expired.slice(0, 200)) {
              purged.add(t.id)
              batch.delete(trashRef(t.id))
            }
            batch.commit().catch((e) => console.warn('Purge failed', e))
          }
          ready.trash = true
          pending.trash = snap.metadata.hasPendingWrites
          emit()
        },
        onFail,
      )
      return () => {
        stopEntries()
        stopTrash()
      }
    },

    save(entry) {
      setDoc(entryRef(entry.date), entry).catch(fail)
    },

    remove(entry) {
      // One atomic batch: the rules reject a delete that has no matching bin copy.
      const item = toTrash(entry)
      const batch = writeBatch(db)
      batch.set(trashRef(item.id), binDoc(item))
      batch.delete(entryRef(entry.date))
      batch.commit().catch(fail)
      return item
    },

    restore(item, current) {
      const batch = writeBatch(db)
      if (current) {
        const replaced = toTrash(current)
        batch.set(trashRef(replaced.id), binDoc(replaced))
      }
      batch.set(entryRef(item.date), fromTrash(item))
      batch.delete(trashRef(item.id))
      batch.commit().catch(fail)
    },
  }
}
