/** Pure data rules shared by cloud mode, guest mode and the tests. */
export type Status = 'P' | 'A'

export interface Entry {
  date: string // YYYY-MM-DD, also the document id
  status: Status
  otMinutes: number
  note: string
  createdAt: number // epoch ms (device clock, so it works offline)
  updatedAt: number
  editedAt: number | null // set when an already-saved past day is changed
}

export interface TrashItem extends Entry {
  id: string // `${date}_${updatedAt}` - firestore.rules relies on this
  deletedAt: number
}

export interface Draft {
  status: Status
  otMinutes: number
  note: string
}

export const MAX_OT_MINUTES = 16 * 60
export const MAX_NOTE = 120
export const RETENTION_DAYS = 7
const DAY = 86_400_000

export function buildEntry(date: string, draft: Draft, prev: Entry | undefined, today: string, now = Date.now()): Entry {
  const otMinutes =
    draft.status === 'P' ? Math.min(MAX_OT_MINUTES, Math.max(0, Math.round(draft.otMinutes))) : 0
  return {
    date,
    status: draft.status,
    otMinutes,
    note: draft.note.slice(0, MAX_NOTE),
    createdAt: prev?.createdAt ?? now,
    // Strictly increasing, so every bin id is unique.
    updatedAt: prev ? Math.max(now, prev.updatedAt + 1) : now,
    editedAt: prev && date < today ? now : (prev?.editedAt ?? null),
  }
}

export const isUnchanged = (draft: Draft, prev: Entry | undefined) =>
  !!prev &&
  prev.status === draft.status &&
  prev.otMinutes === (draft.status === 'P' ? draft.otMinutes : 0) &&
  prev.note === draft.note

export const trashId = (e: Entry) => `${e.date}_${e.updatedAt}`
export const toTrash = (e: Entry, now = Date.now()): TrashItem => ({ ...e, id: trashId(e), deletedAt: now })

export function fromTrash(item: TrashItem, now = Date.now()): Entry {
  const { id: _id, deletedAt: _deletedAt, ...entry } = item
  return { ...entry, updatedAt: Math.max(now, item.updatedAt + 1) }
}

export const isExpired = (item: TrashItem, now = Date.now()) => now - item.deletedAt >= RETENTION_DAYS * DAY
export const daysLeft = (item: TrashItem, now = Date.now()) =>
  Math.max(0, Math.ceil((item.deletedAt + RETENTION_DAYS * DAY - now) / DAY))

export function formatDuration(minutes: number) {
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
}

export function summarize(entries: Iterable<Entry>, month: string) {
  let present = 0
  let absent = 0
  let otMinutes = 0
  let otDays = 0
  for (const e of entries) {
    if (!e.date.startsWith(month)) continue
    if (e.status === 'P') present++
    else absent++
    if (e.otMinutes > 0) {
      otDays++
      otMinutes += e.otMinutes
    }
  }
  return { present, absent, otMinutes, otDays }
}
