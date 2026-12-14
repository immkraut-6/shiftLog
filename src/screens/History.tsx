import { ChevronRight } from 'lucide-react'
import { OtBadge, StatusBadge } from '../components/Badges'
import { MonthSwitcher } from '../components/MonthSwitcher'
import { format, monthCells, monthOf, shortDay } from '../lib/dates'
import { formatDuration } from '../lib/entries'
import type { ScreenProps } from '../App'

const editedLabel = (ms: number) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(ms)

interface Props extends ScreenProps {
  month: string
  setMonth: (m: string) => void
  onEdit: (date: string) => void
}

export function History({ data, today, month, setMonth, onEdit }: Props) {
  const logged = [...data.entries.values()].filter((e) => e.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date))

  return (
    <div className="space-y-4">
      <section className="card !p-3">
        <MonthSwitcher month={month} max={monthOf(today)} onChange={setMonth} />
        <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
          {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {monthCells(month).map((date, i) => {
            if (!date) return <div key={`blank-${i}`} />
            const e = data.entries.get(date)
            const tone = !e
              ? 'bg-slate-100 dark:bg-white/5'
              : e.status === 'P'
                ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200'
                : 'bg-rose-100 text-rose-900 dark:bg-rose-500/20 dark:text-rose-200'
            const label = e
              ? `${e.status === 'P' ? 'Present' : 'Absent'}${e.otMinutes ? `, overtime ${formatDuration(e.otMinutes)}` : ''}`
              : 'not marked'
            return (
              <button
                key={date}
                disabled={date > today}
                onClick={() => onEdit(date)}
                aria-label={`${shortDay(date)}: ${label}`}
                className={`flex min-h-13 flex-col items-center justify-center rounded-xl disabled:opacity-30 ${tone} ${
                  date === today ? 'ring-2 ring-slate-900 ring-inset dark:ring-white' : ''
                }`}
              >
                <span className="text-sm font-bold">{Number(date.slice(8))}</span>
                <span className="flex h-4 items-center gap-0.5 text-[10px] font-extrabold">
                  {e?.status}
                  {!!e?.otMinutes && <span className="rounded bg-amber-400 px-0.5 text-[9px] text-amber-950">OT</span>}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <section aria-label="Daily log">
        <h2 className="mb-2 px-1 font-extrabold">Logbook</h2>
        {logged.length === 0 ? (
          <p className="card text-center text-slate-600 dark:text-slate-300">
            Nothing logged this month. Tap a date above to add it.
          </p>
        ) : (
          <ul className="card divide-y divide-slate-200 !p-0 dark:divide-white/10">
            {logged.map((e) => (
              <li key={e.date}>
                <button onClick={() => onEdit(e.date)} className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left">
                  <StatusBadge status={e.status} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-bold">
                      {shortDay(e.date)}
                      <span className="text-xs text-slate-500 dark:text-slate-400">{format(e.date, { weekday: 'short' })}</span>
                      {e.otMinutes > 0 && <OtBadge minutes={e.otMinutes} />}
                    </span>
                    {e.note && <span className="block truncate text-sm text-slate-600 dark:text-slate-300">{e.note}</span>}
                    {e.editedAt && (
                      <span className="block text-xs text-slate-500 italic dark:text-slate-400">Edited {editedLabel(e.editedAt)}</span>
                    )}
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-slate-400" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
