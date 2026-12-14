import { formatDuration, type Status } from '../lib/entries'

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      title={status === 'P' ? 'Present' : 'Absent'}
      className={`inline-flex size-8 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${
        status === 'P'
          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
          : 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
      }`}
    >
      {status}
    </span>
  )
}

export function OtBadge({ minutes }: { minutes: number }) {
  return (
    <span className="rounded-lg bg-amber-100 px-2 py-1 text-xs font-extrabold text-amber-900 tabular-nums dark:bg-amber-400/20 dark:text-amber-200">
      + OT {formatDuration(minutes)}
    </span>
  )
}
