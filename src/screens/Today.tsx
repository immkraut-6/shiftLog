import { AlertCircle } from 'lucide-react'
import { DayEditor } from '../components/DayEditor'
import { InstallBanner } from '../components/InstallBanner'
import { addDays, format, monthOf, shortDay } from '../lib/dates'
import { formatDuration, summarize } from '../lib/entries'
import type { Actions, ScreenProps } from '../App'

export function Today({ data, today, actions, onEdit }: ScreenProps & { actions: Actions; onEdit: (date: string) => void }) {
  const yesterday = addDays(today, -1)
  const stats = summarize(data.entries.values(), monthOf(today))
  const showYesterday = data.entries.size > 0 && !data.entries.has(yesterday)

  return (
    <div className="space-y-4">
      <InstallBanner />
      <section className="card">
        <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">Today · {format(today, { weekday: 'long' })}</p>
        <h1 className="mb-4 text-4xl font-extrabold tracking-tight">{format(today, { day: 'numeric', month: 'long' })}</h1>
        <DayEditor
          key={today}
          entry={data.entries.get(today)}
          onSave={(draft) => actions.save(today, draft)}
          onRemove={() => actions.remove(today)}
        />
      </section>

      {showYesterday && (
        <button onClick={() => onEdit(yesterday)} className="btn w-full border border-amber-500/50 bg-amber-50 dark:bg-amber-400/10">
          <AlertCircle size={18} /> Yesterday ({shortDay(yesterday)}) is not marked. Add it
        </button>
      )}

      <section className="card grid grid-cols-3 gap-2 text-center" aria-label="This month so far">
        {[
          ['Present', stats.present],
          ['Absent', stats.absent],
          ['Overtime', formatDuration(stats.otMinutes)],
        ].map(([label, value]) => (
          <div key={label}>
            <div className="text-xl font-extrabold tabular-nums">{value}</div>
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">{label} this month</div>
          </div>
        ))}
      </section>
    </div>
  )
}
