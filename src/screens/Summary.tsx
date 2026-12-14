import { MonthSwitcher } from '../components/MonthSwitcher'
import { monthOf } from '../lib/dates'
import { formatDuration, summarize } from '../lib/entries'
import type { ScreenProps } from '../App'

export function Summary({ data, today, month, setMonth }: ScreenProps & { month: string; setMonth: (m: string) => void }) {
  const s = summarize(data.entries.values(), month)
  const tile = 'rounded-3xl p-5'

  return (
    <div className="space-y-4">
      <div className="card !p-3">
        <MonthSwitcher month={month} max={monthOf(today)} onChange={setMonth} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <section className={`${tile} bg-emerald-700 text-white`}>
          <p className="text-5xl font-extrabold">{s.present}</p>
          <p className="mt-1 font-bold">Present days</p>
        </section>
        <section className={`${tile} bg-rose-600 text-white`}>
          <p className="text-5xl font-extrabold">{s.absent}</p>
          <p className="mt-1 font-bold">Absent days</p>
        </section>
        <section className={`${tile} col-span-2 bg-amber-400 text-amber-950`}>
          <p className="font-bold">Total overtime</p>
          <p className="text-5xl font-extrabold">{formatDuration(s.otMinutes)}</p>
          <p className="mt-1 text-sm font-bold">
            {s.otDays === 0 ? 'No overtime days' : `On ${s.otDays} ${s.otDays === 1 ? 'day' : 'days'}`}
          </p>
        </section>
      </div>
      <p className="px-1 text-sm text-slate-600 dark:text-slate-400">
        Counts only the days you marked. {s.present + s.absent} marked in this month.
      </p>
    </div>
  )
}
