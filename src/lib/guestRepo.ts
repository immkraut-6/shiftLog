import { addDays, toKey } from './dates'
import { fromTrash, isExpired, toTrash, type Entry, type TrashItem } from './entries'
import type { Repo, Snapshot } from './repo'

const KEY = 'shiftlog-preview'
type Stored = { entries: Entry[]; trash: TrashItem[] }

function sample(): Stored {
  const today = toKey(new Date())
  const entries: Entry[] = []
  for (let i = 1; i <= 45; i++) {
    const date = addDays(today, -i)
    const weekday = new Date(`${date}T12:00`).getDay()
    if (weekday === 0) continue // Sundays off
    const at = Date.parse(`${date}T18:00`)
    const absent = i % 13 === 4
    const otMinutes = absent ? 0 : i % 5 === 0 ? 150 : i % 3 === 0 ? 120 : 0
    const note = otMinutes >= 150 ? 'Night shift' : otMinutes ? 'Machine line 2' : ''
    entries.push({
      date,
      status: absent ? 'A' : 'P',
      otMinutes,
      note,
      createdAt: at,
      updatedAt: at,
      editedAt: i === 6 ? at + 86_400_000 : null,
    })
  }
  const removed = { ...entries[2], date: addDays(today, -46) }
  return { entries, trash: [toTrash(removed, Date.now() - 86_400_000)] }
}

/** Preview mode: sample data kept in sessionStorage only. Nothing leaves the device. */
export function createGuestRepo(): Repo {
  let state: Stored
  try {
    state = JSON.parse(sessionStorage.getItem(KEY) ?? '') as Stored
  } catch {
    state = sample()
  }
  const listeners = new Set<(s: Snapshot) => void>()
  const snapshot = (): Snapshot => ({
    entries: new Map(state.entries.map((e) => [e.date, e])),
    trash: state.trash.filter((t) => !isExpired(t)).sort((a, b) => b.deletedAt - a.deletedAt),
    loading: false,
    pending: false,
  })
  const commit = (next: Stored) => {
    state = next
    try {
      sessionStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* private mode: keep in memory */
    }
    listeners.forEach((l) => l(snapshot()))
  }
  const without = (date: string) => state.entries.filter((e) => e.date !== date)

  return {
    subscribe(listener) {
      listeners.add(listener)
      listener(snapshot())
      return () => listeners.delete(listener)
    },
    save(entry) {
      commit({ ...state, entries: [...without(entry.date), entry] })
    },
    remove(entry) {
      const item = toTrash(entry)
      commit({ entries: without(entry.date), trash: [...state.trash, item] })
      return item
    },
    restore(item, current) {
      const trash = state.trash.filter((t) => t.id !== item.id)
      if (current) trash.push(toTrash(current))
      commit({ entries: [...without(item.date), fromTrash(item)], trash })
    },
  }
}
