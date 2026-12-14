import { useEffect, useRef, useState } from 'react'
import { Check, Clock, Minus, Plus, Trash2, X } from 'lucide-react'
import { MAX_NOTE, MAX_OT_MINUTES, formatDuration, type Draft, type Entry, type Status } from '../lib/entries'
import { Confirm } from './Overlay'

interface Props {
  entry: Entry | undefined
  onSave: (draft: Draft) => void
  onRemove: () => void
}

/** Attendance controls for one day. Give it `key={date}` so state never leaks between days. */
export function DayEditor({ entry, onSave, onRemove }: Props) {
  const [note, setNote] = useState(entry?.note ?? '')
  const [otOpen, setOtOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const showOt = entry?.status === 'P' && (otOpen || entry.otMinutes > 0)

  // Notes auto-save after a pause, and are flushed if the screen closes first.
  const latest = useRef({ entry, onSave, note, dirty: false })
  latest.current = { ...latest.current, entry, onSave, note }
  const flush = useRef(() => {
    const l = latest.current
    if (!l.dirty || !l.entry) return
    l.dirty = false
    l.onSave({ status: l.entry.status, otMinutes: l.entry.otMinutes, note: l.note.trim() })
  }).current

  useEffect(() => {
    if (!latest.current.dirty) return
    const timer = setTimeout(flush, 800)
    return () => clearTimeout(timer)
  }, [note, flush])
  useEffect(() => {
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [flush])
  useEffect(() => {
    if (!latest.current.dirty) setNote(entry?.note ?? '')
  }, [entry?.note])

  const save = (patch: Partial<Draft>) => {
    latest.current.dirty = false
    onSave({
      status: entry?.status ?? 'P',
      otMinutes: entry?.otMinutes ?? 0,
      note: note.trim(),
      ...patch,
    })
  }
  const setOt = (minutes: number) => save({ otMinutes: Math.min(MAX_OT_MINUTES, Math.max(0, minutes)) })

  const toggle = (status: Status, label: string, Icon: typeof Check, on: string) => (
    <button
      aria-pressed={entry?.status === status}
      onClick={() => {
        if (status === 'A') setOtOpen(false)
        save({ status })
      }}
      className={`flex min-h-32 flex-col items-center justify-center gap-1 rounded-3xl border-2 transition active:scale-95 ${
        entry?.status === status
          ? on
          : 'border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200'
      }`}
    >
      <span className="text-5xl font-extrabold">{status}</span>
      <span className="flex items-center gap-1 text-sm font-bold">
        {entry?.status === status && <Icon size={16} />} {label}
      </span>
    </button>
  )

  const stepper = (label: string, value: number, step: number) => (
    <div className="rounded-2xl bg-white/70 p-2 text-center dark:bg-slate-950/40">
      <div className="text-xs font-bold text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-1 flex items-center justify-between">
        <button
          aria-label={`Less ${label.toLowerCase()}`}
          className="btn btn-quiet size-12 px-0"
          disabled={(entry?.otMinutes ?? 0) < step}
          onClick={() => setOt((entry?.otMinutes ?? 0) - step)}
        >
          <Minus />
        </button>
        <output className="text-2xl font-extrabold tabular-nums">{value}</output>
        <button
          aria-label={`More ${label.toLowerCase()}`}
          className="btn btn-quiet size-12 px-0"
          disabled={(entry?.otMinutes ?? 0) + step > MAX_OT_MINUTES}
          onClick={() => setOt((entry?.otMinutes ?? 0) + step)}
        >
          <Plus />
        </button>
      </div>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {toggle('P', 'Present', Check, 'border-emerald-700 bg-emerald-700 text-white shadow-lg shadow-emerald-700/30')}
        {toggle('A', 'Absent', X, 'border-rose-600 bg-rose-600 text-white shadow-lg shadow-rose-600/30')}
      </div>

      {entry?.status === 'P' && !showOt && (
        <button
          onClick={() => setOtOpen(true)}
          className="btn w-full border-2 border-dashed border-amber-500/60 text-amber-800 dark:text-amber-300"
        >
          <Clock size={20} /> + OT (add overtime)
        </button>
      )}

      {showOt && entry && (
        <section aria-label="Overtime" className="rounded-3xl border border-amber-400/40 bg-amber-50 p-3 dark:bg-amber-400/10">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-extrabold text-amber-900 dark:text-amber-200">
              Overtime · <span className="tabular-nums">{formatDuration(entry.otMinutes)}</span>
            </h3>
            <button
              className="min-h-11 px-2 text-sm font-bold underline"
              onClick={() => {
                setOtOpen(false)
                if (entry.otMinutes) setOt(0)
              }}
            >
              Remove OT
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {stepper('Hours', Math.floor(entry.otMinutes / 60), 60)}
            {stepper('Minutes', entry.otMinutes % 60, 15)}
          </div>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {[60, 90, 120, 180].map((m) => (
              <button
                key={m}
                aria-pressed={entry.otMinutes === m}
                onClick={() => setOt(m)}
                className={`btn px-0 text-sm ${entry.otMinutes === m ? 'bg-amber-400 text-amber-950' : 'btn-quiet'}`}
              >
                {m / 60}h
              </button>
            ))}
          </div>
        </section>
      )}

      {entry && (
        <>
          <label className="block">
            <span className="mb-1 block text-sm font-bold">Note (optional)</span>
            <input
              className="field"
              value={note}
              maxLength={MAX_NOTE}
              placeholder="Night shift, Machine line 2…"
              enterKeyHint="done"
              onChange={(e) => {
                latest.current.dirty = true
                setNote(e.target.value)
              }}
              onBlur={flush}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            />
          </label>
          <button onClick={() => setConfirming(true)} className="btn w-full text-rose-700 dark:text-rose-300">
            <Trash2 size={18} /> Clear this day
          </button>
        </>
      )}

      {confirming && (
        <Confirm
          title="Clear this day?"
          body="The record moves to the Recovery Bin. You can restore it for 7 days."
          action="Move to Bin"
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            latest.current.dirty = false
            setConfirming(false)
            setOtOpen(false)
            setNote('')
            onRemove()
          }}
        />
      )}
    </div>
  )
}
