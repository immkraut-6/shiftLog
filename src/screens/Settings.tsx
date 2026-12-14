import { useState } from 'react'
import { LogIn, LogOut, RotateCcw } from 'lucide-react'
import { OtBadge, StatusBadge } from '../components/Badges'
import { InstallSteps } from '../components/InstallBanner'
import { Confirm } from '../components/Overlay'
import { useInstall } from '../hooks/useInstall'
import type { Theme } from '../hooks/useTheme'
import { format } from '../lib/dates'
import { daysLeft, type TrashItem } from '../lib/entries'
import type { Actions, ScreenProps } from '../App'

interface Props extends ScreenProps {
  actions: Actions
  email: string | null
  theme: Theme
  setTheme: (t: Theme) => void
  onAccount: () => void
}

export function Settings({ data, actions, email, theme, setTheme, onAccount }: Props) {
  const install = useInstall()
  const [conflict, setConflict] = useState<TrashItem | null>(null)
  const day = (date: string) => format(date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <div className="space-y-4">
      <section className="card">
        <h2 className="text-lg font-extrabold">Recovery Bin</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">Cleared records stay here for 7 days.</p>
        {data.trash.length === 0 ? (
          <p className="mt-4 text-center text-slate-600 dark:text-slate-300">The bin is empty.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-200 dark:divide-white/10">
            {data.trash.map((item) => {
              const left = daysLeft(item)
              return (
                <li key={item.id} className="flex items-center gap-3 py-3">
                  <StatusBadge status={item.status} />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{day(item.date)}</p>
                    {item.otMinutes > 0 && <OtBadge minutes={item.otMinutes} />}
                    {item.note && <p className="truncate text-sm">{item.note}</p>}
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      {left} {left === 1 ? 'day' : 'days'} left to recover
                    </p>
                  </div>
                  <button
                    className="btn btn-quiet px-3"
                    onClick={() => (data.entries.has(item.date) ? setConflict(item) : actions.restore(item))}
                  >
                    <RotateCcw size={18} /> Restore
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="mb-3 text-lg font-extrabold">Appearance</h2>
        <div className="grid grid-cols-3 gap-2">
          {(['system', 'light', 'dark'] as const).map((t) => (
            <button
              key={t}
              aria-pressed={theme === t}
              onClick={() => setTheme(t)}
              className={`btn capitalize ${theme === t ? 'btn-primary' : 'btn-quiet'}`}
            >
              {t === 'system' ? 'Auto' : t}
            </button>
          ))}
        </div>
      </section>

      {!install.installed && (
        <section className="card">
          <h2 className="mb-2 text-lg font-extrabold">Install app</h2>
          {install.canPrompt ? (
            <button className="btn btn-primary w-full" onClick={install.prompt}>
              Install ShiftLog
            </button>
          ) : install.ios ? (
            <InstallSteps />
          ) : (
            <p className="text-sm">Open your browser menu and choose “Install app” or “Add to Home screen”.</p>
          )}
        </section>
      )}

      <section className="card">
        <h2 className="text-lg font-extrabold">Account</h2>
        <p className="mb-3 truncate text-sm text-slate-600 dark:text-slate-400">{email ?? 'Preview Mode (not signed in)'}</p>
        <button className="btn btn-quiet w-full" onClick={onAccount}>
          {email ? <LogOut size={18} /> : <LogIn size={18} />} {email ? 'Sign out' : 'Sign in or create account'}
        </button>
      </section>

      {conflict && (
        <Confirm
          title="Replace this day's record?"
          body={`${day(conflict.date)} already has a record. Restoring replaces it, and the current one moves to the bin.`}
          action="Replace"
          onCancel={() => setConflict(null)}
          onConfirm={() => {
            actions.restore(conflict)
            setConflict(null)
          }}
        />
      )}
    </div>
  )
}
